import { focusVisibleRing } from '@arcade/lib-ui/styles/focus.css';
import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { css } from '@linaria/core';

export const grid = css`
	display: grid;
	grid-template-columns: repeat(var(--grid-cols, 5), minmax(0, 1fr));
	grid-template-rows: repeat(var(--grid-rows, 5), minmax(0, 1fr));
	gap: 0.25rem;
	width: min(100%, calc(70dvh * var(--grid-cols, 5) / var(--grid-rows, 5)), 35rem);
	aspect-ratio: var(--grid-cols, 5) / var(--grid-rows, 5);
	margin-inline: auto;
	background: ${themeColor('surface')};
	padding: 0.25rem;
	border-radius: var(--radius-lg);
	border: 1px solid ${themeColor('container-2')};
	box-shadow: inset 0 0.125rem 0.375rem oklch(from ${themeColor('text-1')} l c h / 0.2);
	user-select: none;
	touch-action: manipulation;

	&[data-dense='true'] {
		gap: 0.125rem;
	}

	&[data-wrap='true'] {
		/* Non-color toroidal border cue: dashed outer boundary */
		border: 2px dashed ${themeColor('accent')};
		box-shadow: inset 0 0 0.5rem oklch(from ${themeColor('accent')} l c h / 0.2);
	}

	@media (forced-colors: active) {
		background: Canvas;
		border: 2px solid ButtonBorder;
		box-shadow: none;

		&[data-wrap='true'] {
			border: 2px dashed Highlight;
		}
	}
`;

export const row = css`
	display: contents;
`;

export const tileButton = css`
	position: relative;
	display: block;
	width: 100%;
	height: 100%;
	padding: 0;
	margin: 0;
	border: 1px solid ${themeColor('container-2')};
	border-radius: var(--radius-md);
	background: ${themeColor('container-1')};
	cursor: pointer;
	outline: none;
	transition: background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;

	&:hover:not(:disabled) {
		background: ${themeColor('container-2')};
		border-color: ${themeColor('accent')};
	}

	${focusVisibleRing}

	&:focus-visible {
		z-index: 2;
	}

	&[data-locked='true'] {
		cursor: default;
		background: ${themeColor('surface')};
		border-color: ${themeColor('container-2')};
	}

	&[data-root='true'] {
		box-shadow: 0 0 0.5rem oklch(from ${themeColor('accent')} l c h / 0.4);
	}

	&:disabled {
		cursor: not-allowed;
		opacity: 0.85;
	}

	@media (forced-colors: active) {
		background: Canvas;
		color: CanvasText;
		border: 1px solid ButtonBorder;

		&:hover:not(:disabled) {
			background: Canvas;
			border-color: Highlight;
		}

		&:focus-visible {
			outline: 3px solid Highlight;
			outline-offset: -2px;
		}

		&[data-locked='true'] {
			background: Canvas;
			border: 2px dashed ButtonBorder;
		}

		&[data-root='true'] {
			border: 2px solid Highlight;
			box-shadow: none;
		}

		&:disabled {
			opacity: 1;
			color: GrayText;
			border-color: GrayText;
		}
	}
`;

export const tileGraphic = css`
	width: 100%;
	height: 100%;
	display: block;
	transform: rotate(var(--tile-angle, 0deg));
	transition: transform 0.15s cubic-bezier(0.4, 0, 0.2, 1);
	pointer-events: none;
`;

export const counterRotate = css`
	transform-origin: 50% 50%;
	transform: rotate(calc(-1 * var(--tile-angle, 0deg)));
	transition: transform 0.15s cubic-bezier(0.4, 0, 0.2, 1);
`;

export const cableTrack = css`
	stroke: ${themeColor('container-2')};
	stroke-width: 18;
	stroke-linecap: round;

	&[data-energized='true'] {
		stroke: color-mix(in oklch, ${themeColor('accent')} 30%, ${themeColor('surface')});
	}

	@media (forced-colors: active) {
		stroke: Canvas;

		&[data-energized='true'] {
			stroke: Canvas;
		}
	}
`;

