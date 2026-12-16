import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import { fromChunk, toString } from "#bzd/nodejs/core/stream.js";
import { HttpError } from "#bzd/nodejs/core/http/server_context.js";
import HttpServerContextCommon from "../server_context_common.js";

const Exception = ExceptionFactory("http", "server", "context", "mock");

export default class MockServerContext extends HttpServerContextCommon {
	constructor() {
		super();
		this.request = {
			path: null,
			method: "GET",
			query: {},
			params: {},
			headers: {},
			cookies: {},
			files: [],
			type: "default",
			data: "",
		};
		this.response = {
			status: null,
			data: null,
			redirect: null,
			end: false,
			headers: {},
		};
		this.session = null;
	}

	static make(request = {}) {
		const context = new MockServerContext();
		Object.assign(context.request, request);
		return context;
	}

	withPath(url) {
		const parsedUrl = new URL(url, "http://dummy");
		this.request.path = parsedUrl.pathname;
		Object.assign(this.request.query, Object.fromEntries(parsedUrl.searchParams.entries()));
		return this;
	}

	withParams(params) {
		Object.assign(this.request.params, params);
		return this;
	}

	getHost() {
		return "https://dummy";
	}

	getPath() {
		return this.request.path;
	}

	hasHeader(name) {
		return name in this.request.headers;
	}

	getHeaders() {
		const headers = Object.assign(
			{
				host: this.getHost(),
				connection: "close",
				"content-length": String(this.request.data).length,
			},
			this.request.headers,
		);
		// Set key to lower case.
		return Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
	}

	getHeader(name, defaultValue = null, allowMultiple = false) {
		const headers = this.getHeaders();
		const header = headers[name] ?? null;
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
		this.response.headers[key] = valueOrValues;
		return this;
	}

	setCookie(name, value, options = {}) {
		this.request.cookies[name] = value;
		return this;
	}

	getCookie(name, defaultValue = null) {
		return name in this.request.cookies ? this.request.cookies[name] : defaultValue;
	}

	deleteCookie(name) {
		delete this.request.cookies[name];
	}

	isResponseSent() {
		return this.response.end;
	}

	setStatus(code) {
		Exception.assert(!this.response.end, "Response is already sent.");
		Exception.assert(this.response.status === null, "Status already set.");
		this.response.status = code;
	}

	// todo
	getBodyStream(limit = null) {
		const data = this.request.data;
		if (limit !== null && String(data).length > limit) {
			throw this.httpError(413, "Payload too large");
		}
		return data && typeof data.pipe === "function" ? data : fromChunk(data);
	}

	getBody() {
		switch (this.request.type) {
			case "raw":
				let content = this.request.method + " " + this.request.path + " HTTP/1.1\r\n";
				for (const [header, valueOrValues] of Object.entries(this.getHeaders())) {
					for (const value of Array.isArray(valueOrValues) ? valueOrValues : [valueOrValues]) {
						content += header + ": " + value + "\r\n";
					}
				}
				content += "\r\n\r\n";
				content += this.request.data;
				return content;
			case "default":
				return this.request.data;
		}
	}

	getQueries() {
		return this.request.query;
	}

	getQuery(name, defaultValue = null, cast = (v) => v) {
		return name in this.request.query ? cast(this.request.query[name]) : defaultValue;
	}

	getFiles() {
		return this.request.files;
	}

	getParams() {
		return this.request.params;
	}

	getParam(name, defaultValue = null) {
		return name in this.request.params ? this.request.params[name] : defaultValue;
	}

	sendStatus(code, message = null) {
		this.setStatus(code);
		const headerNames = Object.keys(this.response.headers).map((name) => name.toLowerCase());
		if (typeof message === "string" && !headerNames.includes("content-type")) {
			this.setHeader("Content-Type", "text/plain; charset=utf-8");
		}
		if (code >= 400 && !headerNames.includes("content-security-policy")) {
			this.setHeader("Content-Security-Policy", "default-src 'none'");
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
		this.send(data);
	}

	async sendFile(data) {
		this.send(data);
	}

	async sendStream(data, ...transforms) {
		const buffer = await toString(data, ...transforms);
		this.send(buffer);
	}

	send(data = null) {
		Exception.assert(!this.response.end, "Response is already sent.");
		Exception.assert(this.response.data === null, "Response data is set.");
		this.response.data = data;
		this.response.end = true;
	}

	redirect(url) {
		this.response.redirect = url;
		this.response.end = true;
	}

	httpError(...args) {
		return new HttpError(...args);
	}
}
