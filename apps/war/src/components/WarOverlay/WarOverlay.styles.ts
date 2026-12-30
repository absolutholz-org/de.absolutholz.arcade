import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const OverlayBackdrop = styled.div`
	position: fixed;
	inset: 0;
	z-index: 40;
	display: flex;
	align-items: stretch;
	justify-content: center;
	background-color: color-mix(in oklch, ${themeColor('surface')} 94%, transparent);
	backdrop-filter: blur(8px);
	padding: 0.75rem;
	user-select: none;
	-webkit-user-select: none;

	@media (forced-colors: active) {
		background-color: Canvas;
		backdrop-filter: none;
	}
`;

export const OverlayGrid = styled.div`
	display: grid;
	grid-template-rows: minmax(0, 1fr) auto minmax(0, 1fr);
	gap: 0.75rem;
	width: 100%;
	max-width: 40rem;
	height: 100%;
	max-height: 100dvh;
`;

export const OverlayHalf = styled.section`
	position: relative;
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	gap: 0.625rem;
	padding: 0.875rem;
	border-radius: 1.125rem;
	background-color: ${themeColor('surface')};
	border: 2px solid ${themeColor('status-warning')};
	overflow: hidden;
	transition: border-color 180ms ease, background-color 180ms ease;

	&[data-rotated='true'] {
		transform: rotate(180deg);
	}

	&[data-winner='true'] {
		border-color: ${themeColor('status-success')};
		background-color: color-mix(in oklch, ${themeColor('status-success')} 10%, ${themeColor('surface')});
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;
	}

	@media (forced-colors: active) {
		border: 2px solid CanvasText;

		&[data-winner='true'] {
			border-color: Highlight;
		}
	}
`;

export const HalfTopBar = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 0.5rem;
	min-height: 2.25rem;
`;

export const HalfPlayerMeta = styled.div`
	display: flex;
	align-items: center;
	gap: 0.5rem;
	min-width: 0;
`;

export const HalfPlayerName = styled.span`
	font-size: 1rem;
	font-weight: 800;
	color: ${themeColor('text-1')};
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
`;

/* Mirrored relative top-right corner inside each player's half for chained War archived piles */
export const ArchivedCornerPile = styled.div`
	display: flex;
	align-items: center;
	gap: 0.375rem;
	padding: 0.25rem 0.5rem;
	border-radius: 0.625rem;
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};
	animation: warArchiveSlide 260ms cubic-bezier(0.22, 1, 0.36, 1) both;

	@keyframes warArchiveSlide {
		from {
			opacity: 0;
			transform: translate(-1.5rem, 1.5rem) scale(0.85);
		}
		to {
			opacity: 1;
			transform: translate(0, 0) scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		animation: none;
	}

	@media (forced-colors: active) {
		border: 1px solid CanvasText;
	}
`;

export const ArchivedMiniCard = styled.div`
	width: 1.5rem;
	flex-shrink: 0;
`;

export const WarCardsStage = styled.div`
	container-type: inline-size;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: clamp(0.5rem, 3cqw, 1.25rem);
	flex: 1;
	min-height: 0;
	padding-block: 0.25rem;
`;

export const BurnRow = styled.div`
	display: flex;
	align-items: center;
	justify-content: center;
	gap: clamp(0.35rem, 2cqw, 0.75rem);
`;

export const DealtBurnCard = styled.div`
	width: clamp(3.25rem, min(20cqw, 13dvh), 6.25rem);
	flex-shrink: 0;
	animation: warDealIn 220ms cubic-bezier(0.22, 1, 0.36, 1) both;

	@keyframes warDealIn {
		from {
			opacity: 0;
			transform: translateY(-0.75rem) scale(0.9);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		animation: none;
	}
`;

export const DeciderCardFrame = styled.div`
	position: relative;
	width: clamp(4.25rem, min(28cqw, 17dvh), 8.25rem);
	flex-shrink: 0;
	transition: transform 180ms ease;

	&[data-revealed='true'] {
		animation: warRevealPop 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
	}

	&[data-winner='true'] {
		transform: translateY(-0.25rem) scale(1.05);
	}

	@keyframes warRevealPop {
		from {
			opacity: 0.6;
			transform: scale(0.9);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;
		animation: none;

		&[data-revealed='true'] {
			animation: none;
		}

		&[data-winner='true'] {
			transform: none;
		}
	}
`;

export const CenterBanner = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 0.375rem;
	padding: 0.75rem 1rem;
	border-radius: 1rem;
	background-color: color-mix(in oklch, ${themeColor('status-warning')} 16%, ${themeColor('surface')});
	border: 2px solid ${themeColor('status-warning')};
	text-align: center;

	&[data-phase='resolved'] {
		background-color: color-mix(in oklch, ${themeColor('status-success')} 14%, ${themeColor('surface')});
		border-color: ${themeColor('status-success')};
	}

	@media (forced-colors: active) {
		background-color: Canvas;
		border: 2px solid Highlight;
	}
`;

export const CenterHeaderRow = styled.div`
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 0.625rem;
	flex-wrap: wrap;
`;

export const WarHeadline = styled.h2`
	margin: 0;
	font-size: clamp(1.25rem, 4.5vw, 1.625rem);
	font-weight: 900;
	letter-spacing: 0.03em;
	color: ${themeColor('text-1')};
`;

export const CountdownNumber = styled.div`
	font-size: clamp(2rem, 7vw, 2.75rem);
	font-weight: 900;
	line-height: 1;
	font-variant-numeric: tabular-nums;
	color: ${themeColor('status-warning')};
	animation: warCountdownPulse 320ms ease-out both;

	@keyframes warCountdownPulse {
		from {
			opacity: 0.4;
			transform: scale(1.28);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		animation: none;
	}

	@media (forced-colors: active) {
		color: Highlight;
	}
`;

export const CenterMessage = styled.p`
	margin: 0;
	font-size: clamp(1rem, 3.5vw, 1.25rem);
	font-weight: 700;
	color: ${themeColor('text-1')};
`;
