import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import Data from "#bzd/nodejs/db/data/data.js";
import KeyMapping from "#bzd/nodejs/db/data/key_mapping.js";
import { timestampUs } from "#bzd/nodejs/utils/timestamp.js";

const Exception = ExceptionFactory("test", "db", "data");

describe("Nodes", () => {
	describe("Data", () => {
		it("basic", async () => {
			const data = new Data();

			// Insert single.
			data.insert("hello", [[["a", "b"], 12]]);
			// Insert multi.
			data.insert("hello", [
				[["a", "c", "e"], 1],
				[["a", "c", "d"], 13],
				[["a", "c", "d", "f"], 4],
			]);
			// Insert child entry of another leaf.
			data.insert("hello", [[["a", "b", "d"], -3]]);
			// Insert expired data.
			data.insert("hello", [[["a", "d", "expired"], 42]], 10);

			// get w/no options.
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"] });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), 12);
			}

			// get wrong key.
			{
				const result1 = await data.get({ uid: "hello", key: ["a"] });
				Exception.assert(result1.isEmpty());
				const result2 = await data.get({ uid: "hello", key: ["a", "b", "c"] });
				Exception.assert(result2.isEmpty());
				const result3 = await data.get({ uid: "hello", key: ["a", "c"] });
				Exception.assert(result3.isEmpty());
				const result4 = await data.get({ uid: "hello", key: [] });
				Exception.assert(result4.isEmpty());
				const result5 = await data.get({ uid: "hellop", key: ["a", "b"] });
				Exception.assert(result5.isEmpty());
			}

			// get w/metadata
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], metadata: true });
				Exception.assert(result.hasValue());
				Exception.assert(typeof result.value()[0] == "number");
				Exception.assertEqual(result.value()[1], 12);
			}

			// get expired
			{
				// Expired entries are returned by default.
				const result = await data.get({ uid: "hello", key: ["a", "d", "expired"] });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), 42);

				// But excluded when fresh is requested.
				const resultFresh = await data.get({ uid: "hello", key: ["a", "d", "expired"], fresh: true });
				Exception.assert(!resultFresh.hasValue());
			}

			// get w/children
			{
				const result = await data.get({ uid: "hello", key: ["a", "c"], children: 1 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), [
					[["d"], 13],
					[["e"], 1],
				]);
			}

			// get w/children with level 2
			{
				const result = await data.get({ uid: "hello", key: ["a", "c"], children: 2 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), [
					[["d"], 13],
					[["d", "f"], 4],
					[["e"], 1],
				]);
			}

			// get w/children from leaf
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], children: 1 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), [
					[[], 12],
					[["d"], -3],
				]);
			}

			// get w/children wrong key
			{
				const result = await data.get({ uid: "hello", key: ["a", "u"], children: 1 });
				Exception.assert(!result.hasValue());
			}

			// get w/children wrong key '_'
			{
				const result = await data.get({ uid: "hello", key: ["a", "b", "_"], children: 1 });
				Exception.assert(!result.hasValue());
			}
		}).timeout(5000);

		it("skips an entry with the same timestamp", async () => {
			const data = new Data();
			const timestamp = 123456789;

			// A repeated value at the same timestamp keeps a single entry.
			data.insert("hello", [[["a"], "first"]], timestamp);
			data.insert("hello", [[["a"], "first"]], timestamp);
			{
				const result = await data.get({ uid: "hello", key: ["a"], count: 10 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, ["first"]);
			}

			// A different value at the same timestamp is ignored.
			data.insert("hello", [[["a"], "second"]], timestamp);
			{
				const result = await data.get({ uid: "hello", key: ["a"], count: 10 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, ["first"]);
			}
		});

		it("count", async () => {
			const data = new Data();

			data.insert("hello", [[["a", "b"], 1]]);
			data.insert("hello", [[["a", "b"], 2]]);

			// get w/no options.
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"] });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), 2);
			}

			// count of 1 should return an array
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 1 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [2]);
			}

			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 2 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [2, 1]);
			}

			// count greater than data
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 3 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [2, 1]);
			}

			// wrong key
			{
				const result = await data.get({ uid: "hello", key: ["a", "c"], count: 2 });
				Exception.assert(result.isEmpty());
			}
		});

		it("count of zero", async () => {
			const data = new Data();
			data.insert("hello", [[["a", "b"], 1]]);

			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 0 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), { data: [], continuation: null });
			}

			{
				const result = await data.get({ uid: "hello", key: ["a", "unknown"], count: 0 });
				Exception.assert(result.isEmpty());
			}
		});

		it("continuation", async () => {
			const data = new Data();
			const timestamp = timestampUs();
			const internal = KeyMapping.keyToInternal(["a", "b"]);
			const continuation1 = JSON.stringify({ [internal]: { timestamp: timestamp - 1, offset: 1 } });
			const continuation2 = JSON.stringify({ [internal]: { timestamp: timestamp - 3, offset: 1 } });

			data.insert("hello", [[["a", "b"], 1]], timestamp - 4);
			data.insert("hello", [[["a", "b"], 2]], timestamp - 3);
			data.insert("hello", [[["a", "b"], 3]], timestamp - 2);
			data.insert("hello", [[["a", "b"], 4]], timestamp - 1);
			data.insert("hello", [[["a", "b"], 5]], timestamp);

			// First page.
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 2 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [5, 4]);
				Exception.assertEqual(result.value().continuation, continuation1);
			}

			// Second page using the previous continuation.
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 2, continuation: continuation1 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [3, 2]);
				Exception.assertEqual(result.value().continuation, continuation2);
			}

			// Last page, the continuation is done.
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 2, continuation: continuation2 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [1]);
				Exception.assertEqual(result.value().continuation, null);
			}

			// Without a continuation the first page is returned again.
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 2 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [5, 4]);
			}
		});

		it("continuation children", async () => {
			const data = new Data();
			const timestamp = timestampUs();
			const internalA = KeyMapping.keyToInternal(["sensor", "a"]);
			const internalB = KeyMapping.keyToInternal(["sensor", "b"]);
			const continuation1 = JSON.stringify({
				[internalA]: { timestamp: timestamp - 1, offset: 1 },
				[internalB]: { timestamp: timestamp - 1, offset: 1 },
			});

			data.insert("hello", [[["sensor", "a"], "a1"]], timestamp - 2);
			data.insert("hello", [[["sensor", "a"], "a2"]], timestamp - 1);
			data.insert("hello", [[["sensor", "a"], "a3"]], timestamp);
			data.insert("hello", [[["sensor", "b"], "b1"]], timestamp - 2);
			data.insert("hello", [[["sensor", "b"], "b2"]], timestamp - 1);
			data.insert("hello", [[["sensor", "b"], "b3"]], timestamp);

			// First page, one continuation per child.
			{
				const result = await data.get({ uid: "hello", key: ["sensor"], children: 1, count: 2 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [
					[["a"], ["a3", "a2"]],
					[["b"], ["b3", "b2"]],
				]);
				Exception.assertEqual(result.value().continuation, continuation1);
			}

			// Second page, both children are done.
			{
				const result = await data.get({
					uid: "hello",
					key: ["sensor"],
					children: 1,
					count: 2,
					continuation: continuation1,
				});
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [
					[["a"], ["a1"]],
					[["b"], ["b1"]],
				]);
				Exception.assertEqual(result.value().continuation, null);
			}
		});

		it("timestamp", async () => {
			const data = new Data();
			const timestamp = timestampUs();

			data.insert("hello", [[["a", "b"], 1]], timestamp - 2);
			data.insert("hello", [[["a", "b"], 10]], timestamp);
			data.insert("hello", [[["a", "b"], 2]], timestamp - 1);
			data.insert("hello", [[["a", "b"], 0]], timestamp - 3);

			// read all
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 10 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [10, 2, 1, 0]);
			}

			// read all after 2
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 10, after: timestamp - 1 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [10]);
			}

			// read 2 entries after 2
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 2, after: timestamp - 3 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [10, 2]);
			}

			// read all entries after 10
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 10, after: timestamp });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, []);
			}

			// read all before 2
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 10, before: timestamp - 1 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [1, 0]);
			}

			// read 2 entries before 10
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 2, before: timestamp });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [2, 1]);
			}

			// read all entries before 0
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 10, before: timestamp - 3 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, []);
			}
		});

		it("float timestamp is floored to integer us", async () => {
			const data = new Data();
			const timestamp = timestampUs();

			data.insert("hello", [[["a", "b"], 1]], timestamp - 0.7);
			data.insert("hello", [[["a", "b"], 10]], timestamp + 0.2);

			// The timestamp is floored and returned as an integer.
			const result = await data.get({ uid: "hello", key: ["a", "b"], count: 2, metadata: true });
			Exception.assert(result.hasValue());
			Exception.assertEqual(
				result.value().data.map(([t]) => t),
				[timestamp, Math.floor(timestamp - 0.7)],
			);
		});

		it("expired", async () => {
			const data = new Data();
			const timestamp = timestampUs();
			const expiredTimestamp = timestamp - 1000000 * 1000;

			data.insert("hello", [[["a", "b"], 1]], timestamp);
			data.insert("hello", [[["a", "b"], 10]], expiredTimestamp);

			// read all w/o metadata, expired entries are included by default
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 10 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [1, 10]);
			}

			// read all w/metadata, expired entries are included by default
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 10, metadata: true });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [
					[timestamp, 1, 60, ""],
					[expiredTimestamp, 10],
				]);
			}

			// read only fresh w/o metadata
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 10, fresh: true });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [1]);
			}

			// read only fresh w/metadata
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], count: 10, metadata: true, fresh: true });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [[timestamp, 1, 60, ""]]);
			}
		});

		it("include", async () => {
			const data = new Data();

			data.insert("hello", [[["a", "b"], 1]]);
			data.insert("hello", [[["a", "b", "c"], 10]]);
			data.insert("hello", [[["a"], 2]]);
			data.insert("hello", [[["a", "b", "d"], 0]]);

			// absolute
			{
				const result = await data.get({ uid: "hello", key: [], include: [["a", "b"]] });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), [[["a", "b"], 1]]);
			}

			// multi values
			{
				const result = await data.get({
					uid: "hello",
					key: ["a"],
					include: [
						["b", "c"],
						["b", "d"],
					],
				});
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), [
					[["b", "c"], 10],
					[["b", "d"], 0],
				]);
			}

			// include empty path
			{
				const result = await data.get({ uid: "hello", key: ["a"], include: [["b", "c"], []] });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), [
					[["b", "c"], 10],
					[[], 2],
				]);
			}

			// non existing path
			{
				const result = await data.get({ uid: "hello", key: ["a"], include: [["abc"], ["hello"]] });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), []);
			}

			// absolute children
			{
				const result = await data.get({ uid: "hello", key: [], include: [["a", "b"]], children: 1 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), [
					[["a", "b"], 1],
					[["a", "b", "c"], 10],
					[["a", "b", "d"], 0],
				]);
			}

			// children
			{
				const result = await data.get({ uid: "hello", key: ["a", "b"], include: [["c"], ["d"]], children: 1 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), [
					[["c"], 10],
					[["d"], 0],
				]);
			}

			// include non existent
			{
				const result = await data.get({ uid: "hello", key: [], include: [["a", "b"], ["d"]], children: 1 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), [
					[["a", "b"], 1],
					[["a", "b", "c"], 10],
					[["a", "b", "d"], 0],
				]);
			}
		});

		it("external after", async () => {
			let useExternal = false;
			let externalData = [];
			const data = new Data({
				external: (..._) => {
					useExternal = true;
					return externalData;
				},
			});
			const timestamp = timestampUs();

			data.insert("hello", [[["a"], 1]], timestamp + 1);
			data.insert("hello", [[["a"], 2]], timestamp + 2);
			data.insert("hello", [[["a"], 3]], timestamp + 3);
			data.insert("hello", [[["a"], 4]], timestamp + 4);
			data.insert("hello", [[["a"], 5]], timestamp + 5);

			{
				useExternal = false;
				const result = await data.get({ uid: "hello", key: ["a"], after: timestamp + 1, count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [5, 4, 3, 2]);
				Exception.assert(!useExternal);
			}

			{
				useExternal = false;
				externalData = [];
				const result = await data.get({ uid: "hello", key: ["a"], after: timestamp, count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [5, 4, 3, 2, 1]);
				Exception.assert(useExternal);
			}

			{
				useExternal = false;
				externalData = [[timestamp, 0]];
				const result = await data.get({ uid: "hello", key: ["a"], after: timestamp - 1, count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [4, 3, 2, 1, 0]);
				Exception.assert(useExternal);
			}

			{
				useExternal = false;
				externalData = [
					[timestamp + 0.5, 0.5],
					[timestamp, 0],
				];
				const result = await data.get({ uid: "hello", key: ["a"], after: timestamp - 1, count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [3, 2, 1, 0.5, 0]);
				Exception.assert(useExternal);
			}

			{
				// overlapping data from external.

				useExternal = false;
				externalData = [
					[timestamp + 1, 1],
					[timestamp + 0.5, 0.5],
					[timestamp, 0],
				];
				const result = await data.get({ uid: "hello", key: ["a"], after: timestamp - 1, count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [3, 2, 1, 0.5, 0]);
				Exception.assert(useExternal);
			}

			{
				useExternal = false;
				externalData = null;
				const result = await data.get({ uid: "hello", key: ["b"], after: timestamp + 2, count: 5 });
				Exception.assert(!result.hasValue());
				Exception.assert(useExternal);
			}

			{
				useExternal = false;
				externalData = null;
				const result = await data.get({ uid: "world", key: ["a"], after: timestamp + 2, count: 5 });
				Exception.assert(!result.hasValue());
				Exception.assert(useExternal);
			}
		});

		it("external before", async () => {
			let useExternal = false;
			let externalData = [];
			const data = new Data({
				external: (uid, internal, count, after, before) => {
					useExternal = true;
					return externalData === null ? null : externalData.slice(0, count);
				},
			});
			const timestamp = timestampUs();

			data.insert("hello", [[["a"], 1]], timestamp + 1);
			data.insert("hello", [[["a"], 2]], timestamp + 2);
			data.insert("hello", [[["a"], 3]], timestamp + 3);
			data.insert("hello", [[["a"], 4]], timestamp + 4);
			data.insert("hello", [[["a"], 5]], timestamp + 5);

			{
				useExternal = false;
				const result = await data.get({ uid: "hello", key: ["a"], before: timestamp + 10, count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [5, 4, 3, 2, 1]);
				Exception.assert(!useExternal);
			}

			{
				useExternal = false;
				externalData = [];
				const result = await data.get({ uid: "hello", key: ["a"], before: timestamp + 5, count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [4, 3, 2, 1]);
				Exception.assert(useExternal);
			}

			{
				useExternal = false;
				externalData = [[timestamp, 0]];
				const result = await data.get({ uid: "hello", key: ["a"], before: timestamp + 5, count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [4, 3, 2, 1, 0]);
				Exception.assert(useExternal);
			}

			{
				useExternal = false;
				externalData = [
					[timestamp + 0.5, 0.5],
					[timestamp, 0],
					[timestamp - 1, -1],
					[timestamp - 2, -2],
				];
				const result = await data.get({ uid: "hello", key: ["a"], before: timestamp + 2, count: 3 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [1, 0.5, 0]);
				Exception.assert(useExternal);
			}

			{
				useExternal = false;
				externalData = [
					[timestamp - 2, -2],
					[timestamp - 3, -3],
				];
				const result = await data.get({ uid: "hello", key: ["a"], before: timestamp - 1, count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [-2, -3]);
				Exception.assert(useExternal);
			}

			{
				useExternal = false;
				externalData = [
					[timestamp, 0],
					[timestamp - 1, -1],
				];
				const result = await data.get({ uid: "hello", key: ["a"], before: timestamp + 2, count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [1, 0, -1]);
				Exception.assert(useExternal);
			}

			{
				useExternal = false;
				externalData = null;
				const result = await data.get({ uid: "hello", key: ["b"], before: timestamp + 2, count: 5 });
				Exception.assert(!result.hasValue());
				Exception.assert(useExternal);
			}

			{
				useExternal = false;
				externalData = null;
				const result = await data.get({ uid: "world", key: ["a"], before: timestamp + 2, count: 5 });
				Exception.assert(!result.hasValue());
				Exception.assert(useExternal);
			}
		});

		it("external before/after", async () => {
			let useExternal = false;
			let externalData = [];
			const data = new Data({
				external: (uid, internal, count, after, before) => {
					useExternal = true;
					return externalData === null ? null : externalData.slice(0, count);
				},
			});
			const timestamp = timestampUs();

			data.insert("hello", [[["a"], 1]], timestamp + 1);
			data.insert("hello", [[["a"], 2]], timestamp + 2);
			data.insert("hello", [[["a"], 3]], timestamp + 3);
			data.insert("hello", [[["a"], 4]], timestamp + 4);
			data.insert("hello", [[["a"], 5]], timestamp + 5);

			// ask :  [ ]
			// data: [ local ][ extern ]
			{
				useExternal = false;
				const result = await data.get({
					uid: "hello",
					key: ["a"],
					before: timestamp + 5,
					after: timestamp + 2,
					count: 5,
				});
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [4, 3]);
				Exception.assert(!useExternal);
			}

			// ask : [ ]
			// data:    [ local ][ extern ]
			{
				useExternal = false;
				const result = await data.get({
					uid: "hello",
					key: ["a"],
					before: timestamp + 10,
					after: timestamp + 5,
					count: 5,
				});
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, []);
				Exception.assert(!useExternal);
			}

			// ask : [     ]
			// data:   [ local ][ extern ]
			{
				useExternal = false;
				const result = await data.get({
					uid: "hello",
					key: ["a"],
					before: timestamp + 9,
					after: timestamp + 3,
					count: 5,
				});
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [5, 4]);
				Exception.assert(!useExternal);
			}

			// ask :            [  ]
			// data: [ local ][ extern ]
			{
				useExternal = false;
				externalData = [
					[timestamp - 1, -1],
					[timestamp - 2, -2],
				];
				const result = await data.get({ uid: "hello", key: ["a"], before: timestamp, after: timestamp - 3, count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [-1, -2]);
				Exception.assert(useExternal);
			}

			// ask :       [     ]
			// data: [ local ][ extern ]
			{
				useExternal = false;
				externalData = [
					[timestamp, 0],
					[timestamp - 1, -1],
					[timestamp - 2, -2],
				];
				const result = await data.get({
					uid: "hello",
					key: ["a"],
					before: timestamp + 2,
					after: timestamp - 3,
					count: 4,
				});
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [1, 0, -1, -2]);
				Exception.assert(useExternal);
			}

			// ask :       [     ]
			// data: [ local ][ extern ]
			// using downsampling on the local data
			{
				useExternal = false;
				externalData = [
					[timestamp, 0],
					[timestamp - 2, -2],
				];
				const result = await data.get({
					uid: "hello",
					key: ["a"],
					before: timestamp + 4,
					after: timestamp - 3,
					count: 4,
				});
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [3, 1, 0, -2]);
				Exception.assert(useExternal);
			}

			// ask :       [     ]
			// data: [ local ][ extern ]
			// using upsampling on the local data
			{
				useExternal = false;
				externalData = [
					[timestamp, 0],
					[timestamp - 2, -2],
				];
				const result = await data.get({
					uid: "hello",
					key: ["a"],
					before: timestamp + 4,
					after: timestamp - 3,
					count: 10,
				});
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [3, 2, 1, 0, -2]);
				Exception.assert(useExternal);
			}

			// ask :       [     ]
			// data: [ local ][ extern ]
			// single local data.
			{
				useExternal = false;
				externalData = [
					[timestamp, 0],
					[timestamp - 2, -2],
				];
				const result = await data.get({
					uid: "hello",
					key: ["a"],
					before: timestamp + 2,
					after: timestamp - 3,
					count: 2,
				});
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [1, 0]);
				Exception.assert(useExternal);
			}
		});

		it("external no-bound", async () => {
			let useExternal = false;
			let externalArgs = null;
			let externalData = [];
			const data = new Data({
				external: (uid, key, count, after, before) => {
					useExternal = true;
					externalArgs = { uid, key, count, after, before };
					return externalData === null ? null : externalData.slice(0, count);
				},
			});
			const timestamp = timestampUs();

			data.insert("hello", [[["a"], 1]], timestamp + 1);
			data.insert("hello", [[["a"], 2]], timestamp + 2);
			data.insert("hello", [[["a"], 3]], timestamp + 3);

			// Enough local data, the external source is not used.
			{
				useExternal = false;
				const result = await data.get({ uid: "hello", key: ["a"], count: 3 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [3, 2, 1]);
				Exception.assert(!useExternal);
			}

			// Not enough local data, the external source is queried for entries older than
			// the oldest local one, so the local and external entries never overlap.
			{
				useExternal = false;
				externalArgs = null;
				externalData = [
					[timestamp, 0],
					[timestamp - 1, -1],
				];
				const result = await data.get({ uid: "hello", key: ["a"], count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [3, 2, 1, 0, -1]);
				Exception.assert(useExternal);
				Exception.assertEqual(externalArgs.after, null);
				Exception.assertEqual(externalArgs.before, timestamp + 1);
				Exception.assertEqual(externalArgs.count, 2);
			}

			// External returns nothing, only the local data is returned.
			{
				useExternal = false;
				externalArgs = null;
				externalData = null;
				const result = await data.get({ uid: "hello", key: ["a"], count: 5 });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value().data, [3, 2, 1]);
				Exception.assert(useExternal);
				Exception.assertEqual(externalArgs.before, timestamp + 1);
			}
		});

		it("prototype pollution", async () => {
			const data = new Data();

			// Insert data under a '__proto__' path, which used to mutate Object.prototype.
			data.insert("hello", [[["__proto__", "shadowed", "marker"], 1]]);

			// The global prototype must not be polluted.
			Exception.assertEqual(Object.prototype.shadowed, undefined);
			Exception.assertEqual({}.shadowed, undefined);

			// The inserted value is still readable through the '__proto__' path.
			{
				const result = await data.get({ uid: "hello", key: ["__proto__", "shadowed", "marker"] });
				Exception.assert(result.hasValue());
				Exception.assertEqual(result.value(), 1);
			}

			// Keys colliding with inherited property names must be readable (no 500 / corruption).
			for (const name of ["shadowed", "constructor", "toString", "hasOwnProperty"]) {
				data.insert("hello", [[[name], 2]]);
				const result = await data.get({ uid: "hello", key: [name] });
				Exception.assert(result.hasValue(), "Key '{}' must be readable", name);
				Exception.assertEqual(result.value(), 2);
			}

			// The tree must expose the '__proto__' node as a regular entry.
			{
				const result = await data.get({ uid: "hello", key: [], children: 10 });
				Exception.assert(result.hasValue());
				Exception.assert(
					result.value().some(([key]) => key[0] == "__proto__"),
					"The tree must contain the '__proto__' entry: {}",
					result.value(),
				);
			}
		});

		it("getChildren", async () => {
			const data = new Data();

			data.insert("hello", [[["a"], 1]]);
			data.insert("hello", [[["b"], 2]]);
			data.insert("hello", [[["c"], 3]]);
			data.insert("hello", [[["c", "d"], 4]]);
			data.insert("hello", [[["a", "b", "c"], 5]]);
			data.insert("hello", [[["a", "c"], 6]]);

			{
				const result = await data.getChildren({ uid: "hello", key: [], children: 0, includeInner: false });
				Exception.assertEqual(result, []);
			}

			{
				const result = await data.getChildren({ uid: "hello", key: [], children: 0, includeInner: true });
				Exception.assertEqual(result, [
					{ key: ["a"], leaf: true },
					{ key: ["b"], leaf: true },
					{ key: ["c"], leaf: true },
				]);
			}

			{
				const result = await data.getChildren({ uid: "hello", key: [], children: 1, includeInner: false });
				Exception.assertEqual(result, [
					{ key: ["a"], leaf: true },
					{ key: ["b"], leaf: true },
					{ key: ["c"], leaf: true },
				]);
			}

			{
				const result = await data.getChildren({ uid: "hello", key: [], children: 2, includeInner: false });
				Exception.assertEqual(result, [
					{ key: ["a"], leaf: true },
					{ key: ["a", "c"], leaf: true },
					{ key: ["b"], leaf: true },
					{ key: ["c"], leaf: true },
					{ key: ["c", "d"], leaf: true },
				]);
			}

			{
				const result = await data.getChildren({ uid: "hello", key: [], children: 3, includeInner: false });
				Exception.assertEqual(result, [
					{ key: ["a"], leaf: true },
					{ key: ["a", "b", "c"], leaf: true },
					{ key: ["a", "c"], leaf: true },
					{ key: ["b"], leaf: true },
					{ key: ["c"], leaf: true },
					{ key: ["c", "d"], leaf: true },
				]);
			}

			{
				const result = await data.getChildren({ uid: "hello", key: ["a"], children: 2, includeInner: false });
				Exception.assertEqual(result, [
					{ key: [], leaf: true },
					{ key: ["b", "c"], leaf: true },
					{ key: ["c"], leaf: true },
				]);
			}

			{
				const result = await data.getChildren({ uid: "hello", key: ["hello"], children: 0, includeInner: false });
				Exception.assertEqual(result, null);
			}
		});

		it("continuation malformed", async () => {
			const data = new Data();
			await Exception.assertThrows(() => data.get({ uid: "hello", key: ["a"], count: 1, continuation: "badjson" }));
		});
	});
});
