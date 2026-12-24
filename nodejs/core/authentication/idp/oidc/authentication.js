import Crypto from "crypto";
import Jwt from "jsonwebtoken";

import { HttpClient } from "#bzd/nodejs/core/http/client.js";
import ExceptionFactory, { ExceptionPrecondition } from "#bzd/nodejs/core/exception.js";
import LogFactory from "#bzd/nodejs/core/log.js";
import ValidationSchema from "#bzd/nodejs/core/validation_schema.js";

const Exception = ExceptionFactory("authentication", "oidc");
const Log = LogFactory("authentication", "oidc");

const optionsSchema = new ValidationSchema({
	type: "object",
	properties: {
		issuer: { type: "string", minLength: 1 },
		clientId: { type: "string", minLength: 1 },
		clientSecret: { type: "string", minLength: 1 },
		baseUrl: { type: "string", minLength: 1 },
		onAuthenticated: {},
		request: {},
	},
	required: ["issuer", "clientId", "clientSecret", "baseUrl", "onAuthenticated", "request"],
	additionalProperties: false,
});

const apiPrefix = "/api/v1";
const scope = "openid email profile";
const flowDurationMs = 10 * 60 * 1000;
const allowedAlgorithms = new Set(["RS256", "RS384", "RS512", "PS256", "PS384", "PS512", "ES256", "ES384", "ES512"]);

/// OIDC relying party handling the authorization code flow with PKCE and registering its web routes.
///
/// Assumptions:
/// - Discovery is available and the token endpoint uses `client_secret_basic`.
/// - ID tokens are signed (RS/PS/ES) and include a `kid` matching a JWKS key.
/// - Claims include `sub`, which identifies the user within the issuer.
/// - `email`/`email_verified` are optional profile attributes, resolved from the ID token when present,
///   otherwise from UserInfo.
/// - One issuer/client per instance; only login is handled (no refresh or logout).
///
/// `onAuthenticated(context, identity, query)` receives:
/// - `identity`: `{ provider, issuer, subject, email }`, where `email` may be `null`
/// - `query`: query parameters preserved from the initial login request.
export default class OidcAuthentication {
	static type = "oidc";

	constructor(options) {
		this.options = Object.assign(
			{
				issuer: null,
				clientId: null,
				clientSecret: null,
				baseUrl: null,
				onAuthenticated: null,
				request: (url, options) => HttpClient.request(url, options),
			},
			options,
		);
		optionsSchema.validate(this.options);
		Exception.assertPrecondition(
			typeof this.options.onAuthenticated === "function",
			"The OIDC onAuthenticated callback must be set.",
		);
		Exception.assertPrecondition(
			typeof this.options.request === "function",
			"The OIDC request handler must be a function.",
		);
		this.loginPath_ = "/auth/" + this.constructor.type + "/login";
		this.callbackPath_ = "/auth/" + this.constructor.type + "/callback";
		this.flowCookie_ = this.constructor.type + "_flow";
		this.redirectUri_ = this.options.baseUrl.replace(/\/+$/, "") + apiPrefix + this.callbackPath_;
		this.configuration_ = null;
	}

	static makePkceChallenge(codeVerifier) {
		return Crypto.createHash("sha256").update(codeVerifier).digest("base64url");
	}

	async getConfiguration() {
		if (this.configuration_ === null) {
			this.configuration_ = await this._fetchConfiguration();
		}
		return this.configuration_;
	}

	async _fetchConfiguration() {
		const issuer = this.options.issuer.replace(/\/+$/, "");
		const configuration = await this.options.request(issuer + "/.well-known/openid-configuration", {
			expect: "json",
		});
		Exception.assertPrecondition(
			configuration && typeof configuration === "object",
			"Invalid OIDC discovery document.",
		);
		for (const endpoint of ["authorization_endpoint", "token_endpoint", "jwks_uri"]) {
			Exception.assertPrecondition(
				typeof configuration[endpoint] === "string" && configuration[endpoint].length > 0,
				"OIDC discovery document is missing '{}'.",
				endpoint,
			);
		}
		const discoveredIssuer = configuration.issuer || issuer;
		Exception.assertPrecondition(
			discoveredIssuer.replace(/\/+$/, "") === issuer,
			"OIDC issuer mismatch: expected '{}', got '{}'.",
			issuer,
			discoveredIssuer,
		);
		return Object.assign({}, configuration, { issuer: discoveredIssuer });
	}

