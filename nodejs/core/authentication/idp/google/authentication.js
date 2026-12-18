import OidcAuthentication from "#bzd/nodejs/core/authentication/idp/oidc/authentication.js";

/// Google identity provider using Google's OpenID Connect discovery endpoint.
export default class GoogleAuthentication extends OidcAuthentication {
	static type = "google";

	constructor(options) {
		super(Object.assign({}, options, { issuer: "https://accounts.google.com" }));
	}
}
