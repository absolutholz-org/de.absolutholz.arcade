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
	stroke: ${themeColor('rainbow-3')};
	stroke-width: 3.5;
	stroke-dasharray: none;
	opacity: 0.85;

	&[data-dense='true'] {
		stroke-width: 2.6;
	}

	/* Layer B (PCB bottom trace): distinct rainbow color + wider base for double-rail cutout */
	&[data-layer='1'] {
		stroke: ${themeColor('rainbow-2')};
		stroke-width: 7.5;
		opacity: 0.9;
	}

	&[data-layer='1'][data-dense='true'] {
		stroke-width: 6;
	}

	&[data-connected='true'] {
		stroke: ${themeColor('accent')};
		stroke-width: 5;
		opacity: 1;
	}

	&[data-layer='1'][data-connected='true'] {
		stroke: ${themeColor('accent-secondary')};
		stroke-width: 8.5;
		opacity: 1;
	}

	/* Intersecting Layer A: coral-red dashed */
	&[data-intersecting='true'] {
		stroke: ${themeColor('rainbow-1')};
		stroke-width: 4.5;
		stroke-dasharray: 10 6;
		opacity: 0.95;
	}

	/* Intersecting Layer B: purple double-rail dashed so layers remain distinct */
	&[data-layer='1'][data-intersecting='true'] {
		stroke: ${themeColor('rainbow-5')};
		stroke-width: 8;
		stroke-dasharray: 12 6;
		opacity: 0.95;
	}

	&[data-intersecting='true'][data-connected='true'] {
		stroke: ${themeColor('rainbow-1')};
		stroke-width: 5.5;
		stroke-dasharray: 10 6;
		opacity: 1;
	}

	&[data-layer='1'][data-intersecting='true'][data-connected='true'] {
		stroke: ${themeColor('rainbow-5')};
		stroke-width: 9;
		stroke-dasharray: 12 6;
		opacity: 1;
	}

	@media (forced-colors: active) {
		stroke: CanvasText;
		opacity: 1;

		&[data-connected='true'] {
			stroke: Highlight;
			stroke-width: 5;
		}

		&[data-layer='1'][data-connected='true'] {
			stroke: Highlight;
			stroke-width: 8.5;
		}

		&[data-intersecting='true'] {
			stroke: Mark;
			stroke-width: 4.5;
			stroke-dasharray: 10 6;
		}

		&[data-layer='1'][data-intersecting='true'] {
			stroke: Mark;
			stroke-width: 8;
			stroke-dasharray: 12 6;
		}

		&[data-intersecting='true'][data-connected='true'] {
			stroke: Mark;
			stroke-width: 5.5;
			stroke-dasharray: 10 6;
		}

		&[data-layer='1'][data-intersecting='true'][data-connected='true'] {
			stroke: Mark;
			stroke-width: 9;
			stroke-dasharray: 12 6;
		}
	}
`;

/* Inner cutout line giving Layer B edges a non-color double-rail PCB appearance */
export const EdgeRailCutout = styled.line`
	stroke-linecap: round;
	pointer-events: none;
	stroke: ${themeColor('surface')};
	stroke-width: 2.8;

	&[data-dense='true'] {
		stroke-width: 2;
	}

	@media (forced-colors: active) {
		stroke: Canvas;
	}
`;

export const VertexGroup = styled.g`
	cursor: grab;
	outline: none;
	touch-action: none;

	&[data-disabled='true'] {
		cursor: default;
	}

	&[data-pinned='true'] {
		cursor: not-allowed;
	}

	&[data-dragging='true'] {
		cursor: grabbing;
	}

	&:focus-visible > circle[data-focus-ring='true'] {
		opacity: 1;
	}
`;

export const PinnedAnchorFrame = styled.rect`
	fill: none;
	stroke: ${themeColor('text-1')};
	stroke-width: 3.5;
	pointer-events: none;

	&[data-dense='true'] {
		stroke-width: 2.5;
	}

	@media (forced-colors: active) {
		stroke: CanvasText;
		stroke-width: 3.5;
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
	fill: ${themeColor('rainbow-3')};
	stroke: oklch(from ${themeColor('rainbow-3')} calc(l - 0.14) c h);
	stroke-width: 4;
	stroke-dasharray: none;
	transition: fill 120ms ease, stroke 120ms ease, transform 120ms ease;

	&[data-pinned='true'] {
		fill: ${themeColor('container-2')};
		stroke: ${themeColor('text-1')};
		stroke-width: 4.5;
	}

	/* Non-color crossing cue: thicker dashed ring around vertices with intersecting edges */
	&[data-has-crossings='true'] {
		fill: ${themeColor('rainbow-1')};
		stroke: ${themeColor('text-1')};
		stroke-width: 5;
		stroke-dasharray: 6 4;
	}

	&[data-pinned='true'][data-has-crossings='true'] {
		fill: ${themeColor('rainbow-7')};
		stroke: ${themeColor('text-1')};
		stroke-width: 5;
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
	fill: oklch(from ${themeColor('rainbow-3')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
	font-size: 1.625rem;
	font-weight: 800;
	font-variant-numeric: tabular-nums;
	text-anchor: middle;
	dominant-baseline: central;
	pointer-events: none;
	user-select: none;

	&[data-size='md'] {
		font-size: 1.375rem;
	}

	&[data-size='sm'] {
		font-size: 1.125rem;
	}

	&[data-size='xs'] {
		font-size: 0.9375rem;
	}

	&[data-pinned='true'] {
		fill: ${themeColor('text-1')};
	}

	&[data-has-crossings='true'] {
		fill: oklch(from ${themeColor('rainbow-1')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
	}

	&[data-pinned='true'][data-has-crossings='true'] {
		fill: oklch(from ${themeColor('rainbow-7')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
	}

	&[data-active='true'] {
		fill: ${themeColor('accent-contrast')};
	}

	@media (forced-colors: active) {
		fill: CanvasText;

		&[data-pinned='true'],
		&[data-active='true'] {
			fill: CanvasText;
		}
	}
`;
