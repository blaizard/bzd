<template>
	<div class="view-dashboard">
		<div class="tags" v-if="availableTags.length > 0">
			<button class="tag" :class="{ active: selectedTag === null }" @click="selectTag(null)">All</button>
			<button
				class="tag"
				v-for="tag in availableTags"
				:key="tag"
				:class="{ active: selectedTag === tag }"
				@click="selectTag(tag)"
			>
				{{ tag }}
			</button>
		</div>
		<Form :description="formDescription" v-model="options"></Form>
		<div class="timeline" v-if="ready">
			<TimelineSlider
				:modelValue="timelineRatio"
				:startLabel="timeRangeLabels[0]"
				:endLabel="timeRangeLabels[1]"
				:currentLabel="timelineCurrentLabel"
				:live="live && hoverTimestamp === null"
				:selection="timelineSelection"
				@update:modelValue="onTimelineUpdate"
				@select="onTimelineSelect"
			/>
		</div>
		<div class="components" v-loading="loading" ref="componentContainer">
			<div
				:class="dashboardClass(dashboard)"
				v-for="dashboard in displayedDashboards"
				v-heartbeat="heartbeat(dashboard)"
			>
				<h2 class="dashboard-component-title">{{ dashboard.title || "Missing title" }}</h2>
				<div v-if="!ready || !viewport.dashboards.includes(dashboard)" class="dashboard-component-loading">...</div>
				<component
					v-else-if="viewComponent(dashboard)"
					:is="viewComponent(dashboard)"
					:endpoint="endpoint"
					:options="dashboard"
					:timeRange="displayTimeRange"
					:live="live"
					:configuration="options.configuration"
					:hoverTimestamp="hoverTimestamp"
					@update:configuration="options = { ...options, configuration: $event }"
					@fetch="onFetch(dashboard, $event)"
					@timestamp="onTimestamp($event)"
					@hover="onHover"
					class="dashboard-component-graph"
				>
				</component>
				<div v-else class="dashboard-component-unsupported">Unsupported graph type "{{ dashboard.type }}".</div>
			</div>
		</div>
	</div>
</template>

