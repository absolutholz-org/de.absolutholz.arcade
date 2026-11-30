import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { css } from '@linaria/core';
import { styled } from '@linaria/react';

export const PlayArea = styled.div`
	container-type: inline-size;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 0.375rem;
	width: 100%;
	max-width: 38rem;
	margin: 0 auto;
`;

export const StagedTray = styled.fieldset`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: center;
	gap: 0.5rem;
	width: 100%;
	min-height: 3.75rem;
	margin: 0;
	padding: 0.375rem 0.625rem;
	border-radius: var(--radius-md);
	border: 1px solid ${themeColor('container-2')};
	background-color: ${themeColor('container-1')};

	& button {
		width: 3rem;
		padding-inline: 0;
		font-size: 1.25rem;
		font-weight: 700;
	}
`;

export const FeedbackBanner = styled.output`
	display: block;
	min-height: 1.25rem;
	font-size: 0.8125rem;
	line-height: 1.25rem;
	font-weight: 600;
	text-align: center;
	color: ${themeColor('text-2')};

	&[data-kind='accepted'] {
		color: ${themeColor('accent')};
	}
`;

export const rackToolbar = css`
	&& {
		--cols: var(--tile-count, 7);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		width: min(100%, calc(var(--cols) * 3.75rem));
		min-height: 3.25rem;
		margin: 0 auto;
		padding: 0;
		border: 0;

		@container (max-width: 32rem) {
			--cols: var(--half-cols, 4);
		}

		& > button {
			flex: 0 0 calc((100% - (var(--cols) - 1) * 0.5rem) / var(--cols));
			min-width: 0;
			padding-inline: 0.25rem;
			font-size: 1.375rem;
			font-weight: 700;
		}

		@media (forced-colors: active) {
			border-color: transparent;
		}
	}
`;
