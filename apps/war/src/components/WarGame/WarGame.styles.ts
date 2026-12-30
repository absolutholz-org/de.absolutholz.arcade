import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const ArenaRoot = styled.div`
	display: grid;
	grid-template-rows: minmax(0, 1fr) auto minmax(0, 1fr);
	gap: 0.75rem;
	width: 100%;
	max-width: 40rem;
	min-height: calc(100dvh - 5rem);
	margin: 0 auto;
	padding: 0.5rem 0.75rem 0.75rem;
	user-select: none;
	-webkit-user-select: none;
`;

export const PlayerZone = styled.section`
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	gap: 0.625rem;
	padding: 0.75rem;
	border-radius: 1rem;
	background-color: ${themeColor('surface')};
	border: 1px solid ${themeColor('container-2')};
	transition: border-color 150ms ease, background-color 150ms ease;

	&[data-rotated='true'] {
		transform: rotate(180deg);
	}

	&[data-winner='true'] {
		border-color: ${themeColor('status-success')};
		background-color: color-mix(in oklch, ${themeColor('status-success')} 8%, ${themeColor('surface')});
	}

	&[data-war='true'] {
		border-color: ${themeColor('status-warning')};
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;
	}

	@media (forced-colors: active) {
		border: 2px solid CanvasText;

		&[data-winner='true'],
		&[data-war='true'] {
			border-color: Highlight;
		}
	}
`;

export const PlayerHeaderRow = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 0.5rem;
`;

export const PlayerName = styled.span`
	font-size: clamp(1rem, 3.5vw, 1.1875rem);
	font-weight: 700;
	color: ${themeColor('text-1')};
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
`;

export const StackCountAnchor = styled.div`
	position: relative;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
