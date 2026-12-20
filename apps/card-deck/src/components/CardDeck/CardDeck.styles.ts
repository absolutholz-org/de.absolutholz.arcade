import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { css } from '@linaria/core';

export const wrapper = css`
	display: flex;
	flex-direction: column;
	gap: 1.25rem;
	width: 100%;
	max-width: 64rem;
	margin-inline: auto;
	padding-block: 0.25rem 1rem;
`;

export const topBar = css`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 0.75rem;
`;

export const presetRow = css`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.75rem;
	width: 100%;
	justify-content: space-between;
`;

export const presetScroll = css`
	max-width: 100%;
	overflow-x: auto;
	padding-block: 0.125rem;
`;

export const statusBadges = css`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.5rem;
`;

export const utilityButtons = css`
	display: flex;
	align-items: center;
	gap: 0.5rem;
`;

export const tabletopSurface = css`
	display: grid;
	grid-template-columns: minmax(7rem, 9.5rem) minmax(0, 1fr);
	gap: 1.5rem;
	align-items: start;
	padding: 1.25rem;
	border-radius: 1rem;
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};

	@media (max-width: 640px) {
		grid-template-columns: 1fr;
		justify-items: center;
		padding: 1rem;
		gap: 1.25rem;
	}

	@media (forced-colors: active) {
		border: 2px solid CanvasText;
	}
`;

export const shoeColumn = css`
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 0.625rem;
	width: 100%;
	max-width: 9.5rem;
`;

export const sectionCaption = css`
	font-size: 0.8125rem;
	font-weight: 600;
	color: ${themeColor('text-2')};
	text-transform: uppercase;
	letter-spacing: 0.04em;
	margin: 0;
`;

export const shoeStack = css`
	width: 100%;
	min-width: 44px;
	min-height: 44px;
`;

export const shoeHint = css`
	font-size: 0.8125rem;
	color: ${themeColor('text-2')};
	text-align: center;
	margin: 0;
	line-height: 1.35;
`;

export const stageColumn = css`
	display: flex;
	flex-direction: column;
	gap: 0.75rem;
	width: 100%;
	min-width: 0;
`;

export const stageHeader = css`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 0.5rem;
`;

export const stageHint = css`
	font-size: 0.875rem;
	color: ${themeColor('text-2')};
	margin: 0;
`;

export const singleCardStage = css`
	display: grid;
	grid-template-columns: minmax(7.5rem, 11rem);
	justify-content: start;

	@media (max-width: 640px) {
		justify-content: center;
	}
`;

export const handSpreadGrid = css`
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(5.25rem, 8.25rem));
	gap: 0.75rem;
	width: 100%;
	align-items: start;

	@media (max-width: 640px) {
		grid-template-columns: repeat(auto-fit, minmax(4.5rem, 6.75rem));
		justify-content: center;
		gap: 0.5rem;
	}
`;

export const emptyStageSlot = css`
	width: 100%;
	max-width: 9.5rem;
`;

export const controlsPanel = css`
	display: flex;
	flex-direction: column;
	gap: 0.875rem;
	padding: 1rem 1.25rem;
	border-radius: 0.875rem;
	background-color: ${themeColor('surface')};
	border: 1px solid ${themeColor('container-2')};

	@media (forced-colors: active) {
		border: 1px solid CanvasText;
	}
`;

export const primaryActions = css`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.75rem;
`;

export const dealConfigRow = css`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 1rem;
`;

export const configGroup = css`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.5rem;
`;

export const configLabel = css`
	font-size: 0.875rem;
	font-weight: 600;
	color: ${themeColor('text-2')};
`;

export const historySection = css`
	display: flex;
	flex-direction: column;
	gap: 0.625rem;
	padding: 1rem 1.25rem;
	border-radius: 0.875rem;
	background-color: ${themeColor('surface')};
	border: 1px solid ${themeColor('container-2')};

	@media (forced-colors: active) {
		border: 1px solid CanvasText;
	}
`;

export const historyHeader = css`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 0.5rem;
`;

export const historyStripScroll = css`
	width: 100%;
	overflow-x: auto;
	padding-block: 0.25rem 0.5rem;
`;

export const historyCascadeTrack = css`
	display: inline-flex;
	min-width: max-content;
`;

export const historyCardWrapper = css`
	width: 4.25rem;
	flex: 0 0 4.25rem;
`;

export const historyEmptyText = css`
	font-size: 0.875rem;
	color: ${themeColor('text-2')};
	margin: 0;
`;

export const jokerFace = css`
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	width: 100%;
	height: 100%;
	padding: 0.35rem;
	color: ${themeColor('text-1')};

	&[data-joker-color='red'] {
		color: ${themeColor('status-danger')};
	}

	@media (forced-colors: active) {
		color: CanvasText;

		&[data-joker-color='red'] {
			color: CanvasText;
		}
	}
`;

export const jokerCorner = css`
	font-size: 0.7rem;
	font-weight: 800;
	letter-spacing: 0.04em;
	line-height: 1;
	align-self: flex-start;
`;

export const jokerCornerBottom = css`
	font-size: 0.7rem;
	font-weight: 800;
	letter-spacing: 0.04em;
	line-height: 1;
	align-self: flex-end;
	transform: rotate(180deg);
`;

export const jokerCenter = css`
	display: flex;
	align-items: center;
	justify-content: center;
	flex: 1;

	svg {
		width: 52%;
		height: auto;
		max-width: 2.5rem;
		fill: currentColor;
	}
`;

export const touchTargetCard = css`
	min-width: 44px;
	min-height: 44px;

	@media (prefers-reduced-motion: reduce) {
		transition: none;
		animation: none;
	}
`;
