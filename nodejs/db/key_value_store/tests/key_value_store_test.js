import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import KeyValueStoreMemory from "#bzd/nodejs/db/key_value_store/memory.js";

const Exception = ExceptionFactory("test", "key_value_store");

describe("KeyValueStore", () => {
	const inheritedNames = ["__proto__", "constructor", "toString", "valueOf", "hasOwnProperty", "isPrototypeOf"];

	it("does not expose inherited properties as entries", async () => {
		const keyValueStore = await KeyValueStoreMemory.make("test");
		for (const name of inheritedNames) {
			Exception.assertEqual(await keyValueStore.get("bucket", name, "default"), "default");
			Exception.assert(!(await keyValueStore.is("bucket", name)));
		}
	});

	it("supports inherited property names as regular entries", async () => {
		const keyValueStore = await KeyValueStoreMemory.make("test");
		const value = { roles: ["admin"] };
		await keyValueStore.set("bucket", "__proto__", value);
		Exception.assertEqual({}.roles, undefined, "Object.prototype must not be polluted.");
		Exception.assertEqual(await keyValueStore.get("bucket", "__proto__"), value);
		Exception.assertEqual(Object.keys((await keyValueStore.list("bucket")).data()), ["__proto__"]);
		Exception.assertEqual(await keyValueStore.count("bucket"), 1);
		await keyValueStore.delete("bucket", "__proto__");
		Exception.assertEqual(await keyValueStore.count("bucket"), 0);
	});
});
