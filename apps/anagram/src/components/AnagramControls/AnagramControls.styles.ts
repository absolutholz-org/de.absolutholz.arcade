import { focusVisibleRing } from '@arcade/lib-ui/styles/focus.css';
import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { css } from '@linaria/core';
import { styled } from '@linaria/react';

export const ControlsContainer = styled.div`
	width: 100%;
	max-width: 36rem;
	margin-top: 0;
	margin-inline: auto;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 0.5rem;
`;

export const actionsToolbar = css`
	flex-wrap: wrap;
	width: 100%;
	max-width: 36rem;
	gap: 0.5rem;

	@media (forced-colors: active) {
		border-color: transparent;
	}
`;

export const ActionButton = styled.button`
	flex: 0 1 5.5rem;
	min-width: 5rem;
	min-height: 3.25rem;
	height: auto;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 0.25rem;
	padding: 0.375rem 0.5rem;
	border: 1px solid ${themeColor('container-2')};
	border-radius: var(--radius-sm);
	background-color: ${themeColor('container-1')};
	color: ${themeColor('text-1')};
	touch-action: manipulation;
	transition:
		background-color 150ms ease,
		color 150ms ease,
		opacity 150ms ease;

	&[data-variant='primary'] {
		flex: 1 1 7rem;
		min-width: 6.5rem;
		max-width: 11rem;
	}

	> span {
		font-size: 0.6875rem;
		font-weight: 600;
		line-height: 1.15;
		white-space: normal;
		word-break: normal;
		overflow-wrap: break-word;
		max-width: 100%;
		padding: 0 0.125rem;
		text-align: center;
	}

	&:hover:not(:disabled) {
		background-color: ${themeColor('container-2')};
	}

	&:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}

	${focusVisibleRing}

	&[data-variant='primary'] {
		background-color: ${themeColor('accent')};
		border-color: ${themeColor('accent')};
		color: ${themeColor('accent-contrast')};

		&:hover:not(:disabled) {
			background-color: oklch(from ${themeColor('accent')} calc(l + 0.04) c h);
			border-color: oklch(from ${themeColor('accent')} calc(l + 0.04) c h);
		}

		${focusVisibleRing}

		&:disabled {
			opacity: 0.35;
			cursor: not-allowed;
		}
	}

	@media (min-width: 640px) {
		flex-direction: row;
		flex: 1 1 0;
		min-height: 2.75rem;
		gap: 0.375rem;
		padding: 0.5rem;

		> span {
			font-size: 0.8125rem;
			white-space: nowrap;
		}
	}
`;