<script>
	import Base from "#bzd/apps/artifacts/plugins/base.vue";
	import Component from "#bzd/nodejs/vue/components/layout/component.vue";
	import ViewGraph from "#bzd/apps/artifacts/plugins/nodes/frontend/view_graph.vue";
	import ViewImage from "#bzd/apps/artifacts/plugins/nodes/frontend/view_image.vue";
	import ViewLog from "#bzd/apps/artifacts/plugins/nodes/frontend/view_log.vue";
	import TimelineSlider from "#bzd/apps/artifacts/plugins/nodes/frontend/timeline_slider.vue";
	import Form from "#bzd/nodejs/vue/components/form/form.vue";
	import Utils from "#bzd/apps/artifacts/common/utils.js";
	import { timestampUs } from "#bzd/nodejs/utils/timestamp.js";
	import DirectiveLoading from "#bzd/nodejs/vue/directives/loading.js";
	import DirectiveHeartbeat from "#bzd/nodejs/vue/directives/heartbeat.js";
	import { dateToDefaultString } from "#bzd/nodejs/utils/to_string.js";
	import { arrayFindCommonPrefix } from "#bzd/nodejs/utils/array.js";
	import LocalStorage from "#bzd/nodejs/core/localstorage.js";

	const optionsStorageKey = "bzd-artifacts-plugin-nodes-view-dashboard-options";
	const intervalPeriods = {
		"Last 5 minutes": 5 * 60 * 1000000,
		"Last 15 minutes": 15 * 60 * 1000000,
		"Last 30 minutes": 30 * 60 * 1000000,
		"Last 1 hour": 1 * 60 * 60 * 1000000,
		"Last 3 hours": 3 * 60 * 60 * 1000000,
		"Last 6 hours": 6 * 60 * 60 * 1000000,
		"Last 12 hours": 12 * 60 * 60 * 1000000,
		"Last 24 hours": 24 * 60 * 60 * 1000000,
		"Last 2 days": 2 * 24 * 60 * 60 * 1000000,
		"Last 7 days": 7 * 24 * 60 * 60 * 1000000,
		"Last 30 days": 30 * 24 * 60 * 60 * 1000000,
		"Last 6 months": 6 * 30 * 24 * 60 * 60 * 1000000,
		"Last 1 year": 365 * 24 * 60 * 60 * 1000000,
		"Last 2 years": 2 * 365 * 24 * 60 * 60 * 1000000,
		"Last 5 years": 5 * 365 * 24 * 60 * 60 * 1000000,
	};

	export default {
		mixins: [Base, Component],
		components: {
			Form,
			TimelineSlider,
		},
		directives: {
			loading: DirectiveLoading,
			heartbeat: DirectiveHeartbeat,
		},
		data: function () {
			return {
				dashboards: [],
				viewport: {
					dashboards: [],
					width: 0,
				},
				// Cached information for the getTimestamp function.
				getTimestampCache: null,
				/// Full timeline range.
				timeRange: [null, null],
				/// Selected sub-range when zoomed, or null.
				zoomedTimeRange: null,
				options: {
					interval: "Last 15 minutes",
					tags: null,
					configuration: {},
				},
				// Per-dashboard heartbeat state: { counter, period }, used by the heartbeat directive.
				heartbeats: new Map(),
				viewportUpdatedTimeout: null,
				timestampTimer: null,
				hoverTimestamp: null,
			};
		},
		watch: {
			"options.interval"() {
				this.resetZoom();
			},
			options: {
				deep: true,
				handler() {
					LocalStorage.setSerializable(optionsStorageKey, this.options);
				},
			},
		},
		async mounted() {
			try {
				this.options = LocalStorage.getSerializable(optionsStorageKey, this.options);
			} catch (e) {
				// ignore.
			}
			await this.fetchDashboards();
			this.viewportUpdated();
			window.addEventListener("scroll", this.handleScroll);
			this.updateLiveTimeRange();
			this.timestampTimer = setInterval(() => {
				this.updateLiveTimeRange();
			}, 1000);
		},
		beforeUnmount() {
			window.removeEventListener("scroll", this.handleScroll);
			clearTimeout(this.viewportUpdatedTimeout);
			clearInterval(this.timestampTimer);
		},
		computed: {
			periodUs() {
				return intervalPeriods[this.options.interval] ?? intervalPeriods["Last 15 minutes"];
			},
			availableTags() {
				return [...new Set(this.dashboards.map((dashboard) => dashboard.tags || []).flat())].sort();
			},
			selectedTag() {
				const tag = this.options.tags;
				return tag && this.availableTags.includes(tag) ? tag : null;
			},
			displayedDashboards() {
				const tag = this.selectedTag;
				return tag ? this.dashboards.filter((dashboard) => (dashboard.tags || []).includes(tag)) : this.dashboards;
			},
			dashboardEndpoint() {
				const [volume, ...key] = this.pathList;
				return "/x/" + encodeURIComponent(volume) + "/@dashboards" + Utils.keyToPath(key);
			},
			endpoint() {
				const [volume, uid, ..._] = this.pathList;
				return "/x/" + encodeURIComponent(volume) + "/" + encodeURIComponent(uid);
			},
			ready() {
				return this.timeRange[0] !== null && this.timeRange[1] !== null;
			},
			live() {
				return this.zoomedTimeRange === null;
			},
			displayTimeRange() {
				return this.zoomedTimeRange ?? this.timeRange;
			},
			timelineSelection() {
				if (this.zoomedTimeRange === null || !this.ready) {
					return null;
				}
				const [timestampOldest, timestampNewest] = this.timeRange;
				const period = timestampNewest - timestampOldest;
				if (period <= 0) {
					return null;
				}
				const start = Math.min(Math.max((this.zoomedTimeRange[0] - timestampOldest) / period, 0), 1);
				const end = Math.min(Math.max((this.zoomedTimeRange[1] - timestampOldest) / period, 0), 1);
				return end > start ? [start, end] : null;
			},
			timelineRatio() {
				if (!this.ready) {
					return 1;
				}
				const [timestampOldest, timestampNewest] = this.timeRange;
				const cursorTimestamp =
					this.hoverTimestamp ?? (this.zoomedTimeRange ? this.zoomedTimeRange[1] : timestampNewest);
				const timestamp = Math.min(Math.max(cursorTimestamp, timestampOldest), timestampNewest);
				const period = timestampNewest - timestampOldest;
				if (period <= 0) {
					return 1;
				}
				return (timestamp - timestampOldest) / period;
			},
			timeRangeLabels() {
				const [timestampOldest, timestampNewest] = this.timeRange;
				return [
					timestampOldest ? dateToDefaultString(timestampOldest / 1000) : "?",
					timestampNewest ? dateToDefaultString(timestampNewest / 1000) : "?",
				];
			},
			timelineCurrentLabel() {
				if (this.hoverTimestamp !== null) {
					return dateToDefaultString(this.hoverTimestamp / 1000);
				}
				return this.live ? "Live" : "";
			},
			formDescription() {
				const description = [
					{
						type: "Dropdown",
						name: "interval",
						list: Object.keys(intervalPeriods),
					},
				];
				if (this.displayedDashboards.length === 0) {
					description.push({
						type: "Message",
						value: "No dashboards",
						align: "center",
					});
				}
				return description;
			},
		},
		methods: {
			/// Update the live timeline range.
			async updateLiveTimeRange() {
				if (this.dashboards.length === 0) {
					return;
				}
				this.loading = true;
				try {
					const timestampNewest = await this.getTimestamp();
					if (timestampNewest !== null) {
						this.timeRange = [timestampNewest - this.periodUs, timestampNewest];
					}
				} finally {
					this.loading = false;
				}
			},
			/// Clear the active zoom selection.
			resetZoom() {
				this.zoomedTimeRange = null;
				this.hoverTimestamp = null;
				this.updateLiveTimeRange();
			},
			/// Update the cursor timestamp from the timeline slider position.
			onTimelineUpdate(ratio) {
				if (!this.live) {
					this.resetZoom();
					return;
				}
				if (ratio >= 1) {
					this.hoverTimestamp = null;
					return;
				}
				const [timestampOldest, timestampNewest] = this.timeRange;
				this.hoverTimestamp = Math.round(timestampOldest + ratio * (timestampNewest - timestampOldest));
			},
			/// Zoom the dashboard to a time range selected on the timeline slider.
			onTimelineSelect(range) {
				if (range === null) {
					this.resetZoom();
					return;
				}
				const [timestampOldest, timestampNewest] = this.timeRange;
				const period = timestampNewest - timestampOldest;
				if (period <= 0) {
					return;
				}
				const start = Math.round(timestampOldest + range[0] * period);
				const end = Math.round(timestampOldest + range[1] * period);
				if (end <= start) {
					return;
				}
				this.zoomedTimeRange = [start, end];
				this.hoverTimestamp = null;
			},
			/// Anchor the timestamp extrapolation on the newest timestamp fetched by a dashboard.
			onTimestamp(timestamp) {
				if (timestamp === null || timestamp === undefined) {
					return;
				}
				if (this.getTimestampCache === null || timestamp > this.getTimestampCache.server) {
					this.getTimestampCache = {
						client: timestampUs(),
						server: timestamp,
					};
				}
			},
			/// Record a server fetch of a dashboard and its expected period.
			onFetch(dashboard, period) {
				const previous = this.heartbeats.get(dashboard) ?? { counter: 0 };
				this.heartbeats.set(dashboard, {
					counter: previous.counter + 1,
					period: period ?? previous.period ?? 3000,
				});
			},
			/// Get the heartbeat state of a dashboard, used as the directive value.
			heartbeat(dashboard) {
				return this.heartbeats.get(dashboard) ?? { counter: 0, period: 3000 };
			},
			async selectTag(tag) {
				this.options = Object.assign({}, this.options, { tags: tag || null });
				this.hoverTimestamp = null;
				await this.$nextTick();
				this.viewportUpdated();
			},
			handleScroll() {
				clearTimeout(this.viewportUpdatedTimeout);
				this.viewportUpdatedTimeout = setTimeout(this.viewportUpdated, 100);
			},
			viewportUpdated() {
				const elements = this.$refs.componentContainer.children;
				let viewport = {
					dashboards: [],
					width: 0,
				};
				[...elements]
					.filter((element) => element.classList.contains("dashboard-component"))
					.forEach((element, index) => {
						const rect = element.getBoundingClientRect();
						if (rect.bottom < 0 || window.innerHeight < rect.top) {
							return;
						}
						viewport.width = Math.max(viewport.width, rect.width);
						viewport.dashboards.push(this.displayedDashboards[index]);
					});
				// Update only if needed.
				if (
					viewport.width != this.viewport.width ||
					!viewport.dashboards.every((d, index) => d === this.viewport.dashboards[index])
				) {
					this.viewport = viewport;
				}
			},
			/// Get the newest timestamp of the data sets, extrapolated to the current time.
			async getTimestamp() {
				if (this.getTimestampCache === null) {
					const timestampBefore = timestampUs();
					const timestampNewest = await this.fetchTimestamp();
					const timestampAfter = timestampUs();

					this.getTimestampCache = {
						client: (timestampAfter + timestampBefore) / 2,
						server: timestampNewest ?? null,
					};
				}

				if (this.getTimestampCache.server === null) {
					return null;
				}
				const elapsedTime = timestampUs() - this.getTimestampCache.client;
				return this.getTimestampCache.server + elapsedTime;
			},
			// Gather all inputs to gather from the list of dashboards.
			inputsKeysFromDashboards(dashboards) {
				return [
					...new Set(
						dashboards
							.map((dashboard) => {
								return Object.keys(dashboard.inputs);
							})
							.flat(),
					),
				];
			},
			dashboardClass(dashboard) {
				return {
					"dashboard-component": true,
					["dashboard-component-" + (dashboard.size || "medium")]: true,
				};
			},
			/// Resolve the component responsible for rendering a given dashboard.
			viewComponent(dashboard) {
				switch (dashboard.type) {
					case "linear":
						return ViewGraph;
					case "bar":
						return ViewGraph;
					case "image":
						return ViewImage;
					case "log":
						return ViewLog;
				}
				return null;
			},
			/// Synchronize the crosshair across all views.
			onHover(timestamp) {
				this.hoverTimestamp = timestamp;
			},
			async fetchDashboards() {
				await this.handleSubmit(
					async () => {
						const result = await this.requestBackend(this.dashboardEndpoint, {
							method: "get",
							expect: "json",
						});

						// Update the input name for the inputs of the dashboard.
						for (const dashboard of result.dashboards) {
							const inputs = Object.entries(dashboard.inputs).map(([path, options]) => [
								path,
								options,
								Utils.pathToKey(path),
							]);
							const commonPrefixLength = arrayFindCommonPrefix(...inputs.map(([_1, _2, key]) => key)).length;
							dashboard.inputs = Object.fromEntries(
								inputs.map(([path, options, key]) => {
									options = Object.assign(
										{
											name: inputs.length == 1 ? key.at(-1) : key.slice(commonPrefixLength).join("."),
										},
										options,
									);
									return [path, options];
								}),
							);
						}
						this.dashboards = result.dashboards;
					},
					{ updateLoading: false },
				);
			},
			/// Fetch the newest timestamp available across all dashboard inputs.
			async fetchTimestamp() {
				return await this.handleSubmit(
					async () => {
						// Make requests as chunks.
						const includes = this.inputsKeysFromDashboards(this.dashboards);
						const promises = [];
						while (includes.length) {
							const chunk = includes.splice(0, 100);
							const query = {
								include: chunk.join(","),
								metadata: 1,
								count: 1,
							};
							promises.push(
								this.requestBackend(this.endpoint, {
									method: "get",
									query: query,
									expect: "json",
								}),
							);
						}
						const results = await Promise.all(promises);

						// Retrieve the newest timestamp from the data itself.
						let timestampNewest = null;
						for (const result of results) {
							for (const [_key, values] of result.data) {
								for (const [timestamp] of values) {
									timestampNewest = timestampNewest === null ? timestamp : Math.max(timestampNewest, timestamp);
								}
							}
						}
						return timestampNewest;
					},
					{ updateLoading: false },
				);
			},
		},
	};
