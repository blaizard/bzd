import Crypto from "crypto";

import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import LogFactory from "#bzd/nodejs/core/log.js";
import ValidationSchema from "#bzd/nodejs/core/validation_schema.js";
import User from "#bzd/apps/accounts/backend/users/user.js";
import Roles from "#bzd/apps/accounts/backend/users/roles.js";
import Subscription from "#bzd/apps/accounts/backend/users/subscription.js";
import { CollectionPaging } from "#bzd/nodejs/db/utils.js";

const Exception = ExceptionFactory("users");
const Log = LogFactory("users");

const overridesSchema = new ValidationSchema({
	type: "object",
	additionalProperties: {
		type: "object",
		additionalProperties: false,
		properties: {
			roles: {
				type: "array",
				items: { type: "string", enum: Roles.all() },
			},
			subscriptions: {
				type: "object",
				additionalProperties: {
					type: "object",
					additionalProperties: false,
					properties: {
						end: { type: "number" },
						duration: { type: "number" },
					},
				},
			},
		},
	},
});

export default class Users {
	constructor(keyValueStore, config) {
		this.keyValueStore = keyValueStore;
		this.config = Object.assign(
			{
				bucket: "users",
			},
			config,
		);
	}

	_normalizeEmail(email) {
		Exception.assertPrecondition(
			typeof email == "string",
			"The email address must be a string, instead: '{:?}'",
			email,
		);
		const normalized = email.trim().toLowerCase();
		Exception.assertPrecondition(normalized.length > 0, "The email address cannot be empty.");
		return normalized;
	}

	/// Convert an email address into a uid.
	///
	/// \param email The normalized email to be converted.
	_emailToUid(email) {
		return Crypto.createHash("shake256", { outputLength: 16 }).update(email).digest("hex");
	}

	/// Create a new user.
	///
	/// \param email Email address of the user.
	async create(email) {
		const normalized = this._normalizeEmail(email);
		const uid = this._emailToUid(normalized);
		Exception.assertPrecondition(
			(await this.get(uid, /*allowNull*/ true)) == null,
			"A user with this UID '{}' already exists.",
			uid,
		);

		const user = User.create(uid, normalized);
		await this.keyValueStore.set(this.config.bucket, uid, user.data());
		Log.info("{}: created ({}).", uid, user.getEmail());

		return user;
	}

	/// Apply configuration overrides to the stored users.
	async applyOverrides(overrides = {}) {
		overridesSchema.validate(overrides);
		for (const [email, override] of Object.entries(overrides)) {
			const normalizedEmail = this._normalizeEmail(email);
			let user = await this.getFromEmail(normalizedEmail, /*allowNull*/ true);
			const isNew = user === null;
			if (isNew) {
				user = await this.create(normalizedEmail);
			}
			await this.update(
				user.getUid(),
				(u) => {
					if (isNew) {
						u.addRole("user");
					}
					if ("roles" in override) {
						u.setRoles(override.roles);
					}
					if ("subscriptions" in override) {
						for (const [application, data] of Object.entries(override.subscriptions)) {
							u.addSubscription(application, new Subscription(data));
						}
					}
					return u;
				},
				/*silent*/ true,
			);
		}
	}

	/// Resolve a verified external email to a local user, creating or linking it as needed.
	async resolveIdentity(email) {
		const normalizedEmail = this._normalizeEmail(email);

		let user = await this.getFromEmail(normalizedEmail, /*allowNull*/ true);
		const isNew = user === null;
		if (isNew) {
			user = await this.create(normalizedEmail);
		}
		return await this.update(
			user.getUid(),
			(u) => {
				if (isNew) {
					u.addRole("user");
				}
				u.setLastLogin();
				return u;
			},
			/*silent*/ true,
		);
	}

	/// Update user data.
	/// @param uid User ID.
	/// @param modifier The modifier callback that takes into argument the user to be modified.
	async update(uid, modifier, silent = false) {
		let user = null;

		// Update the value atomically
		const isSuccess = await this.keyValueStore.update(
			this.config.bucket,
			uid,
			async (data) => {
				Exception.assertPrecondition(data !== null, "User '{}' does not exists.", uid);
				user = await modifier(new User(uid, data));
				if (!silent) {
					Log.info("{}: updated {}.", uid, user.getModifiedAsString());
				}
				return user.data();
			},
			null,
		);

		if (!isSuccess) {
			Log.error("{}: updated {}.", uid, user.getModifiedAsString());
			return null;
		}

		return user;
	}

