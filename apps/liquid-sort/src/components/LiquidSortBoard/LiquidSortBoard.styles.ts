import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { css } from '@linaria/core';

export const boardWrapper = css`
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	width: 100%;
	padding: 0.25rem;
`;

export const rackContainer = css`
	display: grid;
	justify-content: center;
	justify-items: center;
	align-items: end;
	width: fit-content;
	max-width: 100%;
	gap: 1.5rem 0.75rem;
	padding: 1.75rem 1.25rem 1.25rem;
	border-radius: 1.25rem;
	background: ${themeColor('container-1')};
	box-shadow: inset 0 0.125rem 0.375rem oklch(from ${themeColor('text-1')} l c h / 0.05);

	@media (forced-colors: active) {
		background: Canvas;
		border: 2px solid ButtonBorder;
		box-shadow: none;
	}

	@media (min-width: 640px) {
		gap: 1.75rem 1rem;
		padding: 2rem 2rem 1.5rem;
	}

	@media (max-width: 360px) {
		gap: 1.25rem 0.375rem;
		padding: 1.5rem 0.5rem 1rem;
	}

	/* Balanced 2-row grid by default; smaller racks expand to a single row at their breakpoint */
	grid-template-columns: repeat(var(--rack-cols-narrow, 3), auto);

	&[data-single-row-at='sm'] {
		@media (min-width: 480px) {
			grid-template-columns: repeat(var(--rack-cols-wide, 6), auto);
		}
	}

	&[data-single-row-at='lg'] {
		@media (min-width: 860px) {
			grid-template-columns: repeat(var(--rack-cols-wide, 8), auto);
		}
	}
`;
