import Crypto from "crypto";
import Jwt from "jsonwebtoken";

import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import MockServerContext from "#bzd/nodejs/core/http/mock/server_context.js";
import OidcAuthentication from "#bzd/nodejs/core/authentication/idp/oidc/authentication.js";

const Exception = ExceptionFactory("test", "oidc");

describe("OidcAuthentication", () => {
	const issuer = "https://idp.example/";
	const configuration = {
		issuer: "https://idp.example",
		authorization_endpoint: "https://idp.example/authorize",
		token_endpoint: "https://idp.example/token",
		jwks_uri: "https://idp.example/jwks",
		userinfo_endpoint: "https://idp.example/userinfo",
	};
	let privateKey;
	let publicJwk;
	let idTokenPayload;
	let tokenRequest;
	let userinfoRequest;
	let userinfoResponse;

	const makeClient = (overrides = {}) =>
		new OidcAuthentication(
			Object.assign(
				{
					issuer: issuer,
					clientId: "accounts",
					clientSecret: "client-secret",
					baseUrl: "https://accounts.example",
					onAuthenticated: async () => "",
					request: async (url, options = {}) => {
						if (url === "https://idp.example/.well-known/openid-configuration") {
							return configuration;
						}
						if (url === configuration.jwks_uri) {
							return { keys: [publicJwk] };
						}
						if (url === configuration.token_endpoint) {
							tokenRequest = options;
							return {
								access_token: "access-token-123",
								id_token: Jwt.sign(idTokenPayload, privateKey, {
									algorithm: "RS256",
									keyid: "key-1",
								}),
							};
						}
						if (url === configuration.userinfo_endpoint) {
							userinfoRequest = options;
							return userinfoResponse;
						}
						throw new Error("Unexpected request: " + url);
					},
				},
				overrides,
			),
		);

	before(() => {
		const keyPair = Crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
		privateKey = keyPair.privateKey;
		publicJwk = keyPair.publicKey.export({ format: "jwk" });
		publicJwk.kid = "key-1";
		publicJwk.use = "sig";
		publicJwk.alg = "RS256";
	});

	beforeEach(() => {
		tokenRequest = null;
		userinfoRequest = null;
		userinfoResponse = {
			sub: "user-123",
			email: "user@example.com",
			email_verified: true,
		};
		idTokenPayload = {
			iss: configuration.issuer,
			sub: "user-123",
			aud: "accounts",
			email: "user@example.com",
			email_verified: true,
			nonce: "nonce-123",
			exp: Math.floor(Date.now() / 1000) + 300,
		};
	});

	describe("discovery", () => {
		it("caches the discovery document", async () => {
			let count = 0;
			const client = makeClient({
				request: async (url) => {
					count++;
					if (url === "https://idp.example/.well-known/openid-configuration") {
						return configuration;
					}
					throw new Error("Unexpected request: " + url);
				},
			});
			await client.getConfiguration();
			await client.getConfiguration();
			Exception.assertEqual(count, 1);
		});

		it("rejects a mismatched issuer", async () => {
			const client = makeClient({
				request: async () => Object.assign({}, configuration, { issuer: "https://other.example" }),
			});
			await Exception.assertThrowsWithMatch(async () => {
				await client.getConfiguration();
			}, "issuer mismatch");
		});

		it("requires configuration", async () => {
			await Exception.assertThrowsWithMatch(() => {
				makeClient({ issuer: "" });
			}, "issuer");
		});
	});

	describe("authorization URL", () => {
		it("contains standard parameters and a PKCE challenge", async () => {
			const client = makeClient();
			const url = new URL(
				await client.makeAuthorizationUrl({
					state: "state-1",
					nonce: "nonce-1",
					codeVerifier: "verifier-1",
				}),
			);
			Exception.assertEqual(url.origin + url.pathname, configuration.authorization_endpoint);
			Exception.assertEqual(url.searchParams.get("response_type"), "code");
			Exception.assertEqual(url.searchParams.get("client_id"), "accounts");
			Exception.assertEqual(url.searchParams.get("redirect_uri"), "https://accounts.example/api/v1/auth/oidc/callback");
			Exception.assertEqual(url.searchParams.get("scope"), "openid email profile");
			Exception.assertEqual(url.searchParams.get("state"), "state-1");
			Exception.assertEqual(url.searchParams.get("nonce"), "nonce-1");
			Exception.assertEqual(url.searchParams.get("code_challenge_method"), "S256");
			Exception.assertEqual(url.searchParams.get("code_challenge"), OidcAuthentication.makePkceChallenge("verifier-1"));
		});
	});

	describe("code exchange", () => {
		it("returns the verified identity", async () => {
			const client = makeClient();
			const identity = await client.exchangeCode({
				code: "code-123",
				codeVerifier: "verifier-123",
				nonce: "nonce-123",
			});
			Exception.assertEqual(identity, {
				provider: "oidc",
				issuer: configuration.issuer,
				subject: "user-123",
				email: "user@example.com",
			});
			Exception.assertEqual(userinfoRequest, null);
			const form = new URLSearchParams(tokenRequest.data);
			Exception.assertEqual(form.get("grant_type"), "authorization_code");
			Exception.assertEqual(form.get("code"), "code-123");
			Exception.assertEqual(form.get("code_verifier"), "verifier-123");
			Exception.assertEqual(form.get("redirect_uri"), "https://accounts.example/api/v1/auth/oidc/callback");
			Exception.assertEqual(tokenRequest.method, "post");
			Exception.assertEqual(
				tokenRequest.headers.Authorization,
				"Basic " + Buffer.from("accounts:client-secret").toString("base64"),
			);
		});

		it("resolves claims from UserInfo when missing from the ID token", async () => {
			delete idTokenPayload.email;
			delete idTokenPayload.email_verified;
			const client = makeClient();
			const identity = await client.exchangeCode({
				code: "code-123",
				codeVerifier: "verifier-123",
				nonce: "nonce-123",
			});
			Exception.assertEqual(identity.email, "user@example.com");
			Exception.assertEqual(userinfoRequest.headers.Authorization, "Bearer access-token-123");
		});

		it("succeeds without an email", async () => {
			delete idTokenPayload.email;
			delete idTokenPayload.email_verified;
			userinfoResponse = { sub: "user-123" };
			const client = makeClient();
			const identity = await client.exchangeCode({
				code: "code-123",
				codeVerifier: "verifier-123",
				nonce: "nonce-123",
			});
			Exception.assertEqual(identity.subject, "user-123");
			Exception.assertEqual(identity.email, null);
		});

		it("rejects a UserInfo subject mismatch", async () => {
			delete idTokenPayload.email;
			userinfoResponse.sub = "another-user";
			const client = makeClient();
			await Exception.assertThrowsWithMatch(async () => {
				await client.exchangeCode({
					code: "code-123",
					codeVerifier: "verifier-123",
					nonce: "nonce-123",
				});
			}, "userinfo subject mismatch");
		});

		it("ignores an unverified email from UserInfo", async () => {
			delete idTokenPayload.email;
			userinfoResponse.email_verified = false;
			const client = makeClient();
			const identity = await client.exchangeCode({
				code: "code-123",
				codeVerifier: "verifier-123",
				nonce: "nonce-123",
			});
			Exception.assertEqual(identity.email, null);
		});

		it("succeeds without an access_token when UserInfo is unavailable", async () => {
			delete idTokenPayload.email;
			const client = makeClient({
				request: async (url) => {
					if (url === "https://idp.example/.well-known/openid-configuration") {
						return configuration;
					}
					if (url === configuration.jwks_uri) {
						return { keys: [publicJwk] };
					}
					if (url === configuration.token_endpoint) {
						return {
							id_token: Jwt.sign(idTokenPayload, privateKey, { algorithm: "RS256", keyid: "key-1" }),
						};
					}
					throw new Error("Unexpected request: " + url);
				},
			});
			const identity = await client.exchangeCode({
				code: "code-123",
				codeVerifier: "verifier-123",
				nonce: "nonce-123",
			});
			Exception.assertEqual(identity.email, null);
		});

		it("rejects a wrong nonce", async () => {
			const client = makeClient();
			await Exception.assertThrowsWithMatch(async () => {
				await client.exchangeCode({
					code: "code-123",
					codeVerifier: "verifier-123",
					nonce: "wrong-nonce",
				});
			}, "Invalid OIDC nonce");
		});

		it("ignores an unverified email", async () => {
			idTokenPayload.email_verified = false;
			const client = makeClient();
			const identity = await client.exchangeCode({
				code: "code-123",
				codeVerifier: "verifier-123",
				nonce: "nonce-123",
			});
			Exception.assertEqual(identity.email, null);
		});

		it("rejects a token with the wrong audience", async () => {
			idTokenPayload.aud = "another-client";
			const client = makeClient();
			await Exception.assertThrowsWithMatch(async () => {
				await client.exchangeCode({
					code: "code-123",
					codeVerifier: "verifier-123",
					nonce: "nonce-123",
				});
			}, "Invalid ID token");
		});

		it("rejects an expired token", async () => {
			idTokenPayload.exp = Math.floor(Date.now() / 1000) - 10;
			const client = makeClient();
			await Exception.assertThrowsWithMatch(async () => {
				await client.exchangeCode({
					code: "code-123",
					codeVerifier: "verifier-123",
					nonce: "nonce-123",
				});
			}, "Invalid ID token");
		});

		it("rejects a missing id_token", async () => {
			const client = makeClient({
				request: async (url) => {
					if (url === "https://idp.example/.well-known/openid-configuration") {
						return configuration;
					}
					if (url === configuration.token_endpoint) {
						return {};
					}
					throw new Error("Unexpected request: " + url);
				},
			});
			await Exception.assertThrowsWithMatch(async () => {
				await client.exchangeCode({
					code: "code-123",
					codeVerifier: "verifier-123",
					nonce: "nonce-123",
				});
			}, "missing an id_token");
		});
	});

	describe("web routes", () => {
		const makeRoutes = (overrides = {}) => {
			const routes = {};
			const authentication = makeClient(
				Object.assign(
					{
						onAuthenticated: async (context, identity, query) => {
							routes.authenticated = { identity, query };
							return "https://accounts.example/done";
						},
					},
					overrides,
				),
			);
			authentication.installRest({
				handle: (method, path, handler) => {
					routes[method + " " + path] = handler;
				},
			});
			return routes;
		};

		const makeFlowCookie = (payload, secret = "client-secret", options = {}) =>
			Jwt.sign(payload, secret, Object.assign({ algorithm: "HS256", expiresIn: 60 }, options));

		it("starts the flow and stores the login query in a signed cookie", async () => {
			const routes = makeRoutes();
			const context = MockServerContext.make({ query: { application: "app-1", redirect: "https://app.example" } });
			await routes["get /auth/oidc/login"].call(context);
			Exception.assert(
				context.response.redirect.startsWith(configuration.authorization_endpoint),
				"The redirect must point to the authorization endpoint.",
			);
			const cookie = context.getCookie("oidc_flow");
			Exception.assert(cookie, "The flow cookie must be set.");
			const payload = Jwt.decode(cookie);
			Exception.assertEqual(payload.query, { application: "app-1", redirect: "https://app.example" });
			Exception.assert(payload.state && payload.nonce && payload.codeVerifier, "The flow data must be set.");
		});

		it("completes the flow and passes the query to onAuthenticated", async () => {
			const routes = makeRoutes();
			const loginContext = MockServerContext.make({ query: { application: "app-1" } });
			await routes["get /auth/oidc/login"].call(loginContext);
			const cookie = loginContext.getCookie("oidc_flow");
			const payload = Jwt.decode(cookie);
			idTokenPayload.nonce = payload.nonce;
			const callbackContext = MockServerContext.make({
				query: { state: payload.state, code: "code-123" },
				cookies: { oidc_flow: cookie },
			});
			await routes["get /auth/oidc/callback"].call(callbackContext);
			Exception.assertEqual(callbackContext.response.redirect, "https://accounts.example/done");
			Exception.assertEqual(routes.authenticated.identity, {
				provider: "oidc",
				issuer: configuration.issuer,
				subject: "user-123",
				email: "user@example.com",
			});
			Exception.assertEqual(routes.authenticated.query.application, "app-1");
			Exception.assertEqual(callbackContext.getCookie("oidc_flow", null), null);
		});

		it("rejects a callback without a flow cookie", async () => {
			const routes = makeRoutes();
			const context = MockServerContext.make({
				query: { state: "state", code: "code-123" },
			});
			await routes["get /auth/oidc/callback"].call(context);
			Exception.assertEqual(context.response.status, 401);
		});

		it("rejects an error callback without a flow cookie", async () => {
			const routes = makeRoutes();
			const context = MockServerContext.make({
				query: { error: "access_denied", state: "state" },
			});
			await routes["get /auth/oidc/callback"].call(context);
			Exception.assertEqual(context.response.status, 401);
		});

		it("rejects a tampered flow cookie", async () => {
			const routes = makeRoutes();
			const context = MockServerContext.make({
				query: { state: "state", code: "code-123" },
				cookies: { oidc_flow: "invalid.cookie" },
			});
			await routes["get /auth/oidc/callback"].call(context);
			Exception.assertEqual(context.response.status, 401);
		});

		it("rejects an expired flow cookie", async () => {
			const routes = makeRoutes();
			const cookie = makeFlowCookie({ state: "state", nonce: "nonce", codeVerifier: "verifier" }, "client-secret", {
				expiresIn: -10,
			});
			const context = MockServerContext.make({
				query: { state: "state", code: "code-123" },
				cookies: { oidc_flow: cookie },
			});
			await routes["get /auth/oidc/callback"].call(context);
			Exception.assertEqual(context.response.status, 401);
		});

		it("rejects a flow cookie signed with another secret", async () => {
			const routes = makeRoutes();
			const cookie = makeFlowCookie({ state: "state", nonce: "nonce", codeVerifier: "verifier" }, "another-secret");
			const context = MockServerContext.make({
				query: { state: "state", code: "code-123" },
				cookies: { oidc_flow: cookie },
			});
			await routes["get /auth/oidc/callback"].call(context);
			Exception.assertEqual(context.response.status, 401);
		});
	});
});
