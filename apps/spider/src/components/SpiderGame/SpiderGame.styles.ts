import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const BoardContainer = styled.div`
	display: flex;
	flex-direction: column;
	gap: 0.75rem;
	width: 100%;
	min-width: 0;
	max-width: 68rem;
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

	@media (max-width: 600px) {
		gap: 0.125rem;
	}
`;

export const TopRowSpacer = styled.div`
	min-width: 0;
	pointer-events: none;
`;

export const TableauGrid = styled.div`
	display: grid;
	grid-template-columns: repeat(10, minmax(0, 1fr));
	gap: 0.375rem;
	align-items: start;
	width: 100%;
	min-width: 0;
	flex: 1;
	min-height: 0;

	@media (max-width: 600px) {
		gap: 0.125rem;
	}
`;

export const PileCell = styled.div`
	position: relative;
	width: 100%;
	min-width: 0;
	border-radius: 0.5rem;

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
		font-size: 0.5625rem;
		padding: 0.0625rem 0.1875rem;
		bottom: 0.125rem;
		right: 0.125rem;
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
