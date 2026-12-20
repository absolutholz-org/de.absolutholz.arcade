import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const BoardContainer = styled.div`
	display: flex;
	flex-direction: column;
	justify-content: center;
	gap: 1.25rem;
	width: 100%;
	min-width: 0;
	max-width: min(56rem, 100%);
	margin: 0 auto;
	flex: 1;
	min-height: 0;
	padding: 0.5rem 0.25rem;

	@media (max-width: 600px) {
		gap: 0.875rem;
		padding: 0.25rem 0;
	}
`;

/**
 * Horizontal pan container on narrow viewports (<= 600px) so all 10 base cards
 * stay legible and tappable while the Stock + Waste row remains pinned below.
 */
export const PyramidScrollContainer = styled.div`
	width: 100%;
	min-width: 0;
	max-width: 100%;

	@media (max-width: 600px) {
		overflow-x: auto;
		overflow-y: visible;
		-webkit-overflow-scrolling: touch;
		overscroll-behavior-x: contain;
		padding-inline: 0.25rem;
		padding-bottom: 0.375rem;
	}
`;

/**
 * 20-track half-column grid representing the 3 overlapping TriPeaks pyramids.
 * Each card occupies 2 tracks (`span 2`) so row offsets align cleanly without fractional pixels.
 */
export const PyramidGrid = styled.div`
	display: grid;
	grid-template-columns: repeat(20, minmax(0, 1fr));
	column-gap: 0.125rem;
	align-items: start;
	width: 100%;
	min-width: 0;

	@media (max-width: 600px) {
		min-width: 34rem;
		column-gap: 0.125rem;
		margin-inline: auto;
	}
`;

export const PyramidSlotCell = styled.div`
	position: relative;
	width: 100%;
	min-width: 0;
	transition: transform 120ms ease, opacity 120ms ease;

	/* Row placement & vertical overlap */
	&[data-row='0'] {
		grid-row: 1;
		z-index: 1;
	}
	&[data-row='1'] {
		grid-row: 2;
		z-index: 2;
		margin-top: -62%;
	}
	&[data-row='2'] {
		grid-row: 3;
		z-index: 3;
		margin-top: -62%;
	}
	&[data-row='3'] {
		grid-row: 4;
		z-index: 4;
		margin-top: -62%;
	}

	/* Static half-column positions (0..18) spanning 2 tracks each */
	&[data-col='0'] {
		grid-column: 1 / span 2;
	}
	&[data-col='1'] {
		grid-column: 2 / span 2;
	}
	&[data-col='2'] {
		grid-column: 3 / span 2;
	}
	&[data-col='3'] {
		grid-column: 4 / span 2;
	}
	&[data-col='4'] {
		grid-column: 5 / span 2;
	}
	&[data-col='5'] {
		grid-column: 6 / span 2;
	}
	&[data-col='6'] {
		grid-column: 7 / span 2;
	}
	&[data-col='7'] {
		grid-column: 8 / span 2;
	}
	&[data-col='8'] {
		grid-column: 9 / span 2;
	}
	&[data-col='9'] {
		grid-column: 10 / span 2;
	}
	&[data-col='10'] {
		grid-column: 11 / span 2;
	}
	&[data-col='11'] {
		grid-column: 12 / span 2;
	}
	&[data-col='12'] {
		grid-column: 13 / span 2;
	}
	&[data-col='13'] {
		grid-column: 14 / span 2;
	}
	&[data-col='14'] {
		grid-column: 15 / span 2;
	}
	&[data-col='15'] {
		grid-column: 16 / span 2;
	}
	&[data-col='16'] {
		grid-column: 17 / span 2;
	}
	&[data-col='17'] {
		grid-column: 18 / span 2;
	}
	&[data-col='18'] {
		grid-column: 19 / span 2;
	}

	&[data-covered='true'] {
		opacity: 0.88;
		pointer-events: none;
	}

	&[data-playable='true']:hover {
		transform: translateY(-0.1875rem);
		z-index: 6;
	}

	&[data-playable='true']:focus-within {
		z-index: 6;
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;

		&[data-playable='true']:hover {
			transform: none;
		}
	}

	@media (forced-colors: active) {
		&[data-covered='true'] {
			opacity: 1;
		}
	}
`;

export const DeckRow = styled.div`
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 1.5rem;
	width: 100%;
	min-width: 0;
	padding-top: 0.25rem;

	@media (max-width: 600px) {
		gap: 1rem;
	}
`;

export const DeckPileCell = styled.div`
	position: relative;
	width: clamp(3.75rem, 12vw, 5.75rem);
	min-width: 0;
`;

export const StockBadge = styled.span`
	position: absolute;
	bottom: 0.25rem;
	right: 0.25rem;
	padding: 0.0625rem 0.375rem;
	border-radius: 999px;
	background-color: ${themeColor('surface')};
	color: ${themeColor('text-1')};
	border: 1px solid ${themeColor('container-2')};
	font-size: 0.75rem;
	font-weight: 700;
	line-height: 1.2;
	pointer-events: none;
	z-index: 2;

	@media (max-width: 600px) {
		font-size: 0.625rem;
		padding: 0.0625rem 0.25rem;
		bottom: 0.125rem;
		right: 0.125rem;
	}
`;

export const DialogActions = styled.div`
	display: flex;
	flex-wrap: wrap;
	justify-content: flex-end;
	gap: 0.75rem;
	width: 100%;
`;

export const MobileHiddenSuffix = styled.span`
	@media (max-width: 480px) {
		display: none;
	}
`;
