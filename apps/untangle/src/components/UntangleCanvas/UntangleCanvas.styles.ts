import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const CanvasContainer = styled.div`
	position: relative;
	width: 100%;
	max-width: 42.5rem;
	aspect-ratio: 1 / 1;
	margin: 0 auto;
	background: ${themeColor('surface')};
	border: 1px solid ${themeColor('container-2')};
	border-radius: var(--radius-lg);
	overflow: hidden;
	touch-action: none;
	user-select: none;

	@media (forced-colors: active) {
		background: Canvas;
		border: 2px solid ButtonBorder;
	}
`;

export const BoardSvg = styled.svg`
	display: block;
	width: 100%;
	height: 100%;
	touch-action: none;
`;

export const EdgeLine = styled.line`
	stroke-linecap: round;
	transition: stroke 120ms ease, opacity 120ms ease;
	pointer-events: none;
	stroke: ${themeColor('status-success')};
	stroke-width: 3.5;
	stroke-dasharray: none;
	opacity: 0.78;

	&[data-connected='true'] {
		stroke: ${themeColor('accent')};
		stroke-width: 5;
		opacity: 1;
	}

	&[data-intersecting='true'] {
		stroke: ${themeColor('status-danger')};
		stroke-width: 4.5;
		stroke-dasharray: 10 6;
		opacity: 0.92;
	}

	&[data-intersecting='true'][data-connected='true'] {
		stroke: ${themeColor('status-danger')};
		stroke-width: 5.5;
		stroke-dasharray: 10 6;
		opacity: 1;
	}

	@media (forced-colors: active) {
		stroke: CanvasText;
		opacity: 1;

		&[data-connected='true'] {
			stroke: Highlight;
			stroke-width: 5;
		}

		&[data-intersecting='true'] {
			stroke: Mark;
			stroke-width: 4.5;
			stroke-dasharray: 10 6;
		}

		&[data-intersecting='true'][data-connected='true'] {
			stroke: Mark;
			stroke-width: 5.5;
			stroke-dasharray: 10 6;
		}
	}
`;

export const VertexGroup = styled.g`
	cursor: grab;
	outline: none;
	touch-action: none;

	&[data-disabled='true'] {
		cursor: default;
	}

	&[data-dragging='true'] {
		cursor: grabbing;
	}

	&:focus-visible > circle[data-focus-ring='true'] {
		opacity: 1;
	}
`;

export const HitCircle = styled.circle`
	fill: transparent;
	pointer-events: all;
`;

export const FocusRing = styled.circle`
	fill: none;
	stroke: ${themeColor('accent')};
	stroke-width: 4;
	stroke-dasharray: 6 4;
	opacity: 0;
	pointer-events: none;
	transition: opacity 120ms ease;

	&[data-visible='true'] {
		opacity: 1;
	}

	@media (forced-colors: active) {
		stroke: Highlight;
		stroke-width: 5;
	}
`;

export const VertexCircle = styled.circle`
	fill: oklch(from ${themeColor('status-success')} calc(l - 0.15) c h);
	stroke: ${themeColor('status-success')};
	stroke-width: 4;
	stroke-dasharray: none;
	transition: fill 120ms ease, stroke 120ms ease, transform 120ms ease;

	/* Non-color crossing cue: thicker dashed ring around vertices with intersecting edges */
	&[data-has-crossings='true'] {
		fill: oklch(from ${themeColor('status-danger')} calc(l - 0.15) c h);
		stroke: ${themeColor('text-1')};
		stroke-width: 5.5;
		stroke-dasharray: 6 4;
	}

	&[data-selected='true'],
	&[data-dragging='true'] {
		fill: ${themeColor('accent')};
		stroke: ${themeColor('accent-contrast')};
		stroke-width: 5;
		stroke-dasharray: none;
	}

	@media (forced-colors: active) {
		fill: Canvas;
		stroke: CanvasText;
		stroke-width: 4;
		stroke-dasharray: none;

		&[data-has-crossings='true'] {
			fill: Canvas;
			stroke: Mark;
			stroke-width: 5.5;
			stroke-dasharray: 6 4;
		}

		&[data-selected='true'],
		&[data-dragging='true'] {
			fill: Canvas;
			stroke: Highlight;
			stroke-width: 6;
			stroke-dasharray: none;
		}
	}
`;

export const VertexLabel = styled.text`
	fill: oklch(from ${themeColor('status-success')} 0.99 0 h);
	font-size: 1.625rem;
	font-weight: 800;
	font-variant-numeric: tabular-nums;
	text-anchor: middle;
	dominant-baseline: central;
	pointer-events: none;
	user-select: none;

	&[data-active='true'] {
		fill: ${themeColor('accent-contrast')};
	}

	@media (forced-colors: active) {
		fill: CanvasText;

		&[data-active='true'] {
			fill: CanvasText;
		}
	}
`;
