import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { css } from '@linaria/core';
import { styled } from '@linaria/react';

export const PaletteSection = styled.div`
	container-type: inline-size;
	display: flex;
	flex-direction: column;
	gap: 0.75rem;
	width: 100%;
	max-width: 28rem;
	margin: 0 auto;
`;

export const colorToolbar = css`
	&& {
		display: grid;
		grid-template-columns: repeat(var(--color-count, 8), minmax(0, 1fr));
		gap: 0.5rem;
		width: min(100%, calc(var(--color-count, 8) * 3.5rem));
		margin: 0 auto;
		border: 0;
		padding: 0;

		@container (max-width: 26rem) {
			grid-template-columns: repeat(var(--half-cols, 4), minmax(0, 1fr));
			width: min(100%, calc(var(--half-cols, 4) * 3.5rem));
		}

		@media (forced-colors: active) {
			border-color: transparent;
		}
	}
`;

export const ColorButton = styled.button`
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	min-width: 0;
	min-height: 2.75rem;
	aspect-ratio: 1 / 1;
	padding: 0.25rem;
	border-radius: 0.875rem;
	border: 0.125rem solid color-mix(in oklch, ${themeColor('text-1')} 16%, transparent);
	background-color: ${themeColor('container-1')};
	cursor: pointer;
	transition: transform 120ms ease, border-color 120ms ease;

	&:hover:not(:disabled) {
		border-color: ${themeColor('accent')};
		transform: translateY(-0.0625rem);
	}

	&:active:not(:disabled) {
		transform: translateY(0);
	}

	&:focus-visible {
		outline: 0.1875rem solid ${themeColor('accent')};
		outline-offset: 0.125rem;
	}

	&:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	@media (forced-colors: active) {
		border: 0.125rem solid buttonborder;
		background-color: canvas;

		&:focus-visible {
			outline: 0.1875rem solid highlight;
		}
	}
`;

export const actionToolbar = css`
	&& {
		display: grid;
		grid-template-columns: 1fr auto auto;
		gap: 0.5rem;
		align-items: center;
		width: 100%;
		border: 0;
		padding: 0;
		margin: 0;

		@media (forced-colors: active) {
			border-color: transparent;
		}
	}
`;
