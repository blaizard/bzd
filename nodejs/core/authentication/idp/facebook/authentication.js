import Crypto from "crypto";
import Jwt from "jsonwebtoken";

import { HttpClient } from "#bzd/nodejs/core/http/client.js";
import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import LogFactory from "#bzd/nodejs/core/log.js";
import ValidationSchema from "#bzd/nodejs/core/validation_schema.js";

const Exception = ExceptionFactory("authentication", "facebook");
const Log = LogFactory("authentication", "facebook");

const optionsSchema = new ValidationSchema({
	type: "object",
	properties: {
		clientId: { type: "string", minLength: 1 },
		clientSecret: { type: "string", minLength: 1 },
		baseUrl: { type: "string", minLength: 1 },
		onAuthenticated: {},
		request: {},
	},
	required: ["clientId", "clientSecret", "baseUrl", "onAuthenticated", "request"],
	additionalProperties: false,
});

const apiPrefix = "/api/v1";
const apiVersion = "v23.0";
const loginPath = "/auth/facebook/login";
const callbackPath = "/auth/facebook/callback";
const flowCookie = "facebook_flow";
const flowDurationMs = 10 * 60 * 1000;

/// Facebook identity provider handling the OAuth authorization code flow.
export default class FacebookAuthentication {
	static type = "facebook";

	constructor(options) {
		this.options = Object.assign(
			{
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
			"The Facebook onAuthenticated callback must be set.",
		);
		Exception.assertPrecondition(
			typeof this.options.request === "function",
			"The Facebook request handler must be a function.",
		);
		this.redirectUri_ = this.options.baseUrl.replace(/\/+$/, "") + apiPrefix + callbackPath;
	}

	makeAuthorizationUrl(state) {
		Exception.assertPrecondition(Boolean(state), "Missing Facebook state.");
		const url = new URL("https://www.facebook.com/" + apiVersion + "/dialog/oauth");
		url.searchParams.set("client_id", this.options.clientId);
		url.searchParams.set("redirect_uri", this.redirectUri_);
		url.searchParams.set("state", state);
		url.searchParams.set("scope", "email");
		url.searchParams.set("response_type", "code");
		return url.href;
	}

	async exchangeCode({ code }) {
		Exception.assertPrecondition(typeof code === "string" && code.length > 0, "Missing Facebook authorization code.");
		const baseUrl = "https://graph.facebook.com/" + apiVersion;
		const tokens = await this.options.request(baseUrl + "/oauth/access_token", {
			query: {
				client_id: this.options.clientId,
				client_secret: this.options.clientSecret,
				redirect_uri: this.redirectUri_,
				code: code,
			},
			expect: "json",
		});
		Exception.assertPrecondition(
			tokens && typeof tokens.access_token === "string" && tokens.access_token.length > 0,
			"Facebook token response is missing an access_token.",
		);
		const profile = await this.options.request(baseUrl + "/me", {
			query: {
				fields: "id,email",
			},
			headers: {
				Authorization: "Bearer " + tokens.access_token,
			},
			expect: "json",
		});
		Exception.assertPrecondition(profile && typeof profile === "object", "Invalid Facebook profile response.");
		Exception.assertPrecondition(
			typeof profile.id === "string" && profile.id.length > 0,
			"Missing id in Facebook profile.",
		);
		return {
			provider: this.constructor.type,
			issuer: "https://www.facebook.com",
			subject: profile.id,
			email: typeof profile.email === "string" && profile.email.length > 0 ? profile.email : null,
		};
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

	/// Register the Facebook login and callback REST endpoints.
	installRest(rest) {
		const authentication = this;

		rest.handle("get", loginPath, async function () {
			const context = this;
			const state = Crypto.randomBytes(32).toString("base64url");
			const flow = Jwt.sign({ state, query: context.getQueries() }, authentication.options.clientSecret, {
				algorithm: "HS256",
				expiresIn: flowDurationMs / 1000,
			});
			context.setCookie(flowCookie, flow, authentication._cookieOptions(context, { maxAge: flowDurationMs }));
			context.redirect(authentication.makeAuthorizationUrl(state));
		});

		rest.handle("get", callbackPath, async function () {
			const context = this;
			try {
				let flow;
				try {
					flow = Jwt.verify(context.getCookie(flowCookie, null), authentication.options.clientSecret, {
						algorithms: ["HS256"],
					});
				} catch {
					Exception.errorPrecondition("Invalid Facebook flow cookie.");
				}
				context.deleteCookie(flowCookie, authentication._cookieOptions(context));
				const error = context.getQuery("error", null, String);
				Exception.assertPrecondition(!error, "Facebook authentication error: '{}'.", error);
				const state = context.getQuery("state", "", String);
				Exception.assertPrecondition(flow.state === state, "Facebook state mismatch.");
				const identity = await authentication.exchangeCode({
					code: context.getQuery("code", "", String),
				});
				const redirectUrl = await authentication.options.onAuthenticated(context, identity, flow.query);
				context.redirect(redirectUrl);
			} catch (e) {
				Log.warning("Facebook authentication failed: {}", e);
				context.deleteCookie(flowCookie, authentication._cookieOptions(context));
				context.sendStatus(401, "Unauthorized");
			}
		});
	}
}