export const cableCore = css`
	/* Non-color energized cue: thinner dashed track when unpowered vs. solid thick core when energized */
	stroke: ${themeColor('text-3')};
	stroke-width: 6;
	stroke-linecap: butt;
	stroke-dasharray: 8 6;

	&[data-energized='true'] {
		stroke: ${themeColor('accent')};
		stroke-width: 10;
		stroke-linecap: round;
		stroke-dasharray: none;
	}

	@media (forced-colors: active) {
		stroke: GrayText;

		&[data-energized='true'] {
			stroke: Highlight;
		}
	}
`;

export const nodeBody = css`
	fill: ${themeColor('surface')};
	stroke: ${themeColor('container-2')};

	&[data-energized='true'] {
		stroke: ${themeColor('accent')};
	}

	@media (forced-colors: active) {
		fill: Canvas;
		stroke: CanvasText;

		&[data-energized='true'] {
			stroke: Highlight;
		}
	}
`;

export const serverBayLine = css`
	stroke: ${themeColor('text-3')};
	stroke-width: 3;
	stroke-linecap: round;

	&[data-energized='true'] {
		stroke: ${themeColor('accent')};
	}

	@media (forced-colors: active) {
		stroke: CanvasText;

		&[data-energized='true'] {
			stroke: Highlight;
		}
	}
`;

export const serverLed = css`
	fill: ${themeColor('text-3')};

	&[data-energized='true'][data-led='success'] {
		fill: ${themeColor('status-success')};
	}

	&[data-energized='true'][data-led='accent'] {
		fill: ${themeColor('accent')};
	}

	&[data-energized='true'][data-led='warning'] {
		fill: ${themeColor('status-warning')};
	}

	@media (forced-colors: active) {
		fill: GrayText;

		&[data-energized='true'] {
			fill: Highlight;
		}
	}
`;

export const terminalScreen = css`
	fill: oklch(from ${themeColor('container-2')} l c h / 0.4);

	&[data-energized='true'] {
		fill: oklch(from ${themeColor('accent')} l c h / 0.25);
	}

	@media (forced-colors: active) {
		fill: Canvas;
		stroke: CanvasText;
		stroke-width: 1.5;

		&[data-energized='true'] {
			fill: Highlight;
			stroke: Highlight;
		}
	}
`;

export const terminalStand = css`
	stroke: ${themeColor('text-3')};
	stroke-width: 4;

	&[data-energized='true'] {
		stroke: ${themeColor('accent')};
	}

	@media (forced-colors: active) {
		stroke: CanvasText;

		&[data-energized='true'] {
			stroke: Highlight;
		}
	}
`;

export const junctionNode = css`
	/* Hollow ring when unpowered vs. solid filled hub when energized */
	fill: ${themeColor('surface')};
	stroke: ${themeColor('text-3')};
	stroke-width: 3;

	&[data-energized='true'] {
		fill: ${themeColor('accent')};
		stroke: color-mix(in oklch, ${themeColor('accent')} 30%, ${themeColor('surface')});
	}

	@media (forced-colors: active) {
		fill: Canvas;
		stroke: GrayText;

		&[data-energized='true'] {
			fill: Highlight;
			stroke: Highlight;
		}
	}
`;

export const lockBadge = css`
	position: absolute;
	top: 0.125rem;
	right: 0.125rem;
	width: 0.875rem;
	height: 0.875rem;
	color: ${themeColor('text-3')};
	pointer-events: none;
	opacity: 0.8;
	z-index: 1;

	@media (forced-colors: active) {
		color: CanvasText;
		opacity: 1;
	}
`;

export const wrapOverlay = css`
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	pointer-events: none;
	z-index: 1;
`;

export const wrapChevron = css`
	/* Non-color wrap port cue: hollow chevron when open/unmatched vs. filled chevron when wrapped across edge */
	fill: ${themeColor('surface')};
	stroke: ${themeColor('text-2')};
	stroke-width: 3;
	stroke-linejoin: round;

	&[data-connected='true'] {
		fill: ${themeColor('text-2')};
		stroke: ${themeColor('surface')};
		stroke-width: 2;
	}

	&[data-connected='true'][data-energized='true'] {
		fill: ${themeColor('accent')};
		stroke: ${themeColor('surface')};
		stroke-width: 2;
	}

	@media (forced-colors: active) {
		fill: Canvas;
		stroke: CanvasText;

		&[data-connected='true'] {
			fill: CanvasText;
			stroke: Canvas;
		}

		&[data-connected='true'][data-energized='true'] {
			fill: Highlight;
			stroke: Canvas;
		}
	}
`;
