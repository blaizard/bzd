import pathlib from "#bzd/nodejs/utils/pathlib.js";
import LoggerFactory from "#bzd/nodejs/core/log.js";
import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import { FileNotFoundError } from "#bzd/nodejs/db/storage/storage.js";
import { HttpClient } from "#bzd/nodejs/core/http/client.js";
import { assertUrlSafe } from "#bzd/nodejs/core/http/client/ssrf.js";
import {
	buildCacheEntryStream,
	CacheEntryError,
	readCacheEntry,
} from "#bzd/apps/artifacts/plugins/extension/caching_proxy/cache_entry.js";
import { teeReadStream } from "#bzd/nodejs/core/stream.js";
import Permissions from "#bzd/nodejs/db/storage/permissions.js";

import { createHash } from "crypto";

const Log = LoggerFactory("apps", "plugin", "caching-proxy");
const Exception = ExceptionFactory("apps", "plugin", "caching-proxy");

// Headers to be used to compute the cache key, they might have an effect on the content.
const HEADERS_CACHE_KEY = ["accept-encoding", "accept", "accept-language"];
// Headers to remove from the request.
const HEADERS_REQUEST_BLACKLIST = new Set([
	"host",
	"proxy-authenticate",
	"proxy-authorization",
	"trailer",
	"transfer-encoding",
	"upgrade",
	"range",
]);
// Headers to return in the response.
const HEADERS_RESPONSE = new Set([
	"content-length",
	"content-disposition",
	"content-type",
	"last-modified",
	"content-encoding",
	"etag",
]);
// Path to access the metadata of the files (it includes the access timestamp).
const PATH_GLOBAL_METADATA = "metadata.json";

function sanitizePathSegment(segment) {
	return segment
		.replace(/[^a-zA-Z0-9._-]+/g, "-")
		.replace(/^[-.]+/, "")
		.slice(0, 100);
}

function inputsToCacheKey(url, headers) {
	const toHash = [
		url.toString(),
		...HEADERS_CACHE_KEY.filter((name) => name in headers).map((name) => name + "=" + headers[name]),
	];
	return createHash("md5").update(toHash.join("\n")).digest("hex").slice(0, 32);
}

function inputsToPath(urlStr, headers) {
	try {
		const url = new URL(urlStr);
		const host = sanitizePathSegment(url.host);
		const segments = url.pathname.split("/").map(sanitizePathSegment).filter(Boolean);
		const cacheKey = inputsToCacheKey(url, headers);
		return [host, ...segments, cacheKey];
	} catch (e) {
		Exception.errorPrecondition("The url '{}' is malformed: {}", urlStr, e.message);
	}
}

function sendMetadata(context, metadata) {
	context.setStatus(metadata.status);
	for (const [name, value] of Object.entries(metadata.headers)) {
		context.setHeader(name, value);
	}
}

async function fetchFile(context, url, headers, allowList) {
	const headersRequest = Object.fromEntries(
		Object.entries(headers).filter(([headerName]) => {
			return !HEADERS_REQUEST_BLACKLIST.has(headerName);
		}),
	);
	headersRequest["host"] = new URL(url).host;
	headersRequest["user-agent"] = "bzd/proxy 1.0";
	const [readStream, headersResponse, code] = await HttpClient.get(url, {
		headers: headersRequest,
		expect: "stream",
		includeAll: true,
		throwOnResponseError: false,
		onFetch: (url) => assertUrlSafe(url, { allowList }),
	});
	const metadata = {
		headers: Object.fromEntries(
			Object.entries(headersResponse).filter(([headerName]) => HEADERS_RESPONSE.has(headerName)),
		),
		status: code,
	};
	sendMetadata(context, metadata);
	return [metadata, readStream];
}

function sendErrorFromException(context, url, error) {
	const message = "Error while fetching " + url + ": " + error.message;
	if (context.isResponseSent()) {
		Log.warning("Response already sent to client; {}", message);
		return;
	}
	try {
		context.sendStatus(500, message);
	} catch (e) {
		Log.warning("Response already sent to client; {}", message);
	}
}

