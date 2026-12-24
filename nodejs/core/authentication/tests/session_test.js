import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import AuthenticationServer from "#bzd/nodejs/core/authentication/server.js";
import SessionAuthenticationServer from "#bzd/nodejs/core/authentication/session/server.js";
import Session from "#bzd/nodejs/core/authentication/session.js";
import KeyValueStoreMemory from "#bzd/nodejs/db/key_value_store/memory.js";
import MockServerContext from "#bzd/nodejs/core/http/mock/server_context.js";

const Exception = ExceptionFactory("test", "session");

describe("SessionAuthenticationServer", () => {
	describe("_getAccessToken", () => {
		it("reads the token from the authorization header", () => {
			const context = MockServerContext.make({
				headers: { authorization: "Bearer header-token" },
			});
			Exception.assertEqual(AuthenticationServer._getAccessToken(context), "header-token");
		});

		it("reads the token from the access_token cookie", () => {
			const context = MockServerContext.make({
				cookies: { access_token: "cookie-token" },
			});
			Exception.assertEqual(AuthenticationServer._getAccessToken(context), "cookie-token");
		});

		it("ignores a token passed in the query string", () => {
			const context = MockServerContext.make({
				query: { t: "query-token" },
			});
			Exception.assertEqual(AuthenticationServer._getAccessToken(context), null);
		});
	});

	describe("_makeTokenHash", () => {
		it("returns a 64 characters hex string", () => {
			const server = new SessionAuthenticationServer({});
			const hash = server._makeTokenHash();
			Exception.assert(/^[0-9a-f]{64}$/.test(hash), "The token hash must be a 64 characters hex string, got: {}", hash);
		});

		it("returns distinct values across successive calls", () => {
			const server = new SessionAuthenticationServer({});
			const hashes = new Set();
			for (let i = 0; i < 100; i++) {
				hashes.add(server._makeTokenHash());
			}
			Exception.assertEqual(hashes.size, 100);
		});
	});

	describe("loginWithVerifiedIdentity", () => {
		it("issues a session with the verified scopes", async () => {
			const saved = [];
			const server = new SessionAuthenticationServer({
				kvs: new KeyValueStoreMemory("session-authentication-verified-test"),
				kvsBucket: "sessions",
				saveRefreshToken: async (session, hash, timeoutS, identifier, rolling) => {
					saved.push({
						uid: session.getUid(),
						scopes: session.getScopes().toList(),
						hash: hash,
						timeoutS: timeoutS,
						identifier: identifier,
						rolling: rolling,
					});
				},
				removeRefreshToken: async () => {},
			});
			const context = MockServerContext.make();
			const result = await server.loginWithVerifiedIdentity(
				context,
				"uid-verified",
				["/self/basic/r"],
				"oidc",
				/*persistent*/ false,
			);
			Exception.assertEqual(result.uid, "uid-verified");
			Exception.assertEqual(result.scopes, ["/self/basic/r"]);
			Exception.assert(result.token, "An access token must be returned.");
			Exception.assertEqual(saved.length, 1);
			Exception.assertEqual(saved[0].identifier, "oidc");
			Exception.assertEqual(saved[0].scopes, ["/self/basic/r"]);
			Exception.assert(context.getCookie("refresh_token") !== null, "The refresh token cookie must be set.");
			Exception.assertEqual(context.getCookie("access_token"), result.token, "The access token cookie must be set.");
		});
	});

	describe("makeSSOToken", () => {
		it("uses the short-term timeout by default and the long-term timeout when persistent", async () => {
			const saved = [];
			const server = new SessionAuthenticationServer({
				saveRefreshToken: async (session, hash, timeoutS, identifier, rolling) => {
					saved.push({
						identifier: identifier,
						rolling: rolling,
						timeoutS: timeoutS,
					});
				},
				removeRefreshToken: async () => {},
			});
			const session = new Session("uid-sso", ["/self/basic/r"]);
			const token = await server.makeSSOToken("artifacts", session, ["/self/basic/r"]);
			await server.makeSSOToken("artifacts", session, ["/self/basic/r"], /*persistent*/ true);
			Exception.assert(token.startsWith("uid-sso_"), "The token must contain the uid, got: {}", token);
			Exception.assertEqual(saved.length, 2);
			Exception.assertEqual(saved[0].identifier, "artifacts");
			Exception.assertEqual(saved[0].rolling, true);
			Exception.assertEqual(saved[0].timeoutS, server.options.tokenRefreshShortTermExpiresIn);
			Exception.assert(
				saved[0].timeoutS > server.options.tokenAccessExpiresIn,
				"The SSO token timeout must exceed the access token timeout.",
			);
			Exception.assertEqual(saved[1].timeoutS, server.options.tokenRefreshLongTermExpiresIn);
		});
	});

	describe("refresh", () => {
		it("sets the access_token cookie when the refresh token comes from the request", async () => {
			const server = new SessionAuthenticationServer({
				kvs: new KeyValueStoreMemory("session-authentication-refresh-test"),
				kvsBucket: "sessions",
				saveRefreshToken: async () => {},
				removeRefreshToken: async () => {},
				refreshToken: async (uid) => ({ uid: uid, scopes: ["/self/basic/r"] }),
			});
			const loginContext = MockServerContext.make();
			await server.loginWithVerifiedIdentity(loginContext, "uid-refresh", ["/self/basic/r"], "oidc", true);

			const context = MockServerContext.make();
			const result = await server.refresh(context, loginContext.getCookie("refresh_token"));

			Exception.assertEqual(context.getCookie("access_token"), result.token, "The access token cookie must be set.");
			Exception.assertEqual(context.getCookie("refresh_token"), null, "The refresh token cookie must not be set.");
		});
	});

	describe("_verifyImpl", () => {
		it("rejects a token passed in the query string", async () => {
			const server = new SessionAuthenticationServer({
				kvs: new KeyValueStoreMemory("session-authentication-query-test"),
				kvsBucket: "sessions",
			});
			const maybeAccessToken = await server._makeAccessToken(new Session("uid-query", ["/self/basic/r"]));
			const context = MockServerContext.make({
				query: { t: maybeAccessToken.token },
			});
			Exception.assertEqual(await server.verify(context), false);
		});
	});

	describe("_verifyAccessToken", () => {
		const inheritedProperties = ["toString", "constructor", "valueOf", "hasOwnProperty", "isPrototypeOf"];

		it("rejects forged access tokens using inherited prototype property names", async () => {
			const server = new SessionAuthenticationServer({
				kvs: new KeyValueStoreMemory("session-authentication-test"),
				kvsBucket: "sessions",
			});
			const uid = "testuid";

			// Create a legitimate session so a real session entry exists in the KVS.
			const session = new Session(uid, ["read"]);
			const maybeAccessToken = await server._makeAccessToken(session);
			Exception.assert(maybeAccessToken !== false, "A legitimate access token must be created.");

			// A genuine token still verifies successfully.
			Exception.assert(
				(await server._verifyAccessToken(maybeAccessToken.token)) !== false,
				"A genuine token must verify.",
			);

			// Forged tokens using inherited property names must be rejected.
			for (const name of inheritedProperties) {
				const forgedToken = server._makeToken(uid, name);
				Exception.assert(
					(await server._verifyAccessToken(forgedToken)) === false,
					"Forged access token '{}' must be rejected.",
					forgedToken,
				);
			}
		});
	});
});
