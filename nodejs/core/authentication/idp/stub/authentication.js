import ExceptionFactory from "#bzd/nodejs/core/exception.js";

const Exception = ExceptionFactory("authentication", "stub");

const loginPath = "/auth/stub/login";

/// Stub identity provider returning a configured identity.
export default class StubAuthentication {
	constructor(options) {
		this.options = Object.assign(
			{
				email: null,
				onAuthenticated: null,
			},
			options,
		);
		Exception.assertPrecondition(
			typeof this.options.email === "string" && this.options.email.length > 0,
			"The stub email is not configured.",
		);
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
				authentication.options.email,
				this.getQueries(),
			);
			this.redirect(redirectUrl);
		});
	}
}
