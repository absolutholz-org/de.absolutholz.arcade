import { styled } from '@linaria/react';

export const ColorblindPattern = styled.svg`
	position: absolute;
	inset: 0;
	display: block;
	width: 100%;
	height: 100%;
	pointer-events: none;
	color: inherit;

	&[data-variant='tile'] {
		opacity: 0.6;
	}

	&[data-variant='region'] {
		opacity: 0.24;
	}

	@media (prefers-contrast: more) {
		&[data-variant='tile'] {
			opacity: 0.85;
		}

		&[data-variant='region'] {
			opacity: 0.45;
		}
	}

	/* Forced Colors Mode (Windows High Contrast): keep geometric patterns clearly visible */
	@media (forced-colors: active) {
		color: CanvasText;
		opacity: 0.9;

		&[data-variant='tile'],
		&[data-variant='region'] {
			opacity: 0.9;
		}
	}
`;
