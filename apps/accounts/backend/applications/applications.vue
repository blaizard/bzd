<template>
	<div>
		<Form v-model="form" :description="description"></Form>
	</div>
</template>

<script>
	import Component from "#bzd/nodejs/vue/components/layout/component.vue";
	import Form from "#bzd/nodejs/vue/components/form/form.vue";
	import { CollectionPaging } from "#bzd/nodejs/db/utils.js";

	export default {
		mixins: [Component],
		components: {
			Form,
		},
		data: function () {
			return {
				form: {
					applications: [],
				},
			};
		},
		props: {
			maxPerPage: { mandatory: false, type: Number, default: 50 },
			fetchChunk: { mandatory: false, type: Number, default: 1000 },
		},
		mounted() {
			this.handleFetch();
		},
		computed: {
			description() {
				return [
					{
						type: "Table",
						name: "applications",
						template: [
							{ type: "Input", caption: "UID", name: "uid", disable: true },
							{ type: "Input", caption: "Redirect", name: "redirect", disable: true },
							{
								type: "Dropdown",
								caption: "Scopes",
								name: "scopes",
								multi: true,
								disable: true,
							},
						],
					},
				];
			},
		},
		methods: {
			async handleFetch() {
				await this.handleSubmit(async () => {
					let paging = CollectionPaging.pagingFromParam(this.fetchChunk);
					do {
						const result = await this.$rest.request("get", "/admin/applications", paging);
						paging = result.next;
						for (const [key, value] of Object.entries(result.data)) {
							this.form.applications.push({
								uid: key,
								...value,
							});
						}
					} while (paging);
				});
			},
		},
	};
</script>
