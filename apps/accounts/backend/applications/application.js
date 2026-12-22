import Scopes from "#bzd/nodejs/core/authentication/scopes.js";

/// Wrapper class around an application.
export default class Application {
	constructor(uid, value) {
		this.uid = uid;
		this.value = value;
	}

	/// Get the UID associated with this application configuration.
	getUid() {
		return this.uid;
	}

	/// Get the redirect URL.
	getRedirect() {
		return this.value.redirect;
	}

	/// Get the scopes.
	getScopes() {
		return new Scopes(this.value.scopes || []);
	}

	data() {
		return this.value;
	}

	dataPublic() {
		return {
			redirect: this.getRedirect(),
			scopes: this.getScopes().toList(),
		};
	}
}
