<template>
	<div class="timeline-slider" :class="{ dragging: dragging }">
		<div class="timeline-slider-header">
			<span class="timeline-slider-current" :class="{ live: live }" :style="cursorStyle">
				<span v-if="live" class="timeline-slider-live-dot"></span>{{ currentLabel }}
			</span>
		</div>
		<div
			ref="track"
			class="timeline-slider-track"
			@pointerdown="onPointerDown"
			@pointermove="onPointerMove"
			@pointerup="onPointerUp"
			@pointercancel="onPointerCancel"
		>
			<div v-if="displaySelection" class="timeline-slider-selection" :style="selectionStyle"></div>
			<div v-if="!dragSelection" class="timeline-slider-cursor" :style="cursorStyle"></div>
		</div>
		<div class="timeline-slider-range">
			<span>{{ startLabel }}</span>
			<span>{{ endLabel }}</span>
		</div>
	</div>
</template>

<script>
	export default {
		props: {
			modelValue: { type: Number, default: 0 },
			startLabel: { type: String, default: "" },
			endLabel: { type: String, default: "" },
			currentLabel: { type: String, default: "" },
			live: { type: Boolean, default: false },
			selection: { type: Array, default: null },
		},
		emits: ["update:modelValue", "select"],
		data: function () {
			return {
				dragging: false,
				dragStart: null,
				dragSelection: null,
			};
		},
		computed: {
			clampedValue() {
				const value = Number(this.modelValue);
				return Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : 0;
			},
			cursorStyle() {
				const percent = this.clampedValue * 100;
				return { left: percent + "%", transform: `translateX(-${percent}%)` };
			},
			displaySelection() {
				return this.dragSelection ?? this.selection;
			},
			selectionStyle() {
				if (!this.displaySelection) {
					return {};
				}
				const [start, end] = this.displaySelection;
				return { left: start * 100 + "%", width: (end - start) * 100 + "%" };
			},
		},
		methods: {
			ratioFromEvent(event) {
				const rect = this.$refs.track.getBoundingClientRect();
				if (rect.width <= 0) {
					return 0;
				}
				return Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
			},
			emitValue(value) {
				this.$emit("update:modelValue", Math.min(Math.max(value, 0), 1));
			},
			selectionRange() {
				return [
					Math.min(this.dragSelection[0], this.dragSelection[1]),
					Math.max(this.dragSelection[0], this.dragSelection[1]),
				];
			},
			resetDrag(event) {
				this.dragging = false;
				this.dragStart = null;
				this.dragSelection = null;
				if (event && this.$refs.track.hasPointerCapture(event.pointerId)) {
					this.$refs.track.releasePointerCapture(event.pointerId);
				}
			},
			onPointerDown(event) {
				if (event.button !== 0) {
					return;
				}
				this.dragging = true;
				this.dragStart = { x: event.clientX, ratio: this.ratioFromEvent(event) };
				this.dragSelection = null;
				this.$refs.track.setPointerCapture(event.pointerId);
			},
			onPointerMove(event) {
				if (!this.dragging) {
					return;
				}
				const ratio = this.ratioFromEvent(event);
				if (!this.dragSelection) {
					if (Math.abs(event.clientX - this.dragStart.x) < 4) {
						return;
					}
					this.dragSelection = [this.dragStart.ratio, ratio];
				} else {
					this.dragSelection[1] = ratio;
				}
			},
			onPointerUp(event) {
				if (!this.dragging) {
					return;
				}
				const ratio = this.ratioFromEvent(event);
				if (this.dragSelection) {
					this.dragSelection[1] = ratio;
				}
				const selection = this.dragSelection ? this.selectionRange() : null;
				this.resetDrag(event);
				if (selection) {
					const [start, end] = selection;
					if (end >= 0.98 && end - start <= 0.05) {
						this.$emit("select", null);
					} else if (end > start) {
						this.$emit("select", selection);
					}
				} else {
					this.emitValue(ratio);
				}
			},
			onPointerCancel(event) {
				if (!this.dragging) {
					return;
				}
				this.resetDrag(event);
			},
		},
	};
</script>

<style lang="scss" scoped>
	@use "@/nodejs/styles/default/css/form/config.scss" as *;

	.timeline-slider {
		width: 100%;
		box-sizing: border-box;
		user-select: none;

		.timeline-slider-header {
			position: relative;
			height: 18px;
			line-height: 18px;
			font-size: 12px;
		}

		.timeline-slider-current {
			position: absolute;
			top: 0;
			white-space: nowrap;
			color: $bzdGraphColorGray;
			font-variant-numeric: tabular-nums;
			pointer-events: none;

			&.live {
				color: $bzdGraphColorGreen;
			}
		}

		.timeline-slider-live-dot {
			display: inline-block;
			width: 6px;
			height: 6px;
			margin-right: 4px;
			border-radius: 50%;
			background-color: $bzdGraphColorGreen;
			vertical-align: middle;
		}

		.timeline-slider-track {
			position: relative;
			width: 100%;
			height: 32px;
			box-sizing: border-box;
			cursor: pointer;
			background-color: rgba($bzdGraphColorGray, 15%);
			background-image: repeating-linear-gradient(
				to right,
				transparent 0,
				transparent calc(25% - 1px),
				rgba($bzdGraphColorGray, 25%) calc(25% - 1px),
				rgba($bzdGraphColorGray, 25%) 25%
			);
			border: 1px solid $fieldBorderColor;
			border-radius: 2px;
			overflow: hidden;
			opacity: 0.5;
			transition: opacity 0.2s;
			touch-action: none;

			.timeline-slider-cursor {
				position: absolute;
				top: 0;
				bottom: 0;
				width: 2px;
				background-color: $bzdGraphColorGray;
				pointer-events: none;
			}

			.timeline-slider-selection {
				position: absolute;
				top: 0;
				bottom: 0;
				box-sizing: border-box;
				background-color: rgba($fieldSpecialBgColor, 25%);
				border-left: 2px solid $fieldSpecialBgColor;
				border-right: 2px solid $fieldSpecialBgColor;
				pointer-events: none;
			}
		}

		.timeline-slider-range {
			display: flex;
			justify-content: space-between;
			gap: 8px;
			margin-top: 2px;
			font-size: 11px;
			line-height: 14px;
			color: $bzdGraphColorGray;
			font-variant-numeric: tabular-nums;

			span {
				white-space: nowrap;
			}
		}

		&:hover .timeline-slider-track,
		&.dragging .timeline-slider-track {
			opacity: 1;
		}

		&:hover .timeline-slider-cursor,
		&.dragging .timeline-slider-cursor {
			background-color: $fieldSpecialBgColor;
		}

		&:hover .timeline-slider-current,
		&.dragging .timeline-slider-current {
			color: $fieldSpecialBgColor;
		}
	}
</style>
