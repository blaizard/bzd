import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import FacebookAuthentication from "#bzd/nodejs/core/authentication/idp/facebook/authentication.js";
import GoogleAuthentication from "#bzd/nodejs/core/authentication/idp/google/authentication.js";
import OidcAuthentication from "#bzd/nodejs/core/authentication/idp/oidc/authentication.js";
import StubAuthentication from "#bzd/nodejs/core/authentication/idp/stub/authentication.js";

const Exception = ExceptionFactory("authentication", "idp", "make-from-config");

export default function makeFromConfig(type, config = {}, options = {}) {
	const { baseUrl, onAuthenticated } = options;
	switch (type) {
		case "oidc":
			return new OidcAuthentication(Object.assign({}, config, { baseUrl, onAuthenticated }));
		case "stub":
			return new StubAuthentication(Object.assign({}, config, { onAuthenticated }));
		case "facebook":
			return new FacebookAuthentication(Object.assign({}, config, { baseUrl, onAuthenticated }));
		case "google":
			return new GoogleAuthentication(Object.assign({}, config, { baseUrl, onAuthenticated }));
		default:
			Exception.unreachable("Unsupported identity provider type '{}'.", type);
	}
}