	/// Delete an existing user.
	///
	/// \param uid User ID.
	async delete(uid) {
		await this.keyValueStore.delete(this.config.bucket, uid);
		Log.info("User with uid '{}' has been deleted.", uid);
	}

	/// Get user data from the email address.
	///
	/// \param email The user email.
	/// \param allowNull If no match, it will return null. If unset, it will throw.
	async getFromEmail(email, allowNull = false) {
		const uid = this._emailToUid(this._normalizeEmail(email));
		return await this.get(uid, allowNull);
	}

	/// Get user data.
	///
	/// \param uid The user UID.
	/// \param allowNull If no match, it will return null. If unset, it will throw.
	async get(uid, allowNull = false) {
		const data = await this.keyValueStore.get(this.config.bucket, uid, null);
		if (data === null) {
			Exception.assertPrecondition(allowNull, "User '{}' does not exists.", uid);
			return null;
		}
		return new User(uid, data);
	}

	_preprocessAndMergeAdmin(values, user) {
		Exception.assertPrecondition(
			Object.keys(values).every((key) => ["roles", "subscriptions"].includes(key)),
			"Some values cannot be changed by the admin: {}",
			Object.keys(values),
		);

		// Update roles.
		if ("roles" in values) {
			user.setRoles(values.roles);
		}

		// Update subscriptions.
		if ("subscriptions" in values) {
			user.setSubscriptions(values.subscriptions);
		}

		return user;
	}

	async _preprocessAndMergePublic(values, user) {
		Exception.assertPrecondition(
			Object.keys(values).every((key) => ["tokens"].includes(key)),
			"Some values cannot be changed: {}",
			Object.keys(values),
		);

		// Update tokens if any.
		if ("tokens" in values) {
			user.setTokens(values.tokens);
		}

		return user;
	}

	async dump() {
		return await this.keyValueStore.dump(this.config.bucket);
	}

	installRest(api) {
		Log.info("Installing 'Users' REST");

		const users = this;

		api.handle("get", "/user", async function (inputs, user) {
			const uid = inputs.uid ? inputs.uid : user.getUid();
			const tempUser = await users.get(uid);
			return tempUser.dataPublic();
		});

		api.handle("put", "/user", async (inputs, user) => {
			const uid = inputs.uid ? inputs.uid : user.getUid();
			delete inputs.uid;
			const tempUser = await this.update(uid, async (u) => {
				return await this._preprocessAndMergePublic(inputs, u);
			});
			return tempUser.dataPublic();
		});

		api.handle("delete", "/user", async (inputs, user) => {
			await this.delete(user.getUid());
		});

		api.handle("get", "/subscription", async function (inputs, user) {
			const uid = user.getUid();
			const tempUser = await users.get(uid);
			const maybeSubscription = tempUser.getSubscription(inputs.application, /*allowNull*/ true);
			return {
				active: maybeSubscription && maybeSubscription.isActive(),
			};
		});

		// ---- Admin specific API

		api.handle("get", "/admin/users", async (inputs) => {
			const result = await this.keyValueStore.list(
				this.config.bucket,
				CollectionPaging.pagingFromParam(inputs.max, inputs.page),
			);
			return {
				data: result.data(),
				next: result.getNextPaging(),
			};
		});

		api.handle("post", "/admin/user", async (inputs) => {
			const email = inputs.email;
			const user = await this.create(email);
			await this.update(user.getUid(), async (u) => {
				u.addRole("user");
				return u;
			});
		});

		api.handle("put", "/admin/user", async (inputs) => {
			const uid = inputs.uid;
			delete inputs.uid;
			await this.update(uid, async (u) => {
				return this._preprocessAndMergeAdmin(inputs, u);
			});
		});

		api.handle("delete", "/admin/user", async (inputs) => {
			await this.delete(inputs.uid);
		});
	}
}
