import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

/**
 * Outer board container.
 * Portrait (default): fits inside a single phone viewport (~375x667 to 390x844) with zero vertical scroll.
 * Landscape / Desktop: expands horizontally with classic 16:10 proportions.
 */
export const BoardShell = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: var(--space-xs);
	width: 100%;
	max-width: 56rem;
	margin-inline: auto;
	flex: 1;
	min-height: 0;
	height: clamp(23rem, calc(100dvh - 13.5rem), 42rem);

	@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
		height: auto;
	}
`;

/**
 * Player 2 face-to-face control strip (top in portrait local mode only).
 * This is the ONLY transform: rotate(180deg) in the entire board component.
 */
export const Player2Strip = styled.div`
	display: none;
	flex-shrink: 0;
	width: 100%;
	align-items: center;
	justify-content: space-between;
	gap: var(--space-xs);
	padding: 0.25rem var(--space-sm);
	border-radius: var(--radius-md);
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};

	&[data-face-to-face='true'] {
		display: flex;
		transform: rotate(180deg);

		@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
			display: none;
		}
	}
`;

/**
 * Bottom player control strip.
 * Portrait local mode: shows Player 1 controls.
 * Landscape / Online mode: shows active player controls.
 */
export const PlayerStrip = styled.div`
	display: flex;
	flex-shrink: 0;
	width: 100%;
	align-items: center;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: var(--space-xs);
	padding: 0.25rem var(--space-sm);
	border-radius: var(--radius-md);
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};

	&[data-strip-mode='portrait-local'] {
		@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
			display: none;
		}
	}

	&[data-strip-mode='desktop-or-online'] {
		&[data-local='true'] {
			display: none;

			@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
				display: flex;
			}
		}
	}
`;

export const DiceCluster = styled.div`
	display: inline-flex;
	align-items: center;
	gap: 0.375rem;
`;

export const DiePipBox = styled.span`
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-width: 1.75rem;
	height: 1.75rem;
	padding-inline: 0.25rem;
	border-radius: var(--radius-sm);
	font-weight: 700;
	font-size: 0.9375rem;
	font-variant-numeric: tabular-nums;
	background-color: ${themeColor('surface')};
	color: ${themeColor('text-1')};
	border: 2px solid ${themeColor('container-2')};

	&[data-used='true'] {
		opacity: 0.35;
		text-decoration: line-through;
	}

	@media (forced-colors: active) {
		border: 2px solid canvastext;
	}
`;

/**
 * Main Backgammon Board Grid.
 * Portrait (default): Vertical top-to-bottom layout with horizontal center bar.
 * Landscape / Desktop: Classic horizontal left-to-right layout via single media query.
 */
export const BoardFrame = styled.div`
	display: grid;
	flex: 1;
	min-height: 0;
	width: 100%;
	padding: 0.375rem;
	gap: 0.25rem;
	border-radius: var(--radius-lg);
	background-color: ${themeColor('container-2')};
	border: 2px solid ${themeColor('container-2')};
	grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
	grid-template-rows: auto minmax(0, 1fr) auto minmax(0, 1fr) auto;
	grid-template-areas:
		'bear-p2 bear-p2'
		'p2-outer p2-home'
		'bar bar'
		'p1-outer p1-home'
		'bear-p1 bear-p1';

	@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
		flex: none;
		aspect-ratio: 16 / 10;
		min-height: 20rem;
		max-height: 36rem;
		padding: 0.5rem;
		gap: 0.375rem;
		grid-template-columns: minmax(0, 1fr) 3.25rem minmax(0, 1fr) 3.25rem;
		grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
		grid-template-areas:
			'p2-outer bar p2-home bear-p2'
			'p1-outer bar p1-home bear-p1';
	}

	@media (forced-colors: active) {
		border: 2px solid canvastext;
	}
`;

export const Quadrant = styled.div`
	display: grid;
	min-height: 0;
	min-width: 0;
	grid-template-columns: minmax(0, 1fr);
	grid-template-rows: repeat(6, minmax(0, 1fr));
	gap: 0.125rem;
	padding: 0.1875rem;
	border-radius: var(--radius-sm);
	background-color: ${themeColor('surface')};
	border: 1px solid ${themeColor('container-2')};

	&[data-zone='p2-outer'] {
		grid-area: p2-outer;
	}
	&[data-zone='p2-home'] {
		grid-area: p2-home;
	}
	&[data-zone='p1-outer'] {
		grid-area: p1-outer;
	}
	&[data-zone='p1-home'] {
		grid-area: p1-home;
	}

	@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
		grid-template-columns: repeat(6, minmax(0, 1fr));
		grid-template-rows: minmax(0, 1fr);
		padding: 0.25rem;
	}
