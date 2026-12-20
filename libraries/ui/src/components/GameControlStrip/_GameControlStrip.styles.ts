import { styled } from '@linaria/react';
import { focusVisibleRing } from '../../styles/focus.css';
import { themeColor } from '../../styles/theme/theme.utils';
import { Toolbar } from '../Toolbar';

export const ControlBar = styled(Toolbar)`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: center;
	width: 100%;
	min-width: 0;
	max-width: min(var(--game-toolbar-max-width, 36rem), 100%);
	flex-shrink: 1;
	margin-inline: auto;
	gap: 0.5rem;

	@media (max-width: 480px) {
		/* Bump specificity above Toolbar[data-size='md'] so compact 0.25rem gap applies and wraps on narrow phones */
		&& {
			gap: 0.25rem;
			flex-wrap: wrap;
			justify-content: center;
			padding-inline: 0;
			min-width: 0;
			max-width: 100%;
		}
	}

	/* Flatten control groups on very narrow phones so 6 buttons wrap evenly into a balanced 3×2 layout */
	@media (max-width: 380px) {
		&& {
			gap: 0.375rem;
			max-width: 11rem;
		}

		&& > [role='group'] {
			display: contents;
		}
	}

	&[data-align='start'] {
		justify-content: flex-start;
	}

	&[data-align='center'] {
		justify-content: center;
	}

	&[data-align='end'] {
		justify-content: flex-end;
	}

	&[data-align='between'] {
		justify-content: space-between;
	}
`;

export const ControlGroup = styled.div`
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: 0.5rem;
	flex-wrap: wrap;

	@media (max-width: 480px) {
		gap: 0.25rem;
		flex-wrap: wrap;
		min-width: 0;
	}
`;

export const Divider = styled.hr`
	width: 1px;
	height: 1.5rem;
	border: 0;
	margin: 0 0.125rem;
	background-color: ${themeColor('container-2')};
	flex-shrink: 0;
	align-self: center;

	@media (max-width: 480px) {
		display: none;
	}
`;

export const ActionButton = styled.button`
	flex: 0 0 auto;
	min-height: 2.75rem;
	min-width: 2.75rem;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: 0.375rem;
	padding: 0.5rem;
	border: 1px solid ${themeColor('container-2')};
	border-radius: var(--radius-sm);
	background-color: ${themeColor('container-1')};
	color: ${themeColor('text-1')};
	touch-action: manipulation;
	transition: background-color 150ms ease, color 150ms ease, opacity 150ms ease, border-color 150ms ease;
	cursor: pointer;

	> span {
		font-size: 0.75rem;
		font-weight: 600;
		line-height: 1.15;
		white-space: nowrap;
		text-align: center;
	}

	/* Collapse text on compact mobile screens when specified */
	@media (max-width: 639px) {
		&[data-collapse-mobile='true'] {
			width: 2.75rem;
			height: 2.75rem;
			padding: 0;

			> span:not([aria-hidden='true']) {
				display: none;
			}
		}
	}

	/* Keep 6-button mobile rows centered without horizontal clipping at ~375px while preserving 44×44px targets */
	@media (max-width: 480px) {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.375rem;
		gap: 0.25rem;

		&[data-collapse-mobile='true'] {
			width: 2.75rem;
			height: 2.75rem;
			padding: 0;
		}
	}

	&:hover:not(:disabled) {
		background-color: ${themeColor('container-2')};
	}

	&:disabled {
		opacity: 0.35;
		cursor: not-allowed;
	}

	/* Constructive buttons: Ghost / subtle outline style */
	&[data-action-style='constructive'] {
		background-color: transparent;
		border-color: ${themeColor('container-2')};

		&:hover:not(:disabled) {
			background-color: ${themeColor('container-1')};
		}
	}

	/* Destructive / session lifecycle buttons: Outlined subtle accent */
	&[data-action-style='destructive'] {
		background-color: ${themeColor('container-1')};
		border-color: ${themeColor('container-2')};

		&:hover:not(:disabled) {
			border-color: ${themeColor('status-danger')};
			background-color: ${themeColor('container-2')};
		}
	}

	${focusVisibleRing}

	@media (min-width: 640px) {
		min-height: 2.75rem;
		min-width: 4.5rem;
		gap: 0.5rem;
		padding: 0.5rem 0.875rem;

		> span {
			font-size: 0.8125rem;
		}
	}
`;

export const GameControlStrip = ControlBar;
export const GameControls = ControlBar;
