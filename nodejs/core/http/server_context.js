import ExceptionFactory from "../exception.js";
import HttpServerContextCommon from "./server_context_common.js";
import { pipeline, finished } from "stream/promises";
import Busboy from "busboy";
import { toString } from "#bzd/nodejs/core/stream.js";

import { Transform, Writable } from "stream";

const Exception = ExceptionFactory("http", "server", "context");

/// Handler for http errors.
export class HttpError extends Error {
	constructor(code, message, headers = {}) {
		super(message);
		this.code = code;
		this.headers = headers;
	}

	send(context) {
		for (const [name, value] of Object.entries(this.headers)) {
			context.setHeader(name, value);
		}
		context.sendStatus(this.code, this.message);
	}
}

/// Abstraction of the request/response pair of the server.
export class HttpServerContext extends HttpServerContextCommon {
	constructor(request, response) {
		super();
		this.request = request;
		this.response = response;
		this.session = null;
	}

	getHost() {
		const protocol = this.request.headers["x-forwarded-proto"] || this.request.protocol;
		return protocol + "://" + this.request.get("host");
	}

	getPath() {
		return this.request.path;
	}

	hasHeader(name) {
		return name in this.request.headers;
	}

	/// Set the callback to handle file streams
	async processForm(onFile) {
		return new Promise((resolve, reject) => {
			const busboy = Busboy({
				headers: this.request.headers,
				defCharset: "utf8",
				defParamCharset: "utf8",
			});
			const processingTasks = [];
			let inputs = {};
			let inputSerialized = null;
			let blobs = {};
			busboy.on("file", (key, stream, info) => {
				processingTasks.push(
					(async () => {
						const actualFilename = info.filename.startsWith("@bzd-")
							? info.filename.split("-").slice(3).join("-")
							: info.filename;
						try {
							blobs[info.filename] = await onFile(key, stream, {
								name: actualFilename,
								mime: info.mimeType,
							});
						} finally {
							stream.resume();
							await finished(stream);
						}
					})(),
				);
			});
			busboy.on("field", (key, value, info) => {
				if (key == "@bzd-form") {
					Exception.assertPrecondition(inputSerialized === null, "Cannot have 2 entries with key '@bzd-form'.");
					inputSerialized = value;
				} else {
					inputs[key] = value;
				}
			});
			busboy.on("close", () => {
				// Finish processing the I/Os.
				Promise.all(processingTasks)
					.then(() => {
						if (inputSerialized) {
							// At this point the blobs are fully processed.
							Object.assign(
								inputs,
								JSON.parse(inputSerialized, (_, value) => {
									if (value in blobs) {
										return blobs[value];
									}
									return value;
								}),
							);
						}
						resolve(inputs);
					})
					.catch(reject);
			});
			busboy.on("error", (error) => {
				reject(error);
			});
			this.request.pipe(busboy);
		});
	}

	/// Get a dictionary representing all headers.
	/// Duplicated headers are represented as array.
	getHeaders() {
		return Object.assign({}, this.request.headers);
	}

	/// Get the header
	getHeader(name, defaultValue = null, allowMultiple = false) {
		const header = this.request.headers[name] ?? null;
		if (header === null) {
			return defaultValue;
		}
		const headerArray = Array.isArray(header) ? header : [header];
		if (allowMultiple) {
			return headerArray;
		}
		return headerArray[0];
	}

	setHeader(key, valueOrValues) {
		this.response.setHeader(key, valueOrValues);
	}

	setCookie(name, value, options = {}) {
		options = Object.assign(
			{
				maxAge: 7 * 24 * 60 * 60 * 1000, // in ms
				httpOnly: false,
			},
			options,
		);
		this.response.cookie(name, value, options);
	}

	getCookie(name, defaultValue = null) {
		return name in this.request.cookies ? this.request.cookies[name] : defaultValue;
	}

	deleteCookie(name, options = {}) {
		this.response.cookie(
			name,
			undefined,
			Object.assign(
				{
					maxAge: 0,
					path: "/",
				},
				options,
			),
		);
	}