	async makeAuthorizationUrl({ state, nonce, codeVerifier }) {
		Exception.assertPrecondition(Boolean(state), "Missing OIDC state.");
		Exception.assertPrecondition(Boolean(nonce), "Missing OIDC nonce.");
		Exception.assertPrecondition(Boolean(codeVerifier), "Missing OIDC code verifier.");
		const configuration = await this.getConfiguration();
		const url = new URL(configuration.authorization_endpoint);
		url.searchParams.set("response_type", "code");
		url.searchParams.set("client_id", this.options.clientId);
		url.searchParams.set("redirect_uri", this.redirectUri_);
		url.searchParams.set("scope", scope);
		url.searchParams.set("state", state);
		url.searchParams.set("nonce", nonce);
		url.searchParams.set("code_challenge", OidcAuthentication.makePkceChallenge(codeVerifier));
		url.searchParams.set("code_challenge_method", "S256");
		return url.href;
	}

	async exchangeCode({ code, codeVerifier, nonce }) {
		Exception.assertPrecondition(Boolean(code), "Missing authorization code.");
		Exception.assertPrecondition(Boolean(codeVerifier), "Missing code verifier.");
		Exception.assertPrecondition(Boolean(nonce), "Missing nonce.");
		const configuration = await this.getConfiguration();
		const body = new URLSearchParams({
			grant_type: "authorization_code",
			code: code,
			redirect_uri: this.redirectUri_,
			code_verifier: codeVerifier,
		}).toString();
		const tokens = await this.options.request(configuration.token_endpoint, {
			method: "post",
			data: body,
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
				Authorization:
					"Basic " + Buffer.from(this.options.clientId + ":" + this.options.clientSecret).toString("base64"),
			},
			expect: "json",
		});
		Exception.assertPrecondition(
			tokens && typeof tokens.id_token === "string",
			"OIDC token response is missing an id_token.",
		);
		const payload = await this._verifyIdToken(tokens.id_token, configuration, nonce);
		const email = await this._resolveEmail(payload, tokens.access_token, configuration);
		return {
			provider: this.constructor.type,
			issuer: configuration.issuer,
			subject: payload.sub,
			email: email,
		};
	}

	async _resolveEmail(payload, accessToken, configuration) {
		if (typeof payload.email === "string" && payload.email.length > 0) {
			return payload.email_verified === true ? payload.email : null;
		}
		if (typeof accessToken !== "string" || accessToken.length === 0) {
			return null;
		}
		if (typeof configuration.userinfo_endpoint !== "string" || configuration.userinfo_endpoint.length === 0) {
			return null;
		}
		const claims = await this.options.request(configuration.userinfo_endpoint, {
			headers: { Authorization: "Bearer " + accessToken },
			expect: "json",
		});
		Exception.assertPrecondition(claims && typeof claims === "object", "Invalid OIDC userinfo response.");
		Exception.assertPrecondition(claims.sub === payload.sub, "OIDC userinfo subject mismatch.");
		if (typeof claims.email === "string" && claims.email.length > 0 && claims.email_verified === true) {
			return claims.email;
		}
		return null;
	}

	async _verifyIdToken(idToken, configuration, nonce) {
		const decoded = Jwt.decode(idToken, { complete: true });
		Exception.assertPrecondition(
			decoded && decoded.header && typeof decoded.header.kid === "string",
			"Invalid ID token header.",
		);
		const algorithm = decoded.header.alg;
		Exception.assertPrecondition(allowedAlgorithms.has(algorithm), "Unsupported ID token algorithm '{}'.", algorithm);
		const jwks = await this.options.request(configuration.jwks_uri, { expect: "json" });
		const jwk = jwks && Array.isArray(jwks.keys) ? jwks.keys.find((key) => key.kid === decoded.header.kid) : undefined;
		Exception.assertPrecondition(jwk, "No matching JWK found for key id '{}'.", decoded.header.kid);
		Exception.assertPrecondition(!jwk.use || jwk.use === "sig", "The JWK is not intended for signatures.");
		const publicKey = Crypto.createPublicKey({ key: jwk, format: "jwk" });
		const payload = await new Promise((resolve, reject) => {
			Jwt.verify(
				idToken,
				publicKey,
				{
					algorithms: [algorithm],
					issuer: configuration.issuer,
					audience: this.options.clientId,
				},
				(error, result) => {
					if (error) {
						reject(Exception.fromError(error, "Invalid ID token."));
					} else {
						resolve(result);
					}
				},
			);
		});
		Exception.assertPrecondition(payload.nonce === nonce, "Invalid OIDC nonce.");
		Exception.assertPrecondition(typeof payload.sub === "string" && payload.sub.length > 0, "Missing sub in ID token.");
		return payload;
	}

	_cookieOptions(context, extra = {}) {
		return Object.assign(
			{
				httpOnly: true,
				sameSite: "lax",
				secure: context.getHost().startsWith("https://"),
				path: "/",
			},
			extra,
		);
	}

	/// Register the OIDC login and callback REST endpoints.
	installRest(rest) {
		const authentication = this;

		rest.handle("get", this.loginPath_, async function () {
			const context = this;
			const state = Crypto.randomBytes(32).toString("base64url");
			const nonce = Crypto.randomBytes(32).toString("base64url");
			const codeVerifier = Crypto.randomBytes(64).toString("base64url");
			const authorizationUrl = await authentication.makeAuthorizationUrl({ state, nonce, codeVerifier });
			const flow = Jwt.sign(
				{
					state,
					nonce,
					codeVerifier,
					query: context.getQueries(),
				},
				authentication.options.clientSecret,
				{ algorithm: "HS256", expiresIn: flowDurationMs / 1000 },
			);
			context.setCookie(
				authentication.flowCookie_,
				flow,
				authentication._cookieOptions(context, { maxAge: flowDurationMs }),
			);
			context.redirect(authorizationUrl);
		});

		rest.handle("get", this.callbackPath_, async function () {
			const context = this;
			try {
				const error = context.getQuery("error", null, String);
				Exception.assertPrecondition(!error, "OIDC authentication error: '{}'.", error);
				const rawFlow = context.getCookie(authentication.flowCookie_, null);
				Exception.assertPrecondition(rawFlow, "Missing OIDC flow cookie.");
				let flow;
				try {
					flow = Jwt.verify(rawFlow, authentication.options.clientSecret, {
						algorithms: ["HS256"],
					});
				} catch (e) {
					Exception.errorPrecondition("Invalid OIDC flow cookie: {}", e.message);
				}
				context.deleteCookie(authentication.flowCookie_, authentication._cookieOptions(context));
				const state = context.getQuery("state", "", String);
				Exception.assertPrecondition(flow.state === state, "OIDC state mismatch.");
				const identity = await authentication.exchangeCode({
					code: context.getQuery("code", "", String),
					codeVerifier: flow.codeVerifier,
					nonce: flow.nonce,
				});
				const redirectUrl = await authentication.options.onAuthenticated(context, identity, flow.query);
				context.redirect(redirectUrl);
			} catch (e) {
				Log.warning("OIDC authentication failed: {}", e instanceof ExceptionPrecondition ? e.message : e);
				context.deleteCookie(authentication.flowCookie_, authentication._cookieOptions(context));
				context.sendStatus(401, "Unauthorized");
			}
		});
	}
}