`;

/**
 * Interactive Backgammon Point.
 * Portrait (default): horizontal row pointing inward (left column -> row, right column -> row-reverse).
 * Landscape / Desktop: vertical column pointing inward (top half -> column, bottom half -> column-reverse).
 */
export const PointButton = styled.button`
	position: relative;
	display: flex;
	flex-direction: row;
	align-items: center;
	justify-content: flex-start;
	min-width: 24px;
	min-height: 24px;
	padding: 0.125rem 0.25rem;
	border: 1px solid transparent;
	border-radius: var(--radius-xs, 0.25rem);
	background-color: transparent;
	cursor: pointer;
	overflow: hidden;
	transition: background-color 120ms ease, border-color 120ms ease;

	&[data-side='right'] {
		flex-direction: row-reverse;
	}

	/* Simple clip-path triangle pointing right (left column) or left (right column) */
	&::before {
		content: '';
		position: absolute;
		inset: 0.125rem;
		pointer-events: none;
		clip-path: polygon(92% 50%, 0% 8%, 0% 92%);
		background-color: color-mix(in oklch, ${themeColor('container-2')} 55%, ${themeColor('surface')});
	}

	&[data-parity='odd']::before {
		background-color: color-mix(in oklch, ${themeColor('accent')} 18%, ${themeColor('surface')});
	}

	&[data-side='right']::before {
		clip-path: polygon(8% 50%, 100% 8%, 100% 92%);
	}

	@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
		flex-direction: column;
		padding: 0.25rem 0.125rem;

		&[data-side='right'] {
			flex-direction: column;
		}

		&[data-half='bottom'] {
			flex-direction: column-reverse;
		}

		&::before,
		&[data-side='right']::before {
			clip-path: polygon(50% 92%, 6% 0%, 94% 0%);
		}

		&[data-half='bottom']::before {
			clip-path: polygon(50% 8%, 6% 100%, 94% 100%);
		}
	}

	&[data-selected='true'] {
		border-color: ${themeColor('accent')};
		background-color: oklch(from ${themeColor('accent')} l c h / 0.18);
	}

	&[data-target='true'] {
		border-color: ${themeColor('status-success')};
		background-color: oklch(from ${themeColor('status-success')} l c h / 0.22);
	}

	&[data-last-move='true'] {
		box-shadow: inset 0 0 0 2px ${themeColor('status-info')};
	}

	&:focus-visible {
		outline: 2px solid ${themeColor('accent')};
		outline-offset: -2px;
	}

	&:disabled {
		cursor: default;
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;
	}

	@media (forced-colors: active) {
		&[data-selected='true'],
		&[data-target='true'] {
			border: 2px solid highlight;
		}
		&:focus-visible {
			outline: 2px solid highlight;
		}
	}
`;

export const PointNumberLabel = styled.span`
	position: relative;
	z-index: 2;
	flex-shrink: 0;
	font-size: 0.625rem;
	font-weight: 600;
	line-height: 1;
	color: ${themeColor('text-2')};
	user-select: none;
	pointer-events: none;
`;

export const CheckerStack = styled.div`
	position: relative;
	z-index: 1;
	display: flex;
	flex-direction: row;
	align-items: center;
	justify-content: flex-start;
	flex: 1;
	min-width: 0;
	min-height: 0;
	height: 100%;
	width: 100%;

	&[data-side='right'] {
		flex-direction: row-reverse;
	}

	@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
		flex-direction: column;

		&[data-side='right'] {
			flex-direction: column;
		}

		&[data-half='bottom'] {
			flex-direction: column-reverse;
		}
	}
