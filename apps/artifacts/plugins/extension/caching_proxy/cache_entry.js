import { Readable } from "stream";

export class CacheEntryError extends Error {}

// Store/read an entry on/from disk with the following format:
// - 4-byte length metadata
// - json metadata
// - body

export function buildCacheEntryStream(metadata, readStream) {
	const metadataSerialized = JSON.stringify(metadata);
	const metadataBuffer = Buffer.from(metadataSerialized, "utf8");
	const lengthBuffer = Buffer.alloc(4);
	lengthBuffer.writeUInt32BE(metadataBuffer.length, 0);

	return Readable.from(
		(async function* () {
			yield lengthBuffer;
			yield metadataBuffer;
			for await (const chunk of readStream) {
				yield chunk;
			}
		})(),
	);
}

export async function readCacheEntry(readStream) {
	const iterator = readStream[Symbol.asyncIterator]();
	let buffer = Buffer.alloc(0);
	while (true) {
		const { value, done } = await iterator.next();
		if (done) {
			throw new CacheEntryError("Truncated cache entry");
		}
		buffer = Buffer.concat([buffer, value]);
		if (buffer.length < 4) {
			continue;
		}
		const metadataLength = buffer.readUInt32BE(0);
		const bodyOffset = 4 + metadataLength;
		if (buffer.length < bodyOffset) {
			continue;
		}
		let metadata;
		try {
			metadata = JSON.parse(buffer.subarray(4, bodyOffset).toString("utf8"));
		} catch (e) {
			readStream.destroy();
			throw new CacheEntryError("Corrupt metadata: " + e.message);
		}
		const remaining = buffer.subarray(bodyOffset);
		const bodyStream = Readable.from(
			(async function* () {
				if (remaining.length > 0) {
					yield remaining;
				}
				while (true) {
					const { value, done } = await iterator.next();
					if (done) {
						return;
					}
					yield value;
				}
			})(),
		);
		bodyStream.on("close", () => readStream.destroy());
		return { metadata, bodyStream };
	}
}