	setStatus(code) {
		this.response.status(code);
	}

	isResponseSent() {
		return this.response.headersSent || this.response.writableEnded || this.response.destroyed;
	}

	getBody() {
		return this.request.body;
	}

	getBodyStream(limit = null) {
		const source = this.request;
		if (limit === null) {
			return source;
		}
		if (parseInt(this.getHeader("content-length", "0"), 10) > limit) {
			throw this.httpError(413, "Payload too large");
		}
		const createError = () => this.httpError(413, "Payload too large");
		let size = 0;
		const stream = source.pipe(
			new Transform({
				transform(chunk, encoding, callback) {
					size += chunk.length;
					if (size > limit) {
						source.destroy();
						callback(createError());
						return;
					}
					callback(null, chunk);
				},
			}),
		);
		source.on("error", (error) => stream.destroy(error));
		return stream;
	}

	getQueries() {
		return this.request.query;
	}

	getQuery(name, defaultValue = null, cast = (v) => v) {
		return name in this.request.query ? cast(this.request.query[name]) : defaultValue;
	}

	getFiles() {
		return Object.keys(this.request.files || {}).map((key) => this.request.files[key].path);
	}

	getParams() {
		return this.request.params;
	}

	getParam(name, defaultValue = null) {
		return name in this.request.params ? this.request.params[name] : defaultValue;
	}

	sendStatus(code, message = null) {
		this.setStatus(code);
		if (typeof message === "string" && !this.response.hasHeader("Content-Type")) {
			this.response.setHeader("Content-Type", "text/plain; charset=utf-8");
		}
		if (code >= 400 && !this.response.hasHeader("Content-Security-Policy")) {
			this.response.setHeader("Content-Security-Policy", "default-src 'none'");
		}
		this.send(message);
	}

	sendJson(data) {
		Exception.assert(
			typeof data == "object",
			"{}: data must be a json object, instead received: {}",
			typeof data,
			data,
		);
		this.response.json(data);
		this.response.end();
	}

	async sendFile(data) {
		return new Promise((resolve, reject) => {
			this.response.sendFile(data, (err) => {
				if (err) {
					reject(err);
				} else {
					resolve();
				}
			});
		});
	}

	async sendStream(data, ...transforms) {
		try {
			await pipeline(data, ...transforms, this.response);
		} catch (e) {
			if (e.code === "ERR_STREAM_PREMATURE_CLOSE") {
				// Client disconnected before the stream completed.
				// This is expected behavior, not a server error.
				return;
			}
			throw e;
		}
	}

	send(data = null) {
		if (data != null) {
			this.response.send(data);
		}
		this.response.end();
	}

	redirect(url) {
		this.response.redirect(url);
		this.response.end();
	}

	httpError(...args) {
		return new HttpError(...args);
	}
}

/// Websocket context.
export class WebsocketServerContext {
	constructor(ws, params, request) {
		this.ws = ws;
		this.params = params;
		this.request = request;
		this.session = null;
	}

	getParams() {
		return this.params;
	}

	getParam(name, defaultValue = null) {
		return name in this.params ? this.params[name] : defaultValue;
	}

	getHeader(name, defaultValue = null) {
		return this.request.headers[name] ?? defaultValue;
	}

	getQuery(name, defaultValue = null, cast = (v) => v) {
		const queries = new URL(this.request.url, "http://dummy").searchParams;
		return queries.has(name) ? cast(queries.get(name)) : defaultValue;
	}

	getCookie(name, defaultValue = null) {
		const cookies = this.request.headers.cookie ?? "";
		for (const entry of cookies.split(";")) {
			const [key, ...value] = entry.trim().split("=");
			if (key === name) {
				return value.join("=");
			}
		}
		return defaultValue;
	}

	send(data) {
		this.ws.send(data);
	}

	read(handler) {
		this.ws.on("message", handler);
	}

	exit(handler) {
		this.ws.on("close", handler);
	}
}
