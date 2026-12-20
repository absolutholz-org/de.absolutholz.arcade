import { styled } from '@linaria/react';
import { radiusScale } from '../../styles/radius/radius.constants';
import { themeColor } from '../../styles/theme/theme.utils';

export const PlayingCardSlot = styled.button`
	position: relative;
	display: block;
	width: 100%;
	min-width: 0;
	min-height: 24px;
	aspect-ratio: var(--card-aspect-ratio, 5 / 7);
	clip-path: var(--card-clip-path, none);
	padding: 0;
	margin: 0;
	border: 2px dashed color-mix(in oklch, ${themeColor('text-2')} 45%, ${themeColor('container-2')});
	border-radius: var(--card-radius, ${radiusScale.md});
	background-color: color-mix(in oklch, ${themeColor('container-1')} 72%, transparent);
	color: color-mix(in oklch, ${themeColor('text-2')} 75%, ${themeColor('container-2')});
	font-family: var(--card-index-font, inherit);
	font-weight: var(--card-index-weight, 700);
	line-height: 1;
	user-select: none;
	touch-action: manipulation;
	cursor: pointer;
	container-type: inline-size;
	transition:
		background-color 140ms ease,
		border-color 140ms ease,
		outline-color 140ms ease,
		color 140ms ease;

	&[data-interactive='false'] {
		cursor: default;
	}

	&:hover:not(:disabled):not([data-disabled='true']):not([data-interactive='false']) {
		border-color: ${themeColor('accent')};
		background-color: color-mix(in oklch, ${themeColor('accent')} 8%, ${themeColor('container-1')});
		color: ${themeColor('accent')};
	}

	&:focus-visible {
		outline: 2px solid ${themeColor('accent')};
		outline-offset: 2px;
	}

	&[data-highlighted='true'] {
		border-style: solid;
		border-color: ${themeColor('accent')};
		background-color: color-mix(in oklch, ${themeColor('accent')} 14%, ${themeColor('container-1')});
		color: ${themeColor('accent')};
		outline: 2px solid oklch(from ${themeColor('accent')} l c h / 0.35);
		outline-offset: 1px;
	}

	&:disabled,
	&[data-disabled='true'] {
		cursor: not-allowed;
		opacity: 0.45;
	}

	> [data-slot='inner'] {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		padding: 0.375rem;
		pointer-events: none;
	}

	[data-slot='watermark'] {
		width: clamp(1.25rem, 42cqi, 2.5rem);
		height: clamp(1.25rem, 42cqi, 2.5rem);
		fill: currentColor;
		opacity: 0.55;
	}

	[data-slot='label'] {
		font-size: clamp(0.875rem, 26cqi, 1.375rem);
		letter-spacing: 0.02em;
		opacity: 0.7;
	}

	@media (forced-colors: active) {
		border: 2px dashed CanvasText;
		background-color: Canvas;
		color: CanvasText;

		&[data-highlighted='true'] {
			border: 2px solid Highlight;
			outline: 2px solid Highlight;
			outline-offset: 2px;
			color: Highlight;
		}

		&:focus-visible {
			outline: 2px solid Highlight;
			outline-offset: 3px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;
	}
`;
