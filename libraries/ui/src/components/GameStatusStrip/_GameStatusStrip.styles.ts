import { styled } from '@linaria/react';
import { themeColor } from '../../styles/theme/theme.utils';

export const GameStatusStrip = styled.div`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: center;
	row-gap: var(--space-xs, 0.375rem);
	column-gap: var(--space-md, 0.875rem);
	width: 100%;
	background-color: transparent;
	font-variant-numeric: tabular-nums;

	@media (min-width: 640px) {
		column-gap: var(--space-lg, 1.25rem);
	}

	> .game-status-metric {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		font-size: 0.875rem;
		font-weight: 600;
		white-space: nowrap;
		color: ${themeColor('text-1')};

		@media (max-width: 480px) {
			white-space: normal;
			text-align: center;
		}

		&[data-state='warning'],
		&[data-state='danger'] {
			color: ${themeColor('status-danger')};
		}

		&[data-state='solved'] {
			color: ${themeColor('status-success')};
		}
	}

	> .game-status-item {
		display: inline-flex;
		align-items: baseline;
		gap: 0.25rem;
		font-size: 0.75rem;
		white-space: nowrap;
		color: ${themeColor('text-2')};

		@media (min-width: 640px) {
			gap: 0.375rem;
			font-size: 0.875rem;
		}

		> .game-status-value {
			font-size: 0.875rem;
			font-weight: 800;
			color: ${themeColor('text-1')};

			@media (min-width: 640px) {
				font-size: 1rem;
			}

			&[data-highlight='true'] {
				color: ${themeColor('accent')};
			}
		}

		&[data-state='warning'] > .game-status-value,
		&[data-state='danger'] > .game-status-value {
			color: ${themeColor('status-danger')};
		}

		&[data-state='solved'] > .game-status-value {
			color: ${themeColor('status-success')};
		}
	}
`;
