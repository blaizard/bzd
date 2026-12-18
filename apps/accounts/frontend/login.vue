<template>
	<Authentication title="LOGIN">
		<template v-if="$authentication.isAuthenticated">
			<span class="logged-in-message">Already logged-in</span>
		</template>
		<template v-else>
			<Form :description="description"></Form>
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
			};
		},
		watch: {
			"$authentication.isAuthenticated": {
				async handler(isAuthenticated) {
					if (isAuthenticated && !this.loading) {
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
				return this.providers.map((provider) => ({
					type: "Button",
					action: "approve",
					content: "Sign in with " + provider.label,
					icon: provider.icon,
					height: "large",
					fill: true,
					click: () => this.handleLogin(provider),
				}));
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
				window.location.href = provider.getLoginUrl() + window.location.search;
			},
			async afterLogin() {
				if (this.application) {
					const data = await this.$rest.request("get", "/sso", { application: this.application });
					window.location.href = data.redirect + "?sso_token=" + encodeURIComponent(data.token);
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