`;

export const Checker = styled.span`
	position: relative;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	aspect-ratio: 1 / 1;
	height: min(80%, 1.75rem);
	width: auto;
	flex-shrink: 0;
	border-radius: 50%;
	border: 2px solid ${themeColor('text-1')};
	font-size: 0.6875rem;
	font-weight: 800;
	line-height: 1;

	/* Even overlap for stacks of 2-5 checkers in portrait horizontal flow */
	&[data-stacked='true'][data-side='left']:not(:first-child) {
		margin-inline-start: -0.45rem;
	}

	&[data-stacked='true'][data-side='right']:not(:first-child) {
		margin-inline-end: -0.45rem;
	}

	&[data-in-bar='true'] {
		height: 1.5rem;
		width: 1.5rem;
	}

	@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
		width: min(80%, 1.75rem);
		height: auto;

		&[data-in-bar='true'] {
			width: 1.5rem;
			height: 1.5rem;
		}

		&[data-stacked='true'][data-side='left']:not(:first-child),
		&[data-stacked='true'][data-side='right']:not(:first-child) {
			margin-inline-start: 0;
			margin-inline-end: 0;
		}

		&[data-stacked='true'][data-half='top']:not(:first-child) {
			margin-top: -0.45rem;
		}

		&[data-stacked='true'][data-half='bottom']:not(:first-child) {
			margin-bottom: -0.45rem;
		}
	}

	&[data-owner='player1'] {
		background-color: ${themeColor('surface')};
		color: ${themeColor('text-1')};
		border-color: ${themeColor('accent')};
	}

	&[data-owner='player2'] {
		background-color: ${themeColor('rainbow-1')};
		color: oklch(from ${themeColor('rainbow-1')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
		border-color: ${themeColor('text-1')};
	}

	@media (forced-colors: active) {
		&[data-owner='player1'] {
			background-color: canvas;
			color: canvastext;
			border: 2px solid canvastext;
		}
		&[data-owner='player2'] {
			background-color: canvastext;
			color: canvas;
			border: 2px solid canvastext;
		}
	}
`;

export const BarZone = styled.div`
	grid-area: bar;
	display: flex;
	flex-direction: row;
	align-items: center;
	justify-content: space-around;
	gap: 0.25rem;
	padding: 0.1875rem 0.375rem;
	border-radius: var(--radius-sm);
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};

	@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
		flex-direction: column;
		padding: 0.25rem;
	}
`;

export const BarButton = styled.button`
	display: inline-flex;
	flex-direction: row;
	align-items: center;
	justify-content: center;
	gap: 0.375rem;
	min-width: 24px;
	min-height: 24px;
	padding: 0.1875rem 0.5rem;
	border-radius: var(--radius-sm);
	border: 1px solid ${themeColor('container-2')};
	background-color: ${themeColor('surface')};
	color: ${themeColor('text-1')};
	font-size: 0.7rem;
	font-weight: 700;
	cursor: pointer;

	@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
		flex-direction: column;
		gap: 0.125rem;
		min-width: 2.5rem;
		min-height: 2.5rem;
		padding: 0.25rem;
	}

	&[data-selected='true'] {
		border-color: ${themeColor('accent')};
		background-color: oklch(from ${themeColor('accent')} l c h / 0.2);
	}

	&:focus-visible {
		outline: 2px solid ${themeColor('accent')};
		outline-offset: 1px;
	}

	&:disabled {
		opacity: 0.5;
		cursor: default;
	}

	@media (forced-colors: active) {
		border: 2px solid buttonborder;
	}
`;

export const CubeBadge = styled.span`
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-width: 1.75rem;
	height: 1.75rem;
	padding-inline: 0.25rem;
	border-radius: var(--radius-sm);
	background-color: ${themeColor('accent')};
	color: oklch(from ${themeColor('accent')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
	font-size: 0.75rem;
	font-weight: 800;
	font-variant-numeric: tabular-nums;

	@media (forced-colors: active) {
		border: 2px solid highlight;
	}
`;

export const BearOffZone = styled.button`
	display: flex;
	flex-direction: row;
	align-items: center;
	justify-content: center;
	gap: 0.5rem;
	min-width: 24px;
	min-height: 1.75rem;
	padding: 0.1875rem 0.5rem;
	border-radius: var(--radius-sm);
	border: 1px dashed ${themeColor('container-2')};
	background-color: ${themeColor('container-1')};
	color: ${themeColor('text-1')};
	font-size: 0.75rem;
	font-weight: 700;
	cursor: pointer;

	&[data-zone='bear-p2'] {
		grid-area: bear-p2;
	}
	&[data-zone='bear-p1'] {
		grid-area: bear-p1;
	}

	@media (orientation: landscape) and (min-width: 40rem), (min-width: 56rem) {
		flex-direction: column;
		gap: 0.25rem;
		min-width: 2.5rem;
		min-height: 2.5rem;
		padding: 0.25rem;
	}

	&[data-target='true'] {
		border-style: solid;
		border-color: ${themeColor('status-success')};
		background-color: oklch(from ${themeColor('status-success')} l c h / 0.22);
	}

	&:focus-visible {
		outline: 2px solid ${themeColor('accent')};
		outline-offset: 1px;
	}

	&:disabled {
		cursor: default;
	}

	@media (forced-colors: active) {
		border: 2px solid buttonborder;
		&[data-target='true'] {
			border: 2px solid highlight;
		}
	}
`;
