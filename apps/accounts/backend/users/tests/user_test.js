import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import KeyValueStoreMemory from "#bzd/nodejs/db/key_value_store/memory.js";
import User from "#bzd/apps/accounts/backend/users/user.js";
import Users from "#bzd/apps/accounts/backend/users/users.js";
import TokenInfo from "#bzd/apps/accounts/backend/users/token.js";

const Exception = ExceptionFactory("test", "user");

describe("Users", () => {
	let testId = 0;

	const makeUsers = async (defaultUser = { roles: ["user"] }) => {
		testId++;
		return new Users(await KeyValueStoreMemory.make("users-test-" + testId), { defaultUser });
	};

	const withEmail = async (users, email) => {
		const user = await users.create();
		return await users.update(user.getUid(), (user) => {
			user.setEmail(email);
			return user;
		});
	};

	describe("email handling", () => {
		it("normalizes emails and can look up a user by email", async () => {
			const users = await makeUsers();
			const user = await withEmail(users, "  User@Example.COM ");
			Exception.assertEqual(user.getEmail(), "user@example.com");
			const fromEmail = await users.getFromEmail("USER@example.com");
			Exception.assertEqual(fromEmail.getUid(), user.getUid());
		});

		it("generates a random uid for each user", async () => {
			const users = await makeUsers();
			const first = await users.create();
			const second = await users.create();
			Exception.assert(first.getUid() !== second.getUid(), "Users must have distinct UIDs.");
		});

		it("rejects empty emails", async () => {
			const users = await makeUsers();
			const user = await users.create();
			await Exception.assertThrowsWithMatch(async () => {
				await users.update(user.getUid(), (u) => {
					u.setEmail("   ");
					return u;
				});
			}, "cannot be empty");
		});
	});

	describe("resolveIdentity", () => {
		const identity = (subject, email = null) => ({
			provider: "google",
			issuer: "https://accounts.google.com",
			subject: subject,
			email: email,
		});

		it("creates a default user for a new identity", async () => {
			const users = await makeUsers();
			const user = await users.resolveIdentity(identity("google-subject-1", "New@Example.com"));
			Exception.assertEqual(user.getEmail(), null);
			Exception.assertEqual(user.getRoles(), ["user"]);
			Exception.assert(!user.hasRole("admin"), "A default user must not be an admin.");
			Exception.assert(user.getLastLoginTimestamp() > 0, "The last login must be recorded.");
		});

		it("creates a user without an email", async () => {
			const users = await makeUsers();
			const user = await users.resolveIdentity(identity("google-subject-no-email"));
			Exception.assertEqual(user.getEmail(), null);
			Exception.assertEqual(user.getRoles(), ["user"]);
		});

		it("does not link accounts by email", async () => {
			const users = await makeUsers();
			const existing = await withEmail(users, "paying@example.com");
			await users.update(existing.getUid(), (user) => {
				user.addRole("user");
				user.addRole("admin");
				return user;
			});
			const resolved = await users.resolveIdentity(identity("google-paying", "PAYING@example.com"));
			Exception.assert(resolved.getUid() !== existing.getUid(), "Email must not be used to link identities.");
			Exception.assertEqual(resolved.getRoles(), ["user"]);
		});

		it("keeps the same user on subsequent logins even if the email changes", async () => {
			const users = await makeUsers();
			const first = await users.resolveIdentity(identity("member-subject", "member@example.com"));
			const second = await users.resolveIdentity(identity("member-subject", "changed@example.com"));
			Exception.assertEqual(second.getUid(), first.getUid());
		});

		it("treats subjects as case-sensitive", async () => {
			const users = await makeUsers();
			const first = await users.resolveIdentity(identity("Subject"));
			const second = await users.resolveIdentity(identity("subject"));
			Exception.assert(first.getUid() !== second.getUid(), "Different subjects must resolve to different users.");
		});

		it("applies defaultUser configuration on creation", async () => {
			const users = await makeUsers({
				roles: ["user", "admin"],
				subscriptions: {
					"screen-recorder": { end: Date.now() + 3600 * 1000 },
				},
			});
			const resolved = await users.resolveIdentity(identity("default-subject", "Default@Example.com"));
			Exception.assertEqual(resolved.getRoles(), ["user", "admin"]);
			Exception.assertEqual(resolved.getEmail(), null);
			Exception.assert(resolved.getSubscription("screen-recorder").isActive(), "The subscription must be active.");

			const created = await users.create();
			Exception.assertEqual(created.getRoles(), ["user", "admin"]);
		});

		it("uses only the specific config for configured users created by applyUsers", async () => {
			const users = await makeUsers({
				roles: ["user", "admin"],
				subscriptions: {
					"screen-recorder": { end: Date.now() + 3600 * 1000 },
				},
			});
			await users.applyUsers({
				"specific-uid": { email: "Specific@Example.com" },
			});
			const specific = await users.get("specific-uid");
			Exception.assertEqual(specific.getEmail(), "specific@example.com");
			Exception.assertEqual(specific.getRoles(), []);
			Exception.assert(
				!specific.getSubscriptions()["screen-recorder"],
				"defaultUser subscriptions must not apply to configured users.",
			);
		});

		it("rejects default users when defaultUser is null", async () => {
			const users = await makeUsers(null);
			await Exception.assertThrowsWithMatch(async () => {
				await users.create();
			}, "not allowed");
			Exception.assertEqual(await users.resolveIdentity(identity("unknown-subject")), null);
		});

		it("applies users keyed by uid and links identities", async () => {
			const users = await makeUsers(null);
			await users.applyUsers({
				"admin-uid": {
					email: "Admin@Example.com",
					identities: [{ provider: "google", subject: "google-admin" }],
					roles: ["user", "admin"],
					subscriptions: {
						"screen-recorder": { end: Date.now() + 3600 * 1000 },
					},
				},
			});
			const admin = await users.get("admin-uid");
			Exception.assertEqual(admin.getUid(), "admin-uid");
			Exception.assertEqual(admin.getEmail(), "admin@example.com");
			Exception.assertEqual(admin.getRoles(), ["user", "admin"]);
			Exception.assert(admin.getSubscription("screen-recorder").isActive(), "The subscription must be active.");

			const resolved = await users.resolveIdentity({
				provider: "google",
				issuer: "https://accounts.google.com",
				subject: "google-admin",
			});
			Exception.assertEqual(resolved.getUid(), "admin-uid");
			Exception.assert(resolved.hasRole("admin"), "Existing roles must be preserved.");
		});

		it("fails on invalid users", async () => {
			const users = await makeUsers();
			await Exception.assertThrowsWithMatch(async () => {
				await users.applyUsers({ "admin-uid": { roles: ["unknown"] } });
			}, "expected one of");
			await Exception.assertThrowsWithMatch(async () => {
				await users.applyUsers({ "admin-uid": { unknown: [] } });
			}, "Some key(s) are not allowed");
			await Exception.assertThrowsWithMatch(async () => {
				await users.applyUsers({ "admin-uid": { roles: "admin" } });
			}, "expected type array");
			await Exception.assertThrowsWithMatch(async () => {
				await users.applyUsers({ "admin-uid": { subscriptions: { app: { unknown: 1 } } } });
			}, "Some key(s) are not allowed");
			await Exception.assertThrowsWithMatch(async () => {
				await users.applyUsers({ "admin-uid": { identities: [{ provider: "google" }] } });
			}, "subject");
		});

		it("rejects an identity already linked to another uid", async () => {
			const users = await makeUsers();
			await users.applyUsers({
				"first-uid": {
					identities: [{ provider: "google", subject: "shared-subject" }],
				},
			});
			await Exception.assertThrowsWithMatch(async () => {
				await users.applyUsers({
					"second-uid": {
						identities: [{ provider: "google", subject: "shared-subject" }],
					},
				});
			}, "already linked");
		});
	});

	describe("tokens", () => {
		const inheritedProperties = ["__proto__", "constructor", "toString", "valueOf", "hasOwnProperty", "isPrototypeOf"];

		it("rejects forged tokens using inherited prototype property names", () => {
			const user = User.create("uid", "user@dummy.com");
			user.addRole("user");
			user.addToken("a-genuine-hash", TokenInfo.make("identifier", ["/self/basic/r"], 30, /*rolling*/ false));

			// A genuine hash still resolves.
			Exception.assert(user.getToken("a-genuine-hash", null) !== null, "A genuine token hash must resolve.");

			// Forged tokens using inherited property names must return the default value.
			for (const name of inheritedProperties) {
				Exception.assert(user.getToken(name, null) === null, "Forged token '{}' must be rejected.", name);
			}
		});

		it("allows token scopes covered by the user roles", async () => {
			const admin = User.create("admin");
			admin.addRole("admin");
			admin.addToken("app", TokenInfo.make("artifacts", ["/volume/env"], 30, /*rolling*/ false));
			Exception.assertEqual(admin.getToken("app", null).getScopes().toList(), ["/volume/env"]);
			const user = User.create("uid");
			user.addRole("user");
			await Exception.assertThrowsWithMatch(async () => {
				user.addToken("app", TokenInfo.make("artifacts", ["/volume/env"], 30, /*rolling*/ false));
			}, "not valid");
		});
	});
});
