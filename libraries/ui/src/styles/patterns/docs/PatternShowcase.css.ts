import { css } from '@linaria/core';
import { themeColor } from '../../theme/theme.utils';
import { createPatternOverlay } from '../patterns.css';

const RAINBOW_SWATCH_TOKENS = [
	'rainbow-1',
	'rainbow-2',
	'rainbow-3',
	'rainbow-4',
	'rainbow-5',
	'rainbow-6',
	'rainbow-7',
	'rainbow-8',
	'rainbow-9',
	'rainbow-10',
	'rainbow-11',
	'rainbow-12',
] as const;

const rainbowSwatchRules = RAINBOW_SWATCH_TOKENS.map((token, index) => {
	const fill = themeColor(token);
	return `
		&[data-pattern='${index}'] {
			background-color: ${fill};
			color: oklch(from ${fill} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
		}
	`;
}).join('\n');

export const showcaseContainer = css`
	display: flex;
	flex-direction: column;
	gap: 1.75rem;
	margin-top: 1.5rem;
	margin-bottom: 2.5rem;
`;

export const schemePanel = css`
	background-color: ${themeColor('surface')};
	color: ${themeColor('text-1')};
	padding: 1.5rem;
	border-radius: 1rem;
	border: 1px solid ${themeColor('container-2')};
	box-shadow: 0 0.5rem 1.5rem oklch(from ${themeColor('text-1')} l c h / 0.05);
	display: flex;
	flex-direction: column;
	gap: 1.25rem;

	&[data-scheme='light'] {
		color-scheme: light;
	}

	&[data-scheme='dark'] {
		color-scheme: dark;
	}

	&[data-scheme='forced-colors'] {
		color-scheme: dark;
		border-width: 2px;
		border-color: ${themeColor('text-1')};
	}
`;

export const schemeHeader = css`
	border-bottom: 1px solid ${themeColor('container-2')};
	padding-bottom: 0.75rem;
	display: flex;
	flex-direction: column;
	gap: 0.25rem;
`;

export const schemeSubtitle = css`
	color: ${themeColor('text-2')};
`;

export const patternsGrid = css`
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
	gap: 0.875rem;
`;

export const patternCard = css`
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};
	border-radius: 0.75rem;
	padding: 0.75rem;
	display: flex;
	flex-direction: column;
	gap: 0.625rem;
	transition: transform 150ms ease, border-color 150ms ease;

	&:hover {
		border-color: ${themeColor('accent')};
		transform: translateY(-0.125rem);
	}

	&[data-mode='forced-colors'] {
		background-color: ${themeColor('surface')};
		border-color: ${themeColor('text-1')};
	}
`;

export const swatch = css`
	position: relative;
	width: 100%;
	height: 4.5rem;
	border-radius: 0.5rem;
	border: 1px solid oklch(from ${themeColor('text-1')} l c h / 0.16);
	overflow: hidden;

	${rainbowSwatchRules}
	${createPatternOverlay({ variant: 'tile', tileSize: '1.5rem' })}

	/* Simulated Forced Colors Mode: strips hue fill and renders monochrome ink over canvas */
	&[data-mode='forced-colors'] {
		background-color: ${themeColor('surface')};
		color: ${themeColor('text-1')};
		border-color: ${themeColor('text-1')};
		--pattern-ink: ${themeColor('text-1')};
		--pattern-opacity: 0.85;
	}
`;

export const tokenInfo = css`
	display: flex;
	flex-direction: column;
	gap: 0.25rem;
`;

export const tokenHeader = css`
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 0.5rem;
`;

export const tokenIndex = css`
	color: ${themeColor('text-2')};
	font-variant-numeric: tabular-nums;
`;

export const tokenKey = css`
	font-weight: 700;
	color: ${themeColor('text-1')};
`;

export const tokenVar = css`
	font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
	font-size: 0.75rem;
	line-height: 1.35;
	color: ${themeColor('text-2')};
	word-break: break-all;
`;