async function readGlobalMetadata(storage) {
	try {
		const content = await storage.readToString([PATH_GLOBAL_METADATA]);
		return JSON.parse(content);
	} catch (e) {
		if (e instanceof FileNotFoundError) {
			return {};
		}
		throw e;
	}
}

async function syncGlobalMetadata(plugin, metadataUpdate) {
	let keys = Object.keys(metadataUpdate);
	const nbEntries = keys.length;
	if (nbEntries > 0) {
		const storage = plugin.getStorage();
		await plugin.locks.lock(PATH_GLOBAL_METADATA, async () => {
			const metadata = await readGlobalMetadata(storage);
			while (keys.length > 0) {
				const path = keys.pop();
				metadata[path] = metadataUpdate[path];
				delete metadataUpdate[path];
			}
			const serializedMetadata = JSON.stringify(metadata);
			await storage.writeFromChunk([PATH_GLOBAL_METADATA], serializedMetadata);
		});
	}
	return nbEntries;
}

export default function extensionCachingProxy(plugin, options, provider, endpoints) {
	if (!("cachingProxy" in options)) {
		return;
	}

	const maxStorageSize = options["cachingProxy"]["maxStorageSize"];
	const allowList = options["cachingProxy"]["allowList"] ?? [];

	// Contains update on the access metadata of all files.
	let globalMetadataUpdate = {};

	endpoints.register("get", "/@caching-proxy/{schema}/{path:*}", async (context) => {
		const schema = context.getParam("schema");
		const path = context.getParam("path", "");
		Exception.assertPrecondition(
			schema === "http" || schema === "https",
			"Unsupported schema '{}' for the caching proxy.",
			schema,
		);
		const url = schema + "://" + path;
		const headersRequest = context.getHeaders();
		const pathList = inputsToPath(url, headersRequest);
		const storage = plugin.getStorage();

		try {
			const readStream = await storage.read(pathList);
			const { metadata, bodyStream } = await readCacheEntry(readStream);
			sendMetadata(context, metadata);
			globalMetadataUpdate[pathList.join("/")] = Date.now();
			await context.sendStream(bodyStream);
			return;
		} catch (e) {
			if (e instanceof CacheEntryError) {
				Log.warning("Removing corrupt cache entry for {}: {}", url, e.message);
				await storage.tryDelete(pathList);
			} else if (!(e instanceof FileNotFoundError)) {
				sendErrorFromException(context, url, e);
				return;
			}
		}

		const [metadata, readStream] = await fetchFile(context, url, headersRequest, allowList);
		if (metadata.status < 200 || metadata.status >= 300) {
			Log.warning("Fetching {} failed with HTTP code {}, ignoring.", url, metadata.status);
			try {
				await context.sendStream(readStream);
			} catch (e) {
				sendErrorFromException(context, url, e);
			}
		} else {
			// Fetch a local copy and save it to the storage.
			const maybeLock = await plugin.locks.tryLock(pathList.join("/"));
			if (maybeLock) {
				Log.info("Fetching {} {}", url, metadata.status);
				const temporaryPath = pathList.with(-1, "." + pathList.at(-1) + ".temp");
				const [streamSend, streamWrite] = teeReadStream(readStream);
				const promiseSend = context.sendStream(streamSend);
				const promiseWrite = storage.write(temporaryPath, buildCacheEntryStream(metadata, streamWrite), /*mkdir*/ true);
				try {
					await Promise.all([promiseSend, promiseWrite]);
					await storage.move(temporaryPath, pathList);
					globalMetadataUpdate[pathList.join("/")] = Date.now();
				} catch (e) {
					// Destroy all the pipes first.
					readStream.destroy();
					streamSend.destroy();
					streamWrite.destroy();
					// Prevent Unhandled Promise Rejections.
					await Promise.all([promiseSend.catch(() => {}), promiseWrite.catch(() => {})]);
					// Only after cleanup, delete the files and report the error.
					await storage.tryDelete(temporaryPath);
					await storage.tryDelete(pathList);
					sendErrorFromException(context, url, e);
				} finally {
					await maybeLock.unlock();
				}
			}
			// If the file is already being fetched.
			else {
				try {
					await context.sendStream(readStream);
				} catch (e) {
					sendErrorFromException(context, url, e);
				}
			}
		}
	});

	// Add a garbage collector if needed.
	if (maxStorageSize) {
		provider.addTimeTriggeredProcess(
			"cache.garbage-collect",
			async () => {
				const storage = plugin.getStorage();
				let current = {};
				const dirs = [];
				const dirsWithFile = new Set();
				for await (const [path, entry] of storage.walk([], /*maxOrPaging*/ 100, /*includeMetadata*/ true)) {
					// Ignore top-level files, as these are used by the system or store metadata.
					if (!path.length) {
						continue;
					}
					// If it's a file.
					if (!Permissions.makeFromEntry(entry).isList()) {
						current[[...path, entry.name].join("/")] = entry.size;
						// Mark every ancestor directory as containing at least one file descendant.
						let parent = path.slice();
						while (parent.length) {
							dirsWithFile.add(parent.join("/"));
							parent.pop();
						}
					} else {
						// Keep track of the directories.
						dirs.push([...path, entry.name]);
					}
				}
				const totalSize = Object.values(current).reduce((sum, value) => sum + value, 0);
				let stats = {
					originalTotalSize: totalSize,
					orphanFilesDeleted: 0,
					orphanMetadataDeleted: 0,
					orphanDirectoriesDeleted: 0,
					filesDeleted: 0,
				};

				// Phase 0: delete orphan leaf directories (no file descendants), deepest first
				// so each directory is empty when removed. This ensures correct behavior and
				// accurate counting across all storage backends.
				// Note: directories left empty by Phase 1/2 file eviction below are not rescanned
				// (no extra walk is performed) and will be cleaned up on the next GC cycle.
				dirs.sort((a, b) => b.length - a.length);
				for (const dir of dirs) {
					if (!dirsWithFile.has(dir.join("/"))) {
						await storage.tryDelete(dir);
						++stats.orphanDirectoriesDeleted;
					}
				}

				// If it needs some cleanup.
				if (totalSize > maxStorageSize) {
					// Make sure the metadata is in-sync with the actual.
					await syncGlobalMetadata(plugin, globalMetadataUpdate);
					await plugin.locks.lock(PATH_GLOBAL_METADATA, async () => {
						const metadata = await readGlobalMetadata(storage);

						// Phase 1: delete orphan files not tracked in metadata.
						for (const path of Object.keys(current)) {
							if (!(path in metadata)) {
								await storage.tryDelete(path.split("/"));
								delete current[path];
								++stats.orphanFilesDeleted;
							}
						}

						// Remove stale metadata entries for files that no longer exist on disk.
						for (const path of Object.keys(metadata)) {
							if (!(path in current)) {
								delete metadata[path];
								++stats.orphanMetadataDeleted;
							}
						}

						// Phase 2: evict oldest entries until under budget.
						let remainingSize = Object.values(current).reduce((sum, value) => sum + value, 0);
						const sortedPaths = Object.entries(metadata)
							.sort((a, b) => a[1] - b[1])
							.map(([path]) => path);
						for (const path of sortedPaths) {
							if (remainingSize <= maxStorageSize) {
								break;
							}
							if (path in current) {
								remainingSize -= current[path];
								await storage.tryDelete(path.split("/"));
								delete metadata[path];
								delete current[path];
								++stats.filesDeleted;
							}
						}

						// Persist cleaned metadata.
						const serializedMetadata = JSON.stringify(metadata);
						await storage.writeFromChunk([PATH_GLOBAL_METADATA], serializedMetadata);
					});
				}

				return Object.assign(
					{
						totalSize: Object.values(current).reduce((sum, value) => sum + value, 0),
					},
					stats,
				);
			},
			{
				periodS: 3600,
			},
		);
	}

	provider.addTimeTriggeredProcess(
		"cache.update-metadata",
		async () => {
			return await syncGlobalMetadata(plugin, globalMetadataUpdate);
		},
		{
			periodS: 60,
		},
	);
}
