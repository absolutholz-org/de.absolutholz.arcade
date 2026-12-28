import { styled } from '@linaria/react';
import { radiusScale } from '../../styles/radius/radius.constants';
import { themeColor } from '../../styles/theme/theme.utils';

export const PlayingCard = styled.button`
	position: relative;
	display: block;
	width: 100%;
	min-width: 0;
	min-height: 24px;
	aspect-ratio: var(--card-aspect-ratio, 5 / 7);
	padding: 0;
	margin: 0;
	border: var(--card-border, 1px solid color-mix(in oklch, ${themeColor('text-1')} 22%, ${themeColor('container-2')}));
	border-radius: var(--card-radius, ${radiusScale.md});
	clip-path: var(--card-clip-path, none);
	background-color: var(--card-face-bg, ${themeColor('surface')});
	color: ${themeColor('text-1')};
	box-shadow: var(--card-shadow, 0 0.125rem 0.25rem oklch(from ${themeColor('text-1')} l c h / 0.14));
	font-family: var(--card-index-font, inherit);
	font-weight: var(--card-index-weight, 700);
	line-height: 1;
	text-align: left;
	user-select: none;
	touch-action: manipulation;
	cursor: pointer;
	container-type: inline-size;
	transition:
		transform 140ms cubic-bezier(0.2, 0.8, 0.2, 1),
		box-shadow 140ms ease,
		outline-color 140ms ease,
		border-color 140ms ease;

	&[data-suit='hearts'],
	&[data-suit='diamonds'] {
		color: ${themeColor('status-danger')};
	}

	&[data-four-color='true'][data-suit='diamonds'] {
		color: ${themeColor('status-info')};
	}

	&[data-four-color='true'][data-suit='clubs'] {
		color: ${themeColor('status-success')};
	}

	&[data-interactive='false'] {
		cursor: default;
	}

	&[data-interactive='true']:hover:not(:disabled):not([data-disabled='true']) {
		transform: translateY(-0.1875rem);
		box-shadow: var(--card-shadow, 0 0.375rem 0.75rem oklch(from ${themeColor('text-1')} l c h / 0.18));
	}

	&[data-interactive='true']:active:not(:disabled):not([data-disabled='true']) {
		transform: translateY(-0.0625rem);
	}

	&:focus-visible {
		outline: 2px solid ${themeColor('accent')};
		outline-offset: 2px;
		z-index: 3;
	}

	&[data-selected='true'] {
		outline: 2px solid ${themeColor('accent')};
		outline-offset: 2px;
		transform: translateY(-0.25rem);
		box-shadow: 0 0.5rem 1rem oklch(from ${themeColor('accent')} l c h / 0.24);
		z-index: 2;
	}

	&[data-hinted='true'] {
		outline: 2px dashed ${themeColor('status-info')};
		outline-offset: 2px;
		background-color: color-mix(in oklch, ${themeColor('status-info')} 10%, ${themeColor('surface')});
	}

	&:disabled,
	&[data-disabled='true'] {
		cursor: not-allowed;
		opacity: 0.55;
		transform: none;
	}

	/* Split-header French face layout (Option A: big rank left, suit pip right, oversized body below) */
	> [data-slot='french-face'] {
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		width: 100%;
		height: 100%;
		overflow: hidden;
		pointer-events: none;
	}

	/* Custom face container for non-French decks */
	> [data-slot='custom-face'] {
		display: grid;
		width: 100%;
		height: 100%;
		overflow: hidden;
		pointer-events: none;
	}

	/* Top header strip fills card width so stacked cascades stay readable even on narrow columns */
	[data-slot='corner-top'] {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: clamp(0.0625rem, 2cqi, 0.25rem);
		padding: clamp(0.1875rem, 5.5cqi, 0.375rem) clamp(0.1875rem, 6cqi, 0.4375rem) clamp(0.0625rem, 2cqi, 0.125rem);
	}

	[data-slot='rank'] {
		font-size: clamp(0.8125rem, 32cqi, 1.875rem);
		font-weight: 800;
		letter-spacing: -0.04em;
		font-variant-numeric: tabular-nums;
	}

	[data-slot='rank'][data-rank-wide='true'] {
		font-size: clamp(0.75rem, 29cqi, 1.625rem);
		letter-spacing: -0.1em;
	}

	[data-slot='corner-pip'] {
		width: clamp(0.5625rem, 23cqi, 1.25rem);
		height: clamp(0.5625rem, 23cqi, 1.25rem);
		flex-shrink: 0;
		fill: currentColor;
	}

	[data-slot='center'] {
		position: relative;
		display: grid;
		place-items: center;
		min-height: 0;
		padding: 0 clamp(0.125rem, 4cqi, 0.25rem) clamp(0.1875rem, 5cqi, 0.375rem);
	}

	[data-slot='center-pip'] {
		width: clamp(1.25rem, 64cqi, 4.25rem);
		height: clamp(1.25rem, 64cqi, 4.25rem);
		fill: currentColor;
	}

	[data-slot='center-pip'][data-watermark='true'] {
		grid-area: 1 / 1;
		width: clamp(1.375rem, 72cqi, 4.5rem);
		height: clamp(1.375rem, 72cqi, 4.5rem);
		opacity: 0.16;
	}

	[data-slot='center-rank'] {
		grid-area: 1 / 1;
		font-size: clamp(1.25rem, 62cqi, 3.875rem);
		font-weight: 800;
		line-height: 0.9;
		letter-spacing: -0.04em;
		color: currentColor;
	}

	/* Ultra-narrow fallback keeps header strip clear without leaving medium-narrow cards blank */
	@container (max-width: 2.5rem) {
		> [data-slot='french-face'] {
			grid-template-rows: auto;
			align-content: start;
		}

		[data-slot='corner-top'] {
			justify-content: center;
			padding: clamp(0.125rem, 5cqi, 0.25rem) clamp(0.0625rem, 3cqi, 0.125rem);
		}

		[data-slot='center'] {
			display: none;
		}
	}

	/* Face-down cardstock frame + geometric SVG lattice */
	> [data-slot='back-wrapper'] {
		display: grid;
		width: 100%;
		height: 100%;
		padding: clamp(0.25rem, 7cqi, 0.4375rem);
		pointer-events: none;
	}

	[data-slot='back-frame'] {
		position: relative;
		width: 100%;
		height: 100%;
		border-radius: calc(var(--card-radius, ${radiusScale.md}) * 0.65);
		border: 1px solid color-mix(in oklch, ${themeColor('accent')} 65%, ${themeColor('text-1')});
		background-color: var(--card-back-bg, color-mix(in oklch, ${themeColor('accent')} 18%, ${themeColor('container-1')}));
		color: ${themeColor('accent')};
		overflow: hidden;
		display: grid;
		place-items: center;

		> svg {
			width: 100%;
			height: 100%;
			display: block;
		}
	}

	/* Non-color selected cue badge seated inside bottom-right corner so top-right suit pip stays unobstructed */
	> [data-slot='selected-badge'] {
		position: absolute;
		bottom: clamp(0.1875rem, 5cqi, 0.375rem);
		right: clamp(0.1875rem, 5cqi, 0.375rem);
		width: clamp(0.95rem, 22cqi, 1.25rem);
		height: clamp(0.95rem, 22cqi, 1.25rem);
		border-radius: ${radiusScale.pill};
		background-color: ${themeColor('accent')};
		color: ${themeColor('accent-contrast')};
		border: 1.5px solid ${themeColor('surface')};
		display: grid;
		place-items: center;
		pointer-events: none;
		z-index: 4;

		> svg {
			width: 68%;
			height: 68%;
			stroke: currentColor;
			fill: none;
			stroke-width: 3;
			stroke-linecap: round;
			stroke-linejoin: round;
		}
	}

	@media (forced-colors: active) {
		border: 1px solid CanvasText;
		background-color: Canvas;
		color: CanvasText;
		box-shadow: none;

		[data-slot='back-frame'] {
			border: 1px solid CanvasText;
			background-color: Canvas;
			color: CanvasText;
		}

		&[data-selected='true'] {
			outline: 2px solid Highlight;
			border-color: Highlight;

			> [data-slot='selected-badge'] {
				background-color: Highlight;
				color: HighlightText;
				border-color: HighlightText;
			}
		}

		&[data-hinted='true'] {
			outline: 2px dashed ButtonBorder;
			background-color: Canvas;
		}

		&:focus-visible {
			outline: 2px solid Highlight;
			outline-offset: 3px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;

		&[data-interactive='true']:hover:not(:disabled):not([data-disabled='true']),
		&[data-interactive='true']:active:not(:disabled):not([data-disabled='true']) {
			transform: none;
		}
	}
`;
