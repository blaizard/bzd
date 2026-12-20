import Authentication from "#bzd/nodejs/core/authentication/session/client.js";
import IdpPlugin from "#bzd/nodejs/core/authentication/idp/frontend.js";
import FacebookClient from "#bzd/nodejs/core/authentication/idp/facebook/client.js";
import GoogleClient from "#bzd/nodejs/core/authentication/idp/google/client.js";
import OidcClient from "#bzd/nodejs/core/authentication/idp/oidc/client.js";
import StubClient from "#bzd/nodejs/core/authentication/idp/stub/client.js";
import Frontend from "#bzd/nodejs/vue/apps/frontend.js";
import APIv1 from "#bzd/api.json" with { type: "json" };

import App from "#bzd/apps/accounts/frontend/app.vue";

// ---- Frontend ----

const frontend = Frontend.make(App);

// ---- Authentication ----

const authentication = new Authentication({
	unauthorizedCallback: async (needAuthentication) => {
		if (needAuthentication) {
			await frontend.app.config.globalProperties.$router.dispatch("/login", {
				query: { redirect: window.location.href },
			});
		} else {
			await frontend.app.config.globalProperties.$router.dispatch("/404");
		}
	},
});

// ---- Frontend ----

const plugins = [authentication];
frontend
	.useMetadata({
		title: "Accounts",
	})
	.useRest(APIv1.rest)
	.useServices()
	.useLogger()
	.useAuthentication({}, authentication)
	.setup(plugins);

frontend.app.use(IdpPlugin, {
	clients: [new OidcClient(), new FacebookClient(), new GoogleClient(), new StubClient()],
});

frontend.mount("#app");
