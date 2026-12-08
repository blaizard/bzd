import LogFactory from "../../core/log.js";
import { makeUid } from "../../utils/uid.js";
import { CollectionPaging } from "../utils.js";

import KeyValueStore from "./key_value_store.js";

const Log = LogFactory("db", "kvs", "memory");

/// Key value store for testing purposes, that persists in memory.
export default class KeyValueStoreMemory extends KeyValueStore {
	constructor(name, options) {
		super();

		this.name = name;
		// Null-prototype objects make sure inherited names such as "__proto__"
		// are treated as regular own keys and cannot mutate a prototype.
		this.buckets = Object.create(null);
		this.options = options;

		// Initialize asynchronously the rest of the data
		Log.info("Using memory key value store DB with name '{}'.", this.name);
	}

	/// Initialization of the class
	async _initialize() {}

	async _setImpl(bucket, key, value) {
		const uid = key === null ? makeUid() : key;
		if (!(bucket in this.buckets)) {
			this.buckets[bucket] = Object.create(null);
		}
		this.buckets[bucket][key] = value;
		return uid;
	}

	async _getImpl(bucket, key, defaultValue) {
		if (bucket in this.buckets) {
			if (key in this.buckets[bucket]) {
				// Create a copy of this key, this is to emulate the same behavior as with a normal database.
				// To ensure that changes made to this copy are not propagated to the real element.
				if (typeof this.buckets[bucket][key] === "object") {
					return Object.assign({}, this.buckets[bucket][key]);
				}
				return this.buckets[bucket][key];
			}
		}
		return defaultValue;
	}

	async _countImpl(bucket) {
		if (!(bucket in this.buckets)) {
			return 0;
		}
		return Object.keys(this.buckets[bucket]).length;
	}

	async _updateImpl(bucket, key, modifier, defaultValue, maxConflicts) {
		const value = await modifier(await this._getImpl(bucket, key, defaultValue));
		await this._setImpl(bucket, key, value);
		return true;
	}

	/// List all key/value pairs from this bucket.
	/// \param bucket The bucket to be used.
	/// \param maxOrPaging Paging information.
	async _listImpl(bucket, maxOrPaging) {
		if (!(bucket in this.buckets)) {
			return await CollectionPaging.makeFromObject({}, maxOrPaging);
		}
		return await CollectionPaging.makeFromObject(this.buckets[bucket], maxOrPaging);
	}

	/// List all key/value pairs from this bucket whose subkey matches the value (or any of the values).
	/// \param bucket The bucket to be used.
	/// \param subKey The subkey for the match.
	/// \param value The value or values (if a list) to match.
	/// \param maxOrPaging Paging information.
	/// \return An object containing the data and the information about paging and how to get the rest of the data.
	async _listMatchImpl(bucket, subKey, value, maxOrPaging) {
		if (!(bucket in this.buckets)) {
			return await CollectionPaging.makeFromObject({}, maxOrPaging);
		}
		const data = this.buckets[bucket];
		const valueList = Array.isArray(value) ? value : [value];
		const filteredData = Object.fromEntries(
			Object.entries(data).filter(([, entry]) => Object.hasOwn(entry, subKey) && valueList.includes(entry[subKey])),
		);
		return await CollectionPaging.makeFromObject(filteredData, maxOrPaging);
	}

	async _deleteImpl(bucket, key) {
		if (bucket in this.buckets) {
			delete this.buckets[bucket][key];
		}
	}
}
