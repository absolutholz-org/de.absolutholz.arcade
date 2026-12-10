import { createPatternOverlay } from '@arcade/lib-ui/styles/patterns/patterns.css';
import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { css } from '@linaria/core';

export const tubeContainer = css`
	position: relative;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: flex-end;
	width: clamp(2.2rem, 7.5vw, 4.25rem);
	height: calc(clamp(2.2rem, 7.5vw, 4.25rem) * var(--tube-capacity, 4));
	aspect-ratio: 1 / var(--tube-capacity, 4);
	padding: 0;
	margin: 0;
	background: transparent;
	border: none;
	cursor: pointer;
	outline: none;
	user-select: none;
	-webkit-tap-highlight-color: transparent;

	&[data-fluid='true'] {
		@media (prefers-reduced-motion: no-preference) {
			transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
		}
	}

	&:focus-visible {
		outline: 0.1875rem solid ${themeColor('accent')};
		outline-offset: 0.25rem;
		border-radius: 0.5rem;
	}

	&[data-selected='true'] {
		transform: translateY(-1.25rem);
	}

	/* Non-color completion badge so completed tubes are distinguishable without color */
	&[data-complete='true']::after {
		content: '✓';
		position: absolute;
		top: -0.625rem;
		right: -0.375rem;
		width: 1.125rem;
		height: 1.125rem;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: ${themeColor('status-success')};
		color: oklch(from ${themeColor('status-success')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
		font-size: 0.75rem;
		font-weight: 700;
		line-height: 1;
		pointer-events: none;
		z-index: 4;
	}

	&[data-complete='true'][data-fluid='true']::after {
		@media (prefers-reduced-motion: no-preference) {
			transition:
				transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1),
				opacity 0.2s ease-out;

			@starting-style {
				transform: scale(0.4);
				opacity: 0;
			}
		}
	}

	@media (forced-colors: active) {
		&:focus-visible {
			outline: 2px solid Highlight;
			outline-offset: 0.25rem;
		}

		&[data-selected='true'] {
			outline: 2px solid Highlight;
			outline-offset: 0.1875rem;
			border-radius: 0.5rem;
		}

		&[data-complete='true']::after {
			background-color: Highlight;
			color: HighlightText;
			border: 1px solid ButtonBorder;
		}
	}
`;

export const lip = css`
	position: absolute;
	top: 0;
	left: -0.25rem;
	right: -0.25rem;
	height: 0.375rem;
	border: 3px solid ${themeColor('text-2')};
	border-radius: 0.25rem;
	background: ${themeColor('surface')};
	z-index: 3;
	box-shadow: 0 1px 2px oklch(from ${themeColor('text-1')} l c h / 0.1);
	transition: border-color 0.2s ease, box-shadow 0.2s ease;

	button:hover:not([disabled]) > & {
		border-color: ${themeColor('accent')};
	}

	[data-selected='true'] > & {
		border-color: ${themeColor('accent')};
		box-shadow: 0 0 0.75rem oklch(from ${themeColor('accent')} l c h / 0.45);
	}

	[data-complete='true'] > & {
		border-color: ${themeColor('status-success')};
		box-shadow: 0 0 0.75rem oklch(from ${themeColor('status-success')} l c h / 0.3);
	}

	@media (forced-colors: active) {
		border: 2px solid ButtonBorder;
		background: Canvas;
		box-shadow: none;

		button:hover:not([disabled]) > &,
		[data-selected='true'] > &,
		[data-complete='true'] > & {
			border-color: Highlight;
			box-shadow: none;
		}
	}
`;

export const tubeBody = css`
	position: relative;
	width: 100%;
	height: calc(100% - 0.25rem);
	margin-top: 0.25rem;
	display: flex;
	flex-direction: column-reverse;
	align-items: stretch;
	justify-content: flex-start;
	background: oklch(from ${themeColor('container-1')} l c h / 0.8);
	border: 3px solid ${themeColor('text-2')};
	border-top: none;
	border-radius: 0 0 9999px 9999px;
	overflow: hidden;
	box-shadow:
		inset 0 0.125rem 0.25rem oklch(from ${themeColor('surface')} l c h / 0.2),
		0 0.25rem 0.5rem oklch(from ${themeColor('text-1')} l c h / 0.08);
	transition: border-color 0.2s ease, box-shadow 0.2s ease;

	button:hover:not([disabled]) > & {
		border-color: ${themeColor('accent')};
	}

	[data-selected='true'] > & {
		border-color: ${themeColor('accent')};
		box-shadow:
			0 0 1rem oklch(from ${themeColor('accent')} l c h / 0.45),
			inset 0 0.125rem 0.25rem oklch(from ${themeColor('surface')} l c h / 0.25);
	}

	[data-complete='true'] > & {
		border-color: ${themeColor('status-success')};
		box-shadow: 0 0 0.75rem oklch(from ${themeColor('status-success')} l c h / 0.3);
	}

	&::after {
		content: '';
		position: absolute;
		top: 0;
		left: 0.25rem;
		bottom: 1.5rem;
		width: 0.25rem;
		background: linear-gradient(
			to bottom,
			oklch(from ${themeColor('surface')} l c h / 0.4),
			oklch(from ${themeColor('surface')} l c h / 0.05)
		);
		border-radius: 9999px;
		pointer-events: none;
		z-index: 2;
	}

	@media (forced-colors: active) {
		border: 2px solid ButtonBorder;
		border-top: none;
		background: Canvas;
		box-shadow: none;

		&::after {
			display: none;
		}

		button:hover:not([disabled]) > &,
		[data-selected='true'] > & {
			border-color: Highlight;
			box-shadow: none;
		}

		[data-complete='true'] > & {
			border-color: Highlight;
			border-style: double;
			border-width: 3px;
			border-top: none;
			box-shadow: none;
		}
	}
`;

