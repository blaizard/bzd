import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import ValidationSchema from "#bzd/nodejs/core/validation_schema.js";

const Exception = ExceptionFactory("authentication", "stub");

const optionsSchema = new ValidationSchema({
	type: "object",
	properties: {
		subject: { type: "string", minLength: 1 },
		email: { type: ["string", "null"] },
		onAuthenticated: {},
	},
	required: ["subject", "onAuthenticated"],
	additionalProperties: false,
});

const loginPath = "/auth/stub/login";

/// Stub identity provider returning a configured identity.
export default class StubAuthentication {
	static type = "stub";

	constructor(options) {
		this.options = Object.assign(
			{
				subject: null,
				email: null,
				onAuthenticated: null,
			},
			options,
		);
		optionsSchema.validate(this.options);
		Exception.assertPrecondition(
			typeof this.options.onAuthenticated === "function",
			"The stub onAuthenticated callback must be set.",
		);
	}

	installRest(rest) {
		const authentication = this;
		rest.handle("get", loginPath, async function () {
			const redirectUrl = await authentication.options.onAuthenticated(
				this,
				{
					provider: authentication.constructor.type,
					issuer: "stub",
					subject: authentication.options.subject,
					email: authentication.options.email,
				},
				this.getQueries(),
			);
			this.redirect(redirectUrl);
		});
	}
}
