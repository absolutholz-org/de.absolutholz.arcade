import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const BoardContainer = styled.div`
	display: flex;
	flex-direction: column;
	gap: 0.75rem;
	width: 100%;
	min-width: 0;
	max-width: min(68rem, 100%);
	margin: 0 auto;
	flex: 1;
	min-height: 0;
	padding: 0.25rem;

	@media (max-width: 600px) {
		gap: 0.5rem;
		padding: 0;
	}
`;

export const TopRowGrid = styled.div`
	display: grid;
	grid-template-columns: repeat(10, minmax(0, 1fr));
	gap: 0.375rem;
	align-items: start;
	width: 100%;
	min-width: 0;

	/* Stacked full-width mobile top bar: label -> 8 full-width set slots -> clear Deal button */
	@media (max-width: 600px) {
		grid-template-columns: repeat(8, minmax(0, 1fr));
		gap: 0.25rem;
		width: 100%;
		min-width: 0;
		max-width: 100%;
	}
`;

export const TopRowSpacer = styled.div`
	min-width: 0;
	pointer-events: none;

	@media (max-width: 600px) {
		display: none;
	}
`;

export const MobileCompletedHeading = styled.div`
	display: none;

	@media (max-width: 600px) {
		display: block;
		grid-column: 1 / -1;
		width: 100%;
		min-width: 0;
		font-size: 0.75rem;
		font-weight: 600;
		line-height: 1.25;
		color: ${themeColor('text-2')};
	}
`;

export const MobileDealRow = styled.div`
	display: none;

	@media (max-width: 600px) {
		display: flex;
		justify-content: center;
		grid-column: 1 / -1;
		width: 100%;
		min-width: 0;
		margin-top: 0.25rem;

		> button {
			width: 100%;
			max-width: 100%;
		}
	}
`;

export const TableauScrollContainer = styled.div`
	width: 100%;
	min-width: 0;
	max-width: 100%;
	flex: 1;
	min-height: 0;

	@media (max-width: 600px) {
		overflow-x: auto;
		overflow-y: visible;
		scroll-snap-type: x proximity;
		-webkit-overflow-scrolling: touch;
		overscroll-behavior-x: contain;
		padding-bottom: 0.5rem;
	}
`;

export const TableauGrid = styled.div`
	display: grid;
	grid-template-columns: repeat(10, minmax(0, 1fr));
	gap: 0.375rem;
	align-items: start;
	width: 100%;
	min-width: 0;

	@media (max-width: 600px) {
		grid-template-columns: repeat(10, minmax(3.25rem, 1fr));
		gap: 0.25rem;
		width: max-content;
		min-width: 100%;
	}
`;

export const PileCell = styled.div`
	position: relative;
	width: 100%;
	min-width: 0;
	border-radius: 0.5rem;

	&[data-desktop-stock='true'] {
		@media (max-width: 600px) {
			display: none;
		}
	}

	&[data-tableau-col='true'] {
		@media (max-width: 600px) {
			scroll-snap-align: start;
		}
	}

	&[data-drop-target='true'] {
		outline: 2px dashed ${themeColor('accent')};
		outline-offset: 2px;
	}

	@media (forced-colors: active) {
		&[data-drop-target='true'] {
			outline: 2px dashed Highlight;
		}
	}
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
	font-size: 0.6875rem;
	font-weight: 700;
	line-height: 1.2;
	pointer-events: none;
	z-index: 2;

	&[data-blocked='true'] {
		background-color: ${themeColor('status-warning')};
		color: ${themeColor('surface')};
		border-color: ${themeColor('status-warning')};
	}

	@media (max-width: 600px) {
		font-size: 0.75rem;
		padding: 0.125rem 0.4375rem;
		white-space: nowrap;
		inset: 0;
		margin: auto;
		width: fit-content;
		height: fit-content;
	}
`;

export const DraggableCardWrapper = styled.div`
	width: 100%;
	min-width: 0;

	/* Tighten face-down card overlap while keeping every face-down card individually countable */
	&[data-face-down='true'] + & {
		margin-top: calc(var(--cascade-card-height, 140%) * -1 + 0.625rem);
	}

	/* Visually distinguish blocked cross-suit face-up prefixes from movable same-suit runs */
	&[data-blocked='true'] {
		opacity: 0.78;
		filter: saturate(0.75);
	}

	@media (forced-colors: active) {
		&[data-blocked='true'] {
			opacity: 1;
			filter: none;
		}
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