export const segment = css`
	position: relative;
	width: 100%;
	height: calc(100% / var(--tube-capacity, 4));
	flex-shrink: 0;
	margin: 0;
	padding: 0;
	border: none;
	border-radius: 0;
	overflow: hidden;
	display: flex;
	align-items: center;
	justify-content: center;
	transform-origin: bottom center;
	background-color: ${themeColor('text-3')};
	color: oklch(from ${themeColor('text-3')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
	box-shadow:
		inset 0 2px 4px oklch(from ${themeColor('surface')} l c h / 0.3),
		inset 0 -2px 4px oklch(from ${themeColor('text-1')} l c h / 0.2);

	&[data-color='0'] { --seg-color: ${themeColor('rainbow-1')}; }
	&[data-color='1'] { --seg-color: ${themeColor('rainbow-2')}; }
	&[data-color='2'] { --seg-color: ${themeColor('rainbow-3')}; }
	&[data-color='3'] { --seg-color: ${themeColor('rainbow-4')}; }
	&[data-color='4'] { --seg-color: ${themeColor('rainbow-5')}; }
	&[data-color='5'] { --seg-color: ${themeColor('rainbow-6')}; }
	&[data-color='6'] { --seg-color: ${themeColor('rainbow-7')}; }
	&[data-color='7'] { --seg-color: ${themeColor('rainbow-8')}; }
	&[data-color='8'] { --seg-color: ${themeColor('rainbow-9')}; }
	&[data-color='9'] { --seg-color: ${themeColor('rainbow-10')}; }
	&[data-color='10'] { --seg-color: ${themeColor('rainbow-11')}; }
	&[data-color='11'] { --seg-color: ${themeColor('rainbow-12')}; }

	&[data-color] {
		background-color: var(--seg-color, ${themeColor('text-3')});
		color: oklch(from var(--seg-color, ${themeColor('text-3')}) clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
	}

	&[data-filled='false'] {
		transform: scaleY(0);
		opacity: 0;
		pointer-events: none;
	}

	&[data-filled='true'] {
		transform: scaleY(1);
		opacity: 1;
	}

	&[data-fluid='true'] {
		@media (prefers-reduced-motion: no-preference) {
			transition:
				transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
				opacity 0.18s ease-out;

			/* Subtle sequential stagger for multi-segment pours */
			&[data-filled='true']:nth-child(2) { transition-delay: 0.03s; }
			&[data-filled='true']:nth-child(3) { transition-delay: 0.06s; }
			&[data-filled='true']:nth-child(4) { transition-delay: 0.09s; }

			&[data-filled='false']:nth-child(3) { transition-delay: 0.02s; }
			&[data-filled='false']:nth-child(2) { transition-delay: 0.04s; }
			&[data-filled='false']:nth-child(1) { transition-delay: 0.06s; }

			@starting-style {
				&[data-filled='true'] {
					transform: scaleY(0);
					opacity: 0;
				}
			}
		}
	}

	&::before {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: 1px;
		background: oklch(from ${themeColor('surface')} l c h / 0.25);
		pointer-events: none;
		z-index: 1;
	}

	&[data-top='true']::before {
		height: 0.1875rem;
		background: oklch(from ${themeColor('surface')} l c h / 0.4);
	}

	${createPatternOverlay({ pseudo: 'after', attr: 'data-color', variant: 'tile', tileSize: '1.5rem' })}

	@media (forced-colors: active) {
		background: Canvas;
		color: CanvasText;
		border-top: 1px solid ButtonBorder;
		box-shadow: none;

		&[data-color] {
			background-color: Canvas;
			color: CanvasText;
		}

		&[data-filled='false'] {
			border-top-color: transparent;
		}

		&::before {
			display: none;
		}
	}
`;