`;

export const StackCountPill = styled.span`
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 0.375rem 0.875rem;
	border-radius: 9999px;
	font-size: clamp(1.125rem, 4.2vw, 1.375rem);
	font-weight: 800;
	line-height: 1.15;
	font-variant-numeric: tabular-nums;
	letter-spacing: -0.01em;
	flex-shrink: 0;
	background-color: ${themeColor('container-2')};
	color: ${themeColor('text-1')};
	border: 2px solid color-mix(in oklch, ${themeColor('text-1')} 18%, transparent);
	transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;

	&[data-winner='true'] {
		background-color: ${themeColor('status-success')};
		color: oklch(from ${themeColor('status-success')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
		border-color: ${themeColor('status-success')};
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;
	}

	@media (forced-colors: active) {
		background-color: Canvas;
		color: CanvasText;
		border: 2px solid CanvasText;

		&[data-winner='true'] {
			background-color: Highlight;
			color: HighlightText;
			border-color: Highlight;
		}
	}
`;

export const StackDeltaBadge = styled.span`
	position: absolute;
	bottom: calc(100% + 0.25rem);
	left: 50%;
	pointer-events: none;
	font-size: clamp(1rem, 3.6vw, 1.25rem);
	font-weight: 900;
	line-height: 1;
	font-variant-numeric: tabular-nums;
	white-space: nowrap;
	padding: 0.1875rem 0.5rem;
	border-radius: 9999px;
	background-color: ${themeColor('surface')};
	border: 1px solid ${themeColor('container-2')};
	z-index: 5;
	animation: warDeltaFloat 900ms ease-out forwards;

	&[data-delta='positive'] {
		color: ${themeColor('status-success')};
		border-color: color-mix(in oklch, ${themeColor('status-success')} 45%, ${themeColor('surface')});
	}

	&[data-delta='negative'] {
		color: ${themeColor('status-danger')};
		border-color: color-mix(in oklch, ${themeColor('status-danger')} 40%, ${themeColor('surface')});
	}

	@keyframes warDeltaFloat {
		0% {
			opacity: 1;
			transform: translate(-50%, 0);
		}
		20% {
			opacity: 1;
		}
		100% {
			opacity: 0;
			transform: translate(-50%, -1.5rem);
		}
	}

	@keyframes warDeltaFadeOnly {
		0% {
			opacity: 1;
			transform: translate(-50%, 0);
		}
		65% {
			opacity: 1;
			transform: translate(-50%, 0);
		}
		100% {
			opacity: 0;
			transform: translate(-50%, 0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		animation: warDeltaFadeOnly 900ms ease-out forwards;
	}

	@media (forced-colors: active) {
		background-color: Canvas;
		color: CanvasText;
		border: 2px solid Highlight;
	}
`;

export const PlayerDeckRow = styled.div`
	container-type: inline-size;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: clamp(0.75rem, 4cqw, 1.5rem);
	min-height: 0;
	flex: 1;
	padding-block: 0.25rem;
`;

export const CardFrame = styled.div`
	/* Scale cards fluidly to fill available width and viewport height without overflowing */
	position: relative;
	width: clamp(4.5rem, min(38cqw, 21dvh), 11.5rem);
	flex-shrink: 1;
	min-width: 0;
	transition: transform 160ms ease;

	&[data-has-burns='true'] {
		width: clamp(4rem, min(30cqw, 18dvh), 10rem);
	}

	&[data-winner='true'] {
		transform: translateY(-0.25rem) scale(1.03);
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;

		&[data-winner='true'] {
			transform: none;
		}
	}
`;

export const WinPulseRing = styled.span`
	position: absolute;
	inset: -0.125rem;
	border-radius: 0.75rem;
	pointer-events: none;
	border: 3px solid ${themeColor('status-success')};
	box-shadow: 0 0 0 4px oklch(from ${themeColor('status-success')} l c h / 0.35);
	animation: warWinPulse 700ms ease-out forwards;

	@keyframes warWinPulse {
		0% {
			opacity: 0.75;
			transform: scale(1);
		}
		100% {
			opacity: 0;
			transform: scale(1.12);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		animation: none;
		transform: none;
		opacity: 1;
		box-shadow: none;
	}

	@media (forced-colors: active) {
		border: 3px solid Highlight;
		box-shadow: none;
	}
`;

export const BurnStackColumn = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 0.25rem;
`;

export const BurnMiniCards = styled.div`
	display: flex;
	align-items: center;
	gap: 0.25rem;
`;

export const BurnMiniCardFrame = styled.div`
	width: clamp(1.75rem, 6cqw, 2.75rem);
`;

export const ReadyZonePad = styled.button`
	appearance: none;
	width: 100%;
	min-height: 3.5rem;
	padding: 0.75rem 1rem;
	border-radius: 0.875rem;
	border: 2px dashed ${themeColor('container-2')};
	background-color: ${themeColor('container-1')};
	color: ${themeColor('text-1')};
	font-family: inherit;
	font-size: 1rem;
	font-weight: 700;
	letter-spacing: 0.01em;
	cursor: pointer;
	touch-action: none;
	user-select: none;
	-webkit-user-select: none;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 0.5rem;
	transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease, transform 120ms ease;

	&:focus-visible {
		outline: 2px solid ${themeColor('accent')};
		outline-offset: 2px;
	}

	&:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}

	&[data-state='holding'] {
		border-style: solid;
		border-color: ${themeColor('accent')};
		background-color: color-mix(in oklch, ${themeColor('accent')} 18%, ${themeColor('surface')});
		color: ${themeColor('text-1')};
		transform: scale(0.985);
	}

	&[data-state='locked'] {
		border-style: solid;
		border-color: ${themeColor('status-success')};
		background-color: ${themeColor('status-success')};
		color: oklch(from ${themeColor('status-success')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
		transform: scale(0.98);
	}

	&[data-war='true'][data-state='idle'] {
		border-color: ${themeColor('status-warning')};
		background-color: color-mix(in oklch, ${themeColor('status-warning')} 14%, ${themeColor('surface')});
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;

		&[data-state='holding'],
		&[data-state='locked'] {
			transform: none;
		}
	}

	@media (forced-colors: active) {
		border: 2px solid ButtonText;
		background-color: ButtonFace;
		color: ButtonText;

		&[data-state='holding'],
		&[data-state='locked'] {
			border: 3px solid Highlight;
			background-color: Highlight;
			color: HighlightText;
		}
	}
`;

export const ClashDivider = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 0.25rem;
	padding: 0.625rem 1rem;
	border-radius: 0.875rem;
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};
	text-align: center;

	&[data-war='true'] {
		border-color: ${themeColor('status-warning')};
		background-color: color-mix(in oklch, ${themeColor('status-warning')} 16%, ${themeColor('surface')});
	}

	@media (forced-colors: active) {
		border: 2px solid CanvasText;

		&[data-war='true'] {
			border-color: Highlight;
		}
	}
`;

export const ClashStatusText = styled.p`
	margin: 0;
	font-size: clamp(1.125rem, 3.8vw, 1.375rem);
	font-weight: 800;
	line-height: 1.25;
	color: ${themeColor('text-1')};
	text-align: center;

	&[data-war='true'] {
		color: ${themeColor('status-warning')};
	}
`;

export const ClashMetaRow = styled.div`
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 0.5rem;
	flex-wrap: wrap;
`;

export const RoundSubtleText = styled.span`
	font-size: 0.75rem;
	font-weight: 600;
	font-variant-numeric: tabular-nums;
	color: ${themeColor('text-3')};
	letter-spacing: 0.02em;
`;

export const KeyboardHint = styled.p`
	margin: 0;
	font-size: 0.75rem;
	color: ${themeColor('text-3')};
	display: none;

	@media (hover: hover) and (pointer: fine) {
		display: block;
	}
`;
