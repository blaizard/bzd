import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import KeyValueStoreMemory from "#bzd/nodejs/db/key_value_store/memory.js";
import User from "#bzd/apps/accounts/backend/users/user.js";
import Users from "#bzd/apps/accounts/backend/users/users.js";
import TokenInfo from "#bzd/apps/accounts/backend/users/token.js";

const Exception = ExceptionFactory("test", "user");

describe("Users", () => {
	let testId = 0;

	const makeUsers = async () => {
		testId++;
		return new Users(await KeyValueStoreMemory.make("users-test-" + testId));
	};

	describe("email handling", () => {
		it("normalizes emails and resolves the same user case-insensitively", async () => {
			const users = await makeUsers();
			const user = await users.create("  User@Example.COM ");
			Exception.assertEqual(user.getEmail(), "user@example.com");
			const fromEmail = await users.getFromEmail("USER@example.com");
			Exception.assertEqual(fromEmail.getUid(), user.getUid());
		});

		it("rejects duplicate emails regardless of case", async () => {
			const users = await makeUsers();
			await users.create("duplicate@example.com");
			await Exception.assertThrowsWithMatch(async () => {
				await users.create("DUPLICATE@example.com");
			}, "already exists");
		});
	});

	describe("resolveIdentity", () => {
		it("creates a default user for a new email", async () => {
			const users = await makeUsers();
			const user = await users.resolveIdentity("New@Example.com");
			Exception.assertEqual(user.getEmail(), "new@example.com");
			Exception.assertEqual(user.getRoles(), ["user"]);
			Exception.assert(!user.hasRole("admin"), "A default user must not be an admin.");
			Exception.assert(user.getLastLoginTimestamp() > 0, "The last login must be recorded.");
		});

		it("links an existing account by email and preserves roles", async () => {
			const users = await makeUsers();
			const existing = await users.create("paying@example.com");
			await users.update(existing.getUid(), (user) => {
				user.addRole("user");
				user.addRole("admin");
				return user;
			});
			const resolved = await users.resolveIdentity("PAYING@example.com");
			Exception.assertEqual(resolved.getUid(), existing.getUid());
			Exception.assert(resolved.hasRole("admin"), "Existing roles must be preserved.");
		});

		it("keeps the same user on subsequent logins", async () => {
			const users = await makeUsers();
			const first = await users.resolveIdentity("member@example.com");
			const second = await users.resolveIdentity("member@example.com");
			Exception.assertEqual(second.getUid(), first.getUid());
		});

		it("applies overrides at startup", async () => {
			const users = await makeUsers();
			await users.applyOverrides({
				"Admin@Example.com": {
					roles: ["user", "admin"],
					subscriptions: {
						"screen-recorder": { end: Date.now() + 3600 * 1000 },
					},
				},
			});
			const admin = await users.getFromEmail("admin@example.com");
			Exception.assertEqual(admin.getRoles(), ["user", "admin"]);
			Exception.assert(admin.getSubscription("screen-recorder").isActive(), "The subscription must be active.");
		});

		it("fails on invalid overrides", async () => {
			const users = await makeUsers();
			await Exception.assertThrowsWithMatch(async () => {
				await users.applyOverrides({ "admin@example.com": { roles: ["unknown"] } });
			}, "expected one of");
			await Exception.assertThrowsWithMatch(async () => {
				await users.applyOverrides({ "admin@example.com": { unknown: [] } });
			}, "Some key(s) are not allowed");
			await Exception.assertThrowsWithMatch(async () => {
				await users.applyOverrides({ "admin@example.com": { roles: "admin" } });
			}, "expected type array");
			await Exception.assertThrowsWithMatch(async () => {
				await users.applyOverrides({ "admin@example.com": { subscriptions: { app: { unknown: 1 } } } });
			}, "Some key(s) are not allowed");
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
	});
});
