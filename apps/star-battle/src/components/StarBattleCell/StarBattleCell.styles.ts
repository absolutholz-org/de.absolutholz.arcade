import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const PatternLayer = styled.span`
	position: absolute;
	inset: 0;
	display: block;
	pointer-events: none;
	color: ${themeColor('text-1')};
	z-index: 0;

	&[data-visible='false'] {
		display: none;
	}

	/* Dim optional region pattern under X marks and hide it behind Stars so placed tokens stay crisp */
	[data-state='mark'] > & {
		opacity: 0.5;
	}

	[data-state='token'] > & {
		opacity: 0;
	}

	/* Forced Colors Mode: force geometric region patterns visible even when user toggle is off */
	@media (forced-colors: active) {
		display: block;
		color: CanvasText;
		opacity: 1;

		&[data-visible='false'] {
			display: block;
		}

		[data-state='mark'] > & {
			opacity: 0.35;
		}

		[data-state='token'] > & {
			opacity: 0;
		}
	}
`;

export const CellButton = styled.button`
	position: relative;
	width: 100%;
	height: 100%;
	aspect-ratio: 1 / 1;
	display: flex;
	align-items: center;
	justify-content: center;
	border-style: solid;
	border-width: 1px;
	border-color: oklch(from ${themeColor('text-1')} l c h / 0.16);
	color: ${themeColor('text-1')};
	padding: 0;
	margin: 0;
	cursor: pointer;
	user-select: none;
	touch-action: none;
	transition: background-color 150ms ease, transform 120ms ease, box-shadow 150ms ease;

	@media (prefers-reduced-motion: reduce) {
		transition: none;
	}

	&:hover {
		filter: brightness(0.97);
	}

	&:focus-visible,
	&[data-focused='true']:focus {
		outline: 3px solid ${themeColor('accent')};
		outline-offset: -3px;
		box-shadow: 0 0 0 2px ${themeColor('surface')}, inset 0 0 0 1px ${themeColor('accent')};
		z-index: 10;
	}

	/* Dynamic border thickness matching region boundaries */
	&[data-border-top='thick'] {
		border-top-width: 2.5px;
		border-top-color: ${themeColor('text-1')};
	}

	&[data-border-bottom='thick'] {
		border-bottom-width: 2.5px;
		border-bottom-color: ${themeColor('text-1')};
	}

	&[data-border-left='thick'] {
		border-left-width: 2.5px;
		border-left-color: ${themeColor('text-1')};
	}

	&[data-border-right='thick'] {
		border-right-width: 2.5px;
		border-right-color: ${themeColor('text-1')};
	}

	/* Region palette: subtle alpha over surface so all 12 hues stay true while X marks and Stars pop */
	&[data-region] {
		background-color: oklch(from var(--region-color, ${themeColor('surface')}) l c h / 0.26);
	}
	&[data-region='0'] { --region-color: ${themeColor('rainbow-1')}; }
	&[data-region='1'] { --region-color: ${themeColor('rainbow-2')}; }
	&[data-region='2'] { --region-color: ${themeColor('rainbow-3')}; }
	&[data-region='3'] { --region-color: ${themeColor('rainbow-4')}; }
	&[data-region='4'] { --region-color: ${themeColor('rainbow-5')}; }
	&[data-region='5'] { --region-color: ${themeColor('rainbow-6')}; }
	&[data-region='6'] { --region-color: ${themeColor('rainbow-7')}; }
	&[data-region='7'] { --region-color: ${themeColor('rainbow-8')}; }
	&[data-region='8'] { --region-color: ${themeColor('rainbow-9')}; }
	&[data-region='9'] { --region-color: ${themeColor('rainbow-10')}; }
	&[data-region='10'] { --region-color: ${themeColor('rainbow-11')}; }
	&[data-region='11'] { --region-color: ${themeColor('rainbow-12')}; }

	/* Base icon scaling and placement (direct child Star / XMark SVGs only) */
	& > svg {
		display: block;
		aspect-ratio: 1 / 1;
		flex-shrink: 0;
		pointer-events: none;
		position: relative;
		animation: iconPop 130ms cubic-bezier(0.175, 0.885, 0.32, 1.275);
	}

	@keyframes iconPop {
		0% {
			transform: scale(0.65);
			opacity: 0;
		}
		100% {
			transform: scale(1);
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		& > svg {
			animation: none;
		}
	}

	/* State styling */
	&[data-state='empty'] {
		color: transparent;
	}

	&[data-state='mark'] {
		color: ${themeColor('text-1')};
		z-index: 1;

		& > svg {
			width: clamp(1.125rem, 58%, 2.5rem);
			height: clamp(1.125rem, 58%, 2.5rem);
			opacity: 0.92;
			filter: drop-shadow(0 1px 1px oklch(from ${themeColor('surface')} l c h / 0.65));
		}
	}

	&[data-state='token'] {
		color: ${themeColor('medal-gold')};
		z-index: 2;

		&::after {
			content: '';
			position: absolute;
			inset: 8%;
			border-radius: 9999px;
			background: radial-gradient(
				circle,
				oklch(from ${themeColor('surface')} l c h / 0.88) 0%,
				oklch(from ${themeColor('surface')} l c h / 0.55) 55%,
				transparent 75%
			);
			pointer-events: none;
			z-index: 0;
		}

		& > svg {
			width: clamp(1.125rem, 62%, 2.75rem);
			height: clamp(1.125rem, 62%, 2.75rem);
			z-index: 1;
			filter: drop-shadow(0 0 1.5px oklch(from ${themeColor('text-1')} 0.12 0.01 h / 0.95))
				drop-shadow(0 1px 2px oklch(from ${themeColor('text-1')} 0.12 0.01 h / 0.7));
		}
	}

	/* Soft error conflict state derived from semantic status-danger token */
	&[data-conflict='true'] {
		background-color: color-mix(in oklch, ${themeColor('status-danger')} 22%, ${themeColor('surface')}) !important;
		color: ${themeColor('status-danger')} !important;
		box-shadow: inset 0 0 0 2px ${themeColor('status-danger')};
		animation: conflictShake 240ms ease-in-out;

		& > svg {
			filter: drop-shadow(0 1px 2px oklch(from ${themeColor('text-1')} l c h / 0.45));
		}
	}

	@keyframes conflictShake {
		0%, 100% { transform: translateX(0); }
		25% { transform: translateX(-2px); }
		75% { transform: translateX(2px); }
	}

	@media (forced-colors: active) {
		background-color: Canvas;
		color: CanvasText;
		border-color: ButtonBorder;
		box-shadow: none;

		&[data-region] {
			background-color: Canvas;
		}

		&[data-border-top='thick'] {
			border-top-color: CanvasText;
		}

		&[data-border-bottom='thick'] {
			border-bottom-color: CanvasText;
		}

		&[data-border-left='thick'] {
			border-left-color: CanvasText;
		}

		&[data-border-right='thick'] {
			border-right-color: CanvasText;
		}

		&[data-state='mark'] {
			color: CanvasText;

			& > svg {
				opacity: 1;
				filter: none;
			}
		}

		&[data-state='token'] {
			color: Highlight;

			&::after {
				display: none;
			}

			& > svg {
				filter: none;
			}
		}

		&[data-conflict='true'] {
			background-color: Canvas !important;
			color: Mark !important;
			box-shadow: none;
			outline: 2px dashed Mark;
			outline-offset: -3px;
			z-index: 5;

			& > svg {
				filter: none;
			}
		}

		&:focus-visible,
		&[data-focused='true']:focus {
			outline: 2px solid Highlight;
			outline-offset: -3px;
			box-shadow: none;
			z-index: 10;
		}
	}
`;
