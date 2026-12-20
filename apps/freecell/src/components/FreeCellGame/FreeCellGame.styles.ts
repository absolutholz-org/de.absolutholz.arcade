import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const BoardContainer = styled.div`
	display: flex;
	flex-direction: column;
	gap: 0.75rem;
	width: 100%;
	min-width: 0;
	max-width: 62rem;
	margin: 0 auto;
	flex: 1;
	min-height: 0;
	padding: 0.25rem;

	@media (max-width: 600px) {
		gap: 0.5rem;
		padding: 0;
	}

	@media (max-width: 480px) {
		gap: 0.375rem;
		padding: 0;
	}
`;

export const TopRowGrid = styled.div`
	display: grid;
	grid-template-columns: repeat(8, minmax(0, 1fr));
	gap: 0.5rem;
	align-items: start;
	width: 100%;
	min-width: 0;

	@media (max-width: 600px) {
		gap: 0.1875rem;
	}

	@media (max-width: 480px) {
		gap: 0.125rem;
	}
`;

export const ExpertSpacer = styled.div`
	grid-column: span 2;
	min-width: 0;
	pointer-events: none;
`;

export const TableauGrid = styled.div`
	display: grid;
	grid-template-columns: repeat(8, minmax(0, 1fr));
	gap: 0.5rem;
	align-items: start;
	width: 100%;
	min-width: 0;
	flex: 1;
	min-height: 0;

	@media (max-width: 600px) {
		gap: 0.1875rem;
	}

	@media (max-width: 480px) {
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

export const DraggableCardWrapper = styled.div`
	width: 100%;
	min-width: 0;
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
