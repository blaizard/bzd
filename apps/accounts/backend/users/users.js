import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import LogFactory from "#bzd/nodejs/core/log.js";
import ValidationSchema from "#bzd/nodejs/core/validation_schema.js";
import { makeUid } from "#bzd/nodejs/utils/uid.js";
import User from "#bzd/apps/accounts/backend/users/user.js";
import Roles from "#bzd/apps/accounts/backend/users/roles.js";
import Subscription from "#bzd/apps/accounts/backend/users/subscription.js";
import { CollectionPaging } from "#bzd/nodejs/db/utils.js";

const Exception = ExceptionFactory("users");
const Log = LogFactory("users");

const usersSchema = new ValidationSchema({
	type: "object",
	additionalProperties: {
		type: "object",
		additionalProperties: false,
		properties: {
			email: { type: ["string", "null"] },
			identities: {
				type: "array",
				items: {
					type: "object",
					additionalProperties: false,
					properties: {
						provider: { type: "string", minLength: 1 },
						subject: { type: "string", minLength: 1 },
					},
					required: ["provider", "subject"],
				},
			},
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
				identitiesBucket: "users_identities",
				defaultUser: null,
			},
			config,
		);
		if (this.config.defaultUser !== null) {
			usersSchema.validate({ default: this.config.defaultUser });
		}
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

	/// Convert a provider/subject pair into the identity mapping key.
	///
	/// \param provider The identity provider.
	/// \param subject The identity subject identifier.
	_identityKey(provider, subject) {
		return Buffer.from(provider + "\0" + subject).toString("base64url");
	}

	_normalizeIdentity(identity) {
		Exception.assertPrecondition(identity && typeof identity === "object", "The identity must be an object.");
		Exception.assertPrecondition(
			typeof identity.provider === "string" && identity.provider.length > 0,
			"The identity provider must be a non-empty string.",
		);
		const issuer =
			typeof identity.issuer === "string" && identity.issuer.length > 0 ? identity.issuer : identity.provider;
		Exception.assertPrecondition(
			typeof identity.subject === "string" && identity.subject.length > 0,
			"The identity subject must be a non-empty string.",
		);
		let email = null;
		if (typeof identity.email === "string" && identity.email.length > 0) {
			email = this._normalizeEmail(identity.email);
		}
		return {
			provider: identity.provider,
			issuer: issuer,
			subject: identity.subject,
			email: email,
		};
	}

	async _create(uid = null) {
		if (uid === null) {
			uid = makeUid();
			while ((await this.get(uid, /*allowNull*/ true)) !== null) {
				uid = makeUid();
			}
		} else {
			Exception.assertPrecondition(typeof uid === "string" && uid.length > 0, "The user UID cannot be empty.");
			Exception.assertPrecondition(
				(await this.get(uid, /*allowNull*/ true)) === null,
				"A user with this UID '{}' already exists.",
				uid,
			);
		}

		const user = User.create(uid);
		await this.keyValueStore.set(this.config.bucket, uid, user.data());
		Log.info("{}: created.", uid);

		return user;
	}

	/// Create a new default user.
	///
	/// \param uid Optional UID to use, a random one is generated if not provided.
	async create(uid = null) {
		Exception.assertPrecondition(this.config.defaultUser !== null, "Default users are not allowed.");
		const user = await this._create(uid);
		return await this.update(user.getUid(), (u) => this._applyUserConfig(u, this.config.defaultUser), /*silent*/ true);
	}

	/// Link an external identity to a local user.
	///
	/// \param identity The external identity: `{provider, subject}`.
	/// \param uid The local user UID.
	async linkIdentity(identity, uid) {
		const normalized = this._normalizeIdentity(identity);
		Exception.assertPrecondition((await this.get(uid, /*allowNull*/ true)) !== null, "User '{}' does not exists.", uid);
		const key = this._identityKey(normalized.provider, normalized.subject);
		const existingUid = await this.keyValueStore.get(this.config.identitiesBucket, key, null);
		Exception.assertPrecondition(
			existingUid === null || existingUid === uid,
			"The identity '{}:{}' is already linked to user '{}'.",
			normalized.provider,
			normalized.subject,
			existingUid,
		);
		await this.keyValueStore.set(this.config.identitiesBucket, key, uid);
	}

	_applyUserConfig(user, userConfig) {
		if ("email" in userConfig) {
			const email = userConfig.email === null ? null : this._normalizeEmail(userConfig.email);
			user.setEmail(email);
		}
		if ("roles" in userConfig) {
			user.setRoles(userConfig.roles);
		}
		if ("subscriptions" in userConfig) {
			for (const [application, data] of Object.entries(userConfig.subscriptions)) {
				user.addSubscription(application, new Subscription(data));
			}
		}
		return user;
	}

	/// Apply the configured users to the stored users.
	async applyUsers(users = {}) {
		usersSchema.validate(users);
		for (const [uid, userConfig] of Object.entries(users)) {
			Exception.assertPrecondition(uid.length > 0, "The user UID cannot be empty.");
			if ((await this.get(uid, /*allowNull*/ true)) === null) {
				await this._create(uid);
			}
			await this.update(uid, (u) => this._applyUserConfig(u, userConfig), /*silent*/ true);
			for (const identity of userConfig.identities || []) {
				await this.linkIdentity(identity, uid);
			}
		}
	}

	/// Resolve an external identity to a local user, creating or linking it as needed.
	///
	/// \param identity The external identity: `{provider, issuer?, subject, email?}`.
	async resolveIdentity(identity) {
		const normalized = this._normalizeIdentity(identity);
		const identityKey = this._identityKey(normalized.provider, normalized.subject);

		let uid = await this.keyValueStore.get(this.config.identitiesBucket, identityKey, null);
		let user = uid !== null ? await this.get(uid, /*allowNull*/ true) : null;
		let isNew = false;
		if (user === null) {
			if (this.config.defaultUser === null) {
				return null;
			}
			user = await this._create(uid);
			uid = user.getUid();
			await this.keyValueStore.set(this.config.identitiesBucket, identityKey, uid);
			isNew = true;
		}

		return await this.update(
			uid,
			(u) => {
				if (isNew) {
					this._applyUserConfig(u, this.config.defaultUser);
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
	/// This is not used for authentication, only for payment callbacks that
	/// provide an email address.
	///
	/// \param email The user email.
	/// \param allowNull If no match, it will return null. If unset, it will throw.
	async getFromEmail(email, allowNull = false) {
		const normalized = this._normalizeEmail(email);
		const result = await this.keyValueStore.listMatch(this.config.bucket, "email", normalized, 2);
		const entries = Object.entries(result.data());
		if (entries.length === 0) {
			Exception.assertPrecondition(allowNull, "User with email '{}' does not exists.", normalized);
			return null;
		}
		Exception.assertPrecondition(entries.length === 1, "Multiple users found with email '{}'.", normalized);
		const [uid, data] = entries[0];
		return new User(uid, data);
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
