import ExceptionFactory from "#bzd/nodejs/core/exception.js";

const Exception = ExceptionFactory("authentication", "idp", "client");

export default class IdpClient {
	constructor(options) {
		this.type = options.type;
		this.label = options.label;
		this.icon = options.icon ?? null;
		Exception.assertPrecondition(Boolean(this.type), "Missing IdP client type.");
		Exception.assertPrecondition(Boolean(this.label), "Missing IdP client label.");
	}

	getLoginUrl() {
		return "/api/v1/auth/" + encodeURIComponent(this.type) + "/login";
	}
}
