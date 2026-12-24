<template>
	<Authentication title="LOGIN">
		<template v-if="$authentication.isAuthenticated">
			<span class="logged-in-message">Already logged-in</span>
		</template>
		<template v-else>
			<Form :description="description" v-model="options"></Form>
		</template>
	</Authentication>
</template>

<script>
	import Authentication from "#bzd/apps/accounts/frontend/authentication_base.vue";
	import Form from "#bzd/nodejs/vue/components/form/form.vue";
	import Base from "#bzd/apps/accounts/frontend/base.vue";

	export default {
		mixins: [Base],
		components: {
			Authentication,
			Form,
		},
		data: function () {
			return {
				idps: [],
				loading: false,
				options: {
					persistent: false,
				},
			};
		},
		watch: {
			"$authentication.isAuthenticated": {
				async handler(isAuthenticated) {
					if (isAuthenticated) {
						await this.afterLogin();
					}
				},
				immediate: true,
			},
		},
		computed: {
			application() {
				return typeof URLSearchParams !== "undefined"
					? new URLSearchParams(window.location.search).get("application")
					: null;
			},
			providers() {
				return this.idps.map((type) => this.$idp.get(type));
			},
			description() {
				return [
					...this.providers.map((provider) => ({
						type: "Button",
						action: "approve",
						content: "Sign in with " + provider.label,
						icon: provider.icon,
						height: "large",
						fill: true,
						click: () => this.handleLogin(provider),
					})),
					{
						type: "Checkbox",
						name: "persistent",
						text: "Long-term token",
					},
				];
			},
		},
		async mounted() {
			await this.handleSubmit(async () => {
				const data = await this.$rest.request("get", "/idp");
				this.idps = data.idps;
			});
		},
		methods: {
			handleLogin(provider) {
				const queries = new URLSearchParams(window.location.search);
				queries.set("persistent", String(this.options.persistent));
				window.location.href = provider.getLoginUrl() + "?" + queries.toString();
			},
			async afterLogin() {
				if (this.application) {
					const persistent = new URLSearchParams(window.location.search).get("persistent") === "true";
					const data = await this.$rest.request("get", "/sso", {
						application: this.application,
						persistent: String(persistent),
					});
					const url = new URL(data.redirect);
					// Use the fragment so the SSO token is never sent to the server and logged.
					url.hash = new URLSearchParams({ sso_token: data.token }).toString();
					window.location.href = url.href;
				} else if (this.redirect) {
					window.location.href = this.redirect;
				} else {
					this.$router.dispatch("/");
				}
			},
		},
	};
</script>

<style lang="scss" scoped>
	.logged-in-message {
		display: block;
		text-align: center;
	}
</style>
