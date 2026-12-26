<template>
	<div>
		<h1>Jobs</h1>
		<table class="jobs" v-loading="beforeFetchJobs">
			<tr>
				<th class="job-id">Id</th>
				<th class="type">Type</th>
				<th class="status">Status</th>
				<th class="duration">Duration</th>
				<th class="args">Arguments</th>
				<th v-if="$authentication.isAuthenticated" class="actions"></th>
			</tr>
			<tr
				v-for="(info, jobId) in jobs"
				:class="['job', { interactive: $authentication.isAuthenticated }]"
				@click="handleRowClick(jobId)"
			>
				<td class="job-id">{{ jobId }}</td>
				<td class="type">{{ info.type }}</td>
				<td class="status">{{ getStatus(info) }}</td>
				<td class="duration">{{ getDuration(info.timestampStart, info.timestampStop) }}</td>
				<td class="args">{{ info.args ? info.args.join(" ") : "" }}</td>
				<td v-if="$authentication.isAuthenticated" class="actions">
					<a
						v-if="isStartManually(jobId)"
						@click.stop="start(jobId)"
						v-tooltip="{ type: 'text', data: 'Start this job' }"
						><i class="bzd-icon-play"></i
					></a>
					<a v-if="isKill(jobId)" @click.stop="kill(jobId)" v-tooltip="{ type: 'text', data: 'Kill this job' }"
						><i class="bzd-icon-close"></i
					></a>
					<a @click.stop="goToJob(jobId)" v-tooltip="{ type: 'text', data: 'Access the shell' }"
						><i class="bzd-icon-shell"></i
					></a>
					<a @click.stop="remove(jobId)" v-tooltip="{ type: 'text', data: 'Remove this job' }"
						><i class="bzd-icon-trash"></i
					></a>
				</td>
			</tr>
		</table>

		<template v-if="$authentication.isAuthenticated">
			<h1>Create a new job</h1>
			<Form
				v-loading="loading"
				v-model="value"
				:description="formDescription"
				@submit="handleSubmitInputs"
				:all="true"
			></Form>
		</template>
	</div>
</template>

<script>
	import Form from "#bzd/nodejs/vue/components/form/form.vue";
	import ExceptionFactory from "#bzd/nodejs/core/exception.js";
	import LogFactory from "#bzd/nodejs/core/log.js";
	import Component from "#bzd/nodejs/vue/components/layout/component.vue";
	import DirectiveLoading from "#bzd/nodejs/vue/directives/loading.js";
	import DirectiveTooltip from "#bzd/nodejs/vue/directives/tooltip.js";
	import { timeToString } from "#bzd/nodejs/utils/to_string.js";
	import Status from "#bzd/apps/job_executor/backend/status.js";

	const Exception = ExceptionFactory("main");
	const Log = LogFactory("main");

	export default {
		mixins: [Component],
		components: {
			Form,
		},
		directives: {
			loading: DirectiveLoading,
			tooltip: DirectiveTooltip,
		},
		mounted() {
			this.fetchJobs();
		},
		watch: {
			"$authentication.isAuthenticated": {
				handler(isAuthenticated) {
					if (isAuthenticated) {
						this.fetchJobsSchema();
					} else {
						this.schema = {};
						this.value = {};
					}
				},
				immediate: true,
			},
		},
		beforeUnmount() {
			clearTimeout(this.instanceTimeout);
		},
		data: function () {
			return {
				schema: {},
				value: {},
				jobs: {},
				timestampServer: null,
				instanceTimeout: null,
			};
		},
		computed: {
			jobId() {
				return this.value["jobId"] ?? null;
			},
			jobDescription() {
				const jobList = Object.keys(this.schema);
				return {
					type: "Dropdown",
					list: jobList,
					name: "jobId",
					caption: "Type",
					onchange: (value) => {
						this.value = Object.assign({}, this.schema[this.jobId].default, this.value);
					},
				};
			},
			formDescription() {
				let description = [this.jobDescription];
				if (!this.jobId) {
					return description;
				}
				Exception.assert(this.jobId in this.schema, `Job ${this.jobId} not found`);
				const schema = this.schema[this.jobId];
				let extra = [];
				if (schema.stdin) {
					extra.push({ type: "Textarea", name: "stdin", caption: "Commands to send to the standard input" });
				}
				description = [...description, ...schema.inputs, ...extra, { type: "Button", action: "approve" }];
				return description;
			},
			beforeFetchJobs() {
				return this.instanceTimeout === null;
			},
		},
		methods: {
			async fetchJobsSchema() {
				await this.handleSubmit(async () => {
					this.schema = await this.$rest.request("get", "/jobs-schema");
				});
			},
			async fetchJobs() {
				try {
					const data = await this.$rest.request("get", "/jobs");
					this.jobs = data.jobs;
					this.timestampServer = data.timestamp;
				} finally {
					this.instanceTimeout = setTimeout(this.fetchJobs, 1000);
				}
			},
			async handleSubmitInputs(values) {
				await this.handleSubmit(async () => {
					const formData = values.getFormData();
					formData.append("type", this.jobId);
					const response = await this.$rest.request("post", "/job/send", formData);
					this.goToJob(response.job);
				});
			},
			isStartManually(id) {
				return !(this.jobs[id].status in { running: true });
			},
			isKill(id) {
				return this.jobs[id].status == "running";
			},
			async start(id) {
				const result = await this.handleSubmit(async () => {
					return await this.$rest.request("post", "/job/{id}/start", {
						id: id,
					});
				});
				this.jobs[id] = result.info;
			},
			async kill(id) {
				const result = await this.handleSubmit(async () => {
					return await this.$rest.request("delete", "/job/{id}/cancel", {
						id: id,
					});
				});
				this.jobs[id] = result.info;
			},
			async remove(id) {
				await this.handleSubmit(async () => {
					await this.$rest.request("delete", "/job/{id}/delete", {
						id: id,
					});
				});
				delete this.jobs[id];
			},
			handleRowClick(id) {
				if (this.$authentication.isAuthenticated) {
					this.goToJob(id);
				}
			},
			goToJob(id) {
				this.$router.dispatch("/job/" + id);
				this.value = {};
			},
			getDuration(timestampStart, timestampStop) {
				if (!timestampStart) {
					return "-";
				}
				const durationMs = (timestampStop === null ? this.timestampServer : timestampStop) - timestampStart;
				return timeToString(durationMs / 1000);
			},
			getStatus(info) {
				if (info.status == Status.idle && info.scheduler?.type) {
					return "scheduled (" + info.scheduler.type + ")";
				}
				return info.status;
			},
		},
	};
</script>

<style lang="scss">
	@use "@/nodejs/icons.scss" as icons with (
		$bzdIconNames: close shell trash play
	);
</style>

<style lang="scss" scoped>
	.jobs {
		table-layout: fixed;

		.job-id {
			width: 12%;
		}
		.type {
			width: 12%;
		}
		.status {
			width: 14%;
		}
		.duration {
			width: 10%;
		}
		.args {
			white-space: normal;
			overflow-wrap: anywhere;
		}
		.actions {
			width: 90px;
			white-space: nowrap;

			> * {
				display: inline-block;
				margin-right: 5px;
			}
		}
		.job {
			&.interactive {
				&:hover {
					background-color: #eee;
					cursor: pointer;
				}
			}
		}
	}
</style>
