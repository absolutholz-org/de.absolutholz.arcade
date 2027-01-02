import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const BoardShell = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: var(--space-sm);
	width: 100%;
	max-width: 56rem;
	margin-inline: auto;
`;

/**
 * Face-to-face player control strip for Player 2 on portrait local devices.
 * Rotated 180deg in portrait local mode so opposite players sit across the screen.
 */
export const Player2Strip = styled.div`
	display: none;
	width: 100%;
	align-items: center;
	justify-content: space-between;
	gap: var(--space-xs);
	padding: var(--space-xs) var(--space-sm);
	border-radius: var(--radius-md);
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};

	&[data-face-to-face='true'] {
		@media (orientation: portrait) and (max-width: 52rem) {
			display: flex;
			transform: rotate(180deg);
		}
	}
`;

export const Player1Strip = styled.div`
	display: flex;
	width: 100%;
	align-items: center;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: var(--space-xs);
	padding: var(--space-xs) var(--space-sm);
	border-radius: var(--radius-md);
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};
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
	min-width: 2rem;
	height: 2rem;
	padding-inline: 0.25rem;
	border-radius: var(--radius-sm);
	font-weight: 700;
	font-size: 1rem;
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
 * Main Backgammon Board Frame.
 * Landscape / Desktop: Classic horizontal left-to-right layout.
 * Portrait (Phones): Vertical top-to-bottom layout with horizontal center bar.
 */
export const BoardFrame = styled.div`
	display: grid;
	width: 100%;
	aspect-ratio: 16 / 10;
	min-height: 20rem;
	max-height: 36rem;
	padding: 0.5rem;
	gap: 0.375rem;
	border-radius: var(--radius-lg);
	background-color: ${themeColor('container-2')};
	border: 2px solid ${themeColor('container-2')};
	grid-template-columns: 1fr 3.25rem 1fr 3.25rem;
	grid-template-rows: 1fr 1fr;
	grid-template-areas:
		'p2-outer bar p2-home bear-p2'
		'p1-outer bar p1-home bear-p1';

	@media (orientation: portrait) and (max-width: 52rem) {
		aspect-ratio: auto;
		min-height: 30rem;
		max-height: none;
		grid-template-columns: 1fr 1fr;
		grid-template-rows: 3rem 1fr 3.25rem 1fr 3rem;
		grid-template-areas:
			'bear-p2 bear-p2'
			'p2-outer p2-home'
			'bar bar'
			'p1-outer p1-home'
			'bear-p1 bear-p1';
	}

	@media (forced-colors: active) {
		border: 2px solid canvastext;
	}
`;

export const Quadrant = styled.div`
	display: grid;
	grid-template-columns: repeat(6, 1fr);
	grid-template-rows: 1fr;
	gap: 0.125rem;
	padding: 0.25rem;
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

	@media (orientation: portrait) and (max-width: 52rem) {
		grid-template-columns: 1fr;
		grid-template-rows: repeat(6, minmax(2.25rem, 1fr));
	}
`;

export const PointButton = styled.button`
	position: relative;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: flex-start;
	min-width: 24px;
	min-height: 24px;
	padding: 0.25rem 0.125rem;
	border: 1px solid transparent;
	border-radius: var(--radius-xs, 0.25rem);
	background-color: transparent;
	cursor: pointer;
	overflow: hidden;
	transition: background-color 120ms ease, border-color 120ms ease;

	&[data-half='bottom'] {
		flex-direction: column-reverse;
	}

	/* Alternating point triangle tint using theme tokens only */
	&::before {
		content: '';
		position: absolute;
		inset: 0.125rem;
		pointer-events: none;
		clip-path: polygon(50% 92%, 6% 0%, 94% 0%);
		background-color: color-mix(in oklch, ${themeColor('container-2')} 55%, ${themeColor('surface')});
	}

	&[data-parity='odd']::before {
		background-color: color-mix(in oklch, ${themeColor('accent')} 18%, ${themeColor('surface')});
	}

	&[data-half='bottom']::before {
		clip-path: polygon(50% 8%, 6% 100%, 94% 100%);
	}

	/* Portrait orientation: points extend horizontally inward */
	@media (orientation: portrait) and (max-width: 52rem) {
		flex-direction: row;
		justify-content: flex-start;
		padding: 0.125rem 0.25rem;

		&[data-side='right'] {
			flex-direction: row-reverse;
		}

		&::before {
			clip-path: polygon(92% 50%, 0% 8%, 0% 92%);
		}

		&[data-side='right']::before {
			clip-path: polygon(8% 50%, 100% 8%, 100% 92%);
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
	flex-direction: column;
	align-items: center;
	width: 100%;
	flex: 1;
	justify-content: flex-start;

	&[data-half='bottom'] {
		flex-direction: column-reverse;
	}

	@media (orientation: portrait) and (max-width: 52rem) {
		flex-direction: row;
		align-items: center;
		justify-content: flex-start;

		&[data-side='right'] {
			flex-direction: row-reverse;
		}
	}
`;

export const Checker = styled.span`
	position: relative;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 1.75rem;
	height: 1.75rem;
	flex-shrink: 0;
	border-radius: 50%;
	border: 2px solid ${themeColor('text-1')};
	font-size: 0.7rem;
	font-weight: 800;
	line-height: 1;

	/* Overlap gracefully when stack has more than 4 checkers */
	&[data-compressed='true'] {
		margin-top: -0.5rem;
	}

	&[data-compressed='true']:first-child {
		margin-top: 0;
	}

	@media (orientation: portrait) and (max-width: 52rem) {
		width: 1.625rem;
		height: 1.625rem;

		&[data-compressed='true'] {
			margin-top: 0;
			margin-inline-start: -0.45rem;
		}

		&[data-compressed='true']:first-child {
			margin-inline-start: 0;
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
	flex-direction: column;
	align-items: center;
	justify-content: space-around;
	gap: 0.25rem;
	padding: 0.25rem;
	border-radius: var(--radius-sm);
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};

	@media (orientation: portrait) and (max-width: 52rem) {
		flex-direction: row;
		justify-content: space-around;
	}
`;

export const BarButton = styled.button`
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 0.125rem;
	min-width: 2.5rem;
	min-height: 2.5rem;
	padding: 0.25rem;
	border-radius: var(--radius-sm);
	border: 1px solid ${themeColor('container-2')};
	background-color: ${themeColor('surface')};
	color: ${themeColor('text-1')};
	font-size: 0.7rem;
	font-weight: 700;
	cursor: pointer;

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
	min-width: 2rem;
	height: 2rem;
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
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 0.25rem;
	min-width: 2.5rem;
	min-height: 2.5rem;
	padding: 0.25rem;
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

	@media (orientation: portrait) and (max-width: 52rem) {
		flex-direction: row;
		gap: 0.5rem;
	}

	@media (forced-colors: active) {
		border: 2px solid buttonborder;
		&[data-target='true'] {
			border: 2px solid highlight;
		}
	}
`;