</script>

<style lang="scss" scoped>
	@use "@/nodejs/styles/default/css/form/config.scss" as *;

	.tags {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		gap: 6px;
		padding: 4px 0;

		.tag {
			@extend %clickable;
			@extend %actioner-reset;

			color: $actionerTextColor;
			background-color: $actionerBgColor;
			border-radius: 10px;

			&.active {
				color: $fieldSpecialTextColor;
				background-color: $fieldSpecialBgColor;
			}
		}
	}

	.timeline {
		padding: 4px 0;
	}

	.components {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		container-type: inline-size;

		.dashboard-component-title {
			width: 100%;
			height: 30px;
			line-height: 30px;
			font-size: 20px;
			margin: 0;
			text-align: center;
			text-overflow: ellipsis;
			overflow: hidden;
			white-space: nowrap;
		}

		.dashboard-component-graph,
		.dashboard-component-unsupported,
		.dashboard-component-loading {
			width: 100%;
			height: calc(100% - 30px);
		}

		.dashboard-component-small {
			width: 100%;
			height: 150px;
		}

		.dashboard-component-medium {
			width: 100%;
			height: 300px;
		}

		.dashboard-component-large {
			width: 100%;
			height: 600px;
		}

		@container (width >= 400px) {
			.dashboard-component-small {
				width: 50%;
			}
		}

		@container (width >= 800px) {
			.dashboard-component-small {
				width: 25%;
			}
			.dashboard-component-medium {
				width: 50%;
			}
		}
	}
</style>
