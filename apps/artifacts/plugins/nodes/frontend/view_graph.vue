<template>
	<div class="graph-container" v-loading="loading">
		<canvas ref="graph"></canvas>
	</div>
</template>

<script>
	import Chart from "chart.js/auto";
	import "chartjs-adapter-date-fns";
	import Base from "#bzd/apps/artifacts/plugins/base.vue";
	import Component from "#bzd/nodejs/vue/components/layout/component.vue";
	import DirectiveLoading from "#bzd/nodejs/vue/directives/loading.js";
	import TimeseriesCollection from "#bzd/apps/artifacts/plugins/nodes/frontend/timeseries_collection.js";
	import Utils from "#bzd/apps/artifacts/common/utils.js";
	import { UCUMToString } from "#bzd/nodejs/utils/to_string.js";
	import ExceptionFactory from "#bzd/nodejs/core/exception.js";
	import Colors from "#bzd/nodejs/styles/default/css/colors.module.scss";

	const Exception = ExceptionFactory("apps", "plugin", "nodes");

	const crosshairDash = [4, 4];

	export default {
		mixins: [Base, Component],
		directives: {
			loading: DirectiveLoading,
		},
		props: {
			options: { mandatory: true, type: Object },
			endpoint: { mandatory: true, type: String },
			timeRange: { mandatory: true, type: Array },
			live: { type: Boolean, default: true },
			configuration: { type: Object, default: () => ({}) },
			hoverTimestamp: { type: Number, default: null },
		},
		emits: ["fetch", "timestamp", "update:configuration", "hover"],
		data: function () {
			// It's important to make sure chart is not reactive.
			// see: https://github.com/chartjs/Chart.js/issues/8970
			this.chart = null;
			return {
				collection: new TimeseriesCollection(),
				fetching: false,
				requestId: 0,
				liveTimer: null,
				refreshPeriodMs: 3000,
			};
		},
		watch: {
			datasets() {
				if (this.chart) {
					this.chart.data.datasets = this.datasets;
					this.chart.update("none"); // "none" suppress animation.
				}
			},
			timeRange() {
				this.applyTimeRange();
			},
			windowKey() {
				this.reload();
			},
			hoverTimestamp() {
				if (this.chart) {
					this.chart.draw();
				}
			},
		},
		async mounted() {
			this.chart = new Chart(
				this.$refs.graph,
				this.adaptConfig({
					plugins: [this.crosshairPlugin()],
					data: {
						datasets: [],
					},
					options: {
						responsive: true,
						maintainAspectRatio: false,
						onClick: (event, _activeElements, chart) => {
							const value = chart.scales.x.getValueForPixel(event.x);
							if (typeof value === "number" && !Number.isNaN(value)) {
								this.$emit("hover", value * 1000);
							}
						},
						elements: {
							point: {
								radius: 1,
							},
							line: {
								borderWidth: 2,
							},
						},
						plugins: {
							title: {
								display: false,
							},
							tooltip: {
								mode: "index", // Show tooltip for all datasets at that index
								intersect: false, // Tooltip appears even if not directly hovering a point
								callbacks: {
									label: (item) => {
										const label = item.dataset.label || "";
										const formatted = this.options.unit ? UCUMToString(item.parsed.y, this.options.unit) : undefined;
										if (formatted) {
											return label + ": " + formatted + " (" + item.formattedValue + ")";
										}
										return label + ": " + item.formattedValue;
									},
								},
							},
							legend: {
								maxHeight: 30, // Hides if the legend takes 2 lines, this avoids shrinking the actual graph
								labels: {
									// Creates small round labels
									boxWidth: 12,
									boxHeight: 12,
									useBorderRadius: true,
									borderRadius: 6,
									font: {
										size: 12,
									},
								},
							},
						},
						scales: {
							x: {
								type: "time",
								title: {
									display: true,
									text: "Time",
								},
								ticks: {
									maxRotation: 0,
									minRotation: 0,
								},
							},
							y: {
								suggestedMin: this.options.softMin,
								suggestedMax: this.options.softMax,
								ticks: {
									callback: (value, index, ticks) => {
										return this.options.unit ? UCUMToString(value, this.options.unit, value) : value;
									},
								},
							},
						},
					},
				}),
			);
			this.applyTimeRange();
			await this.reload();
		},
		beforeUnmount() {
			this.requestId++;
			clearInterval(this.liveTimer);
			this.collection.close();
			if (this.chart) {
				this.chart.destroy();
				this.chart = null;
			}
		},
		computed: {
			windowKey() {
				if (!this.timeRange) {
					return null;
				}
				if (this.live) {
					return "live:" + (this.timeRange[1] - this.timeRange[0]);
				}
				return "fixed:" + this.timeRange[0] + ":" + this.timeRange[1];
			},
			graphType() {
				return this.options.type;
			},
			datasets() {
				return Object.entries(this.collection.data)
					.map(([name, input]) => {
						const label = this.options.inputs?.[name]?.name ?? name;
						if (input.length > 0 && Array.isArray(input[0][1])) {
							const zippedData = input[0][1].map((_, index) => input.map(([t, v]) => ({ x: t / 1000, y: v[index] })));
							return zippedData.map((data, index) =>
								this.adaptDataset({
									label: label + "[" + index + "]",
									data: data,
									spanGaps: false,
								}),
							);
						}
						return [
							this.adaptDataset({
								label: label,
								data: input.map(([t, v]) => ({ x: t / 1000, y: v })),
								spanGaps: false,
							}),
						];
					})
					.flat();
			},
		},
		methods: {
			/// Load a fresh snapshot of the current time range.
			async reload() {
				const requestId = ++this.requestId;
				this.fetching = true;
				try {
					const timeRange = [...this.timeRange];
					const periodUs = timeRange[1] - timeRange[0];
					const width = Math.max(this.$el.clientWidth, 1);
					const count = Math.max(Math.round(width / 2), 100);
					const refreshPeriodMs = Math.max(Math.round(periodUs / 1000 / width), 3000);
					this.refreshPeriodMs = refreshPeriodMs;
					const data = await this.fetchData({ before: timeRange[1], after: timeRange[0], count: count }, true);
					if (requestId !== this.requestId) {
						return;
					}
					this.collection.reset({ periodLimit: periodUs });
					this.collection.add(data);
					this.applyTimeRange();
					this.emitTimestamp();
					this.updateLiveTimer();
				} finally {
					if (requestId === this.requestId) {
						this.fetching = false;
					}
				}
			},
			/// Start or stop polling for new data based on the live mode.
			updateLiveTimer() {
				clearInterval(this.liveTimer);
				this.liveTimer = null;
				if (this.live) {
					this.liveTimer = setInterval(() => {
						this.fetchLatest();
					}, this.refreshPeriodMs);
				}
			},
			/// Fetch new data since the newest sample, in live mode.
			async fetchLatest() {
				if (!this.live || this.fetching) {
					return;
				}
				const [, timestampNewest] = this.collection.timeRange;
				if (timestampNewest === null) {
					return;
				}
				const requestId = this.requestId;
				this.fetching = true;
				try {
					const data = await this.fetchData({ after: timestampNewest, count: 100, sampling: "newest" });
					if (!this.live || requestId !== this.requestId) {
						return;
					}
					this.collection.add(data);
					this.applyTimeRange();
					this.emitTimestamp();
				} finally {
					if (requestId === this.requestId) {
						this.fetching = false;
					}
				}
			},
			async fetchData({ count, before = null, after = null, sampling = null }, updateLoading = false) {
				this.$emit("fetch", this.refreshPeriodMs);
				return await this.handleSubmit(
					async () => {
						const query = Object.fromEntries(
							Object.entries({
								include: Object.keys(this.options.inputs).join(","),
								metadata: 1,
								count: count,
								before: before,
								after: after,
								sampling: sampling,
							}).filter(([_, value]) => value !== null),
						);
						const result = await this.requestBackend(this.endpoint, {
							method: "get",
							query: query,
							expect: "json",
						});
						return Object.fromEntries(result.data.map(([key, data]) => [Utils.keyToPath(key), data]));
					},
					{ updateLoading: updateLoading },
				);
			},
			emitTimestamp() {
				const [, timestampNewest] = this.collection.timeRange;
				if (timestampNewest !== null) {
					this.$emit("timestamp", timestampNewest);
				}
			},
			adaptDataset(dataset) {
				switch (this.graphType) {
					case "bar":
						return Object.assign(dataset, {
							barThickness: 5,
						});
				}
				return dataset;
			},
			adaptConfig(config) {
				switch (this.graphType) {
					case "linear":
						return Object.assign(config, {
							type: "line",
						});
					case "bar":
						return Object.assign(config, {
							type: "bar",
						});
					default:
						Exception.unreachable("Unsupported graph type: '{}'.", this.graphType);
				}
			},
			applyTimeRange() {
				if (!this.chart || !this.timeRange) {
					return;
				}
				// In live mode, include newly fetched samples until the next time range update.
				// In fixed mode the snapshot is already bounded to the selected range.
				const [, timestampNewest] = this.collection.timeRange;
				const timestampMax =
					timestampNewest === null ? this.timeRange[1] : Math.max(this.timeRange[1], timestampNewest);
				this.chart.options.scales.x.min = this.timeRange[0] / 1000;
				this.chart.options.scales.x.max = timestampMax / 1000;
				this.chart.update("none"); // "none" suppress animation.
			},
			/// Draw a vertical line at the synchronized timestamp on the chart.
			crosshairPlugin() {
				const component = this;
				return {
					id: "crosshair",
					afterDatasetsDraw(chart) {
						const timestamp = component.hoverTimestamp;
						if (timestamp === null || timestamp === undefined) {
							return;
						}
						const { left, right, top, bottom } = chart.chartArea;
						const pixel = chart.scales.x.getPixelForValue(timestamp / 1000);
						if (pixel < left || pixel > right) {
							return;
						}
						const { ctx } = chart;
						ctx.save();
						ctx.beginPath();
						ctx.setLineDash(crosshairDash);
						ctx.lineWidth = 1;
						ctx.strokeStyle = Colors.gray;
						ctx.moveTo(pixel, top);
						ctx.lineTo(pixel, bottom);
						ctx.stroke();
						ctx.restore();
					},
				};
			},
		},
	};
</script>

<style lang="scss" scoped></style>
