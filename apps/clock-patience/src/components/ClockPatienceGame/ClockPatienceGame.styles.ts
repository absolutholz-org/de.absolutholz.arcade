import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const StatusMetaGroup = styled.div`
	display: inline-flex;
	align-items: center;
	gap: 0.375rem;
	flex-wrap: wrap;
`;

export const BoardContainer = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 0.75rem;
	width: 100%;
	max-width: 36rem;
	margin: 0 auto;
	padding: 0.25rem 0.5rem;
	overflow: visible;
`;

export const ActiveCardBar = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 0.75rem;
	width: 100%;
	padding: 0.5rem 0.75rem;
	border-radius: 0.75rem;
	background-color: ${themeColor('container-1')};
	border: 1px solid ${themeColor('container-2')};
`;

export const ActiveCardSlotGroup = styled.div`
	display: flex;
	align-items: center;
	gap: 0.75rem;
	min-width: 0;
`;

export const ActiveCardFrame = styled.div`
	width: 3rem;
	flex-shrink: 0;
	transition: transform 180ms ease;

	&[data-active='true'] {
		transform: translateY(-0.125rem);
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;

		&[data-active='true'] {
			transform: none;
		}
	}
`;

export const ActiveCardMeta = styled.div`
	display: flex;
	flex-direction: column;
	gap: 0.25rem;
	min-width: 0;
`;

export const ActiveCardHeading = styled.span`
	font-size: 0.75rem;
	font-weight: 700;
	letter-spacing: 0.03em;
	text-transform: uppercase;
	color: ${themeColor('text-2')};
`;

export const ActiveCardPrompt = styled.span`
	font-size: 0.875rem;
	font-weight: 600;
	color: ${themeColor('text-1')};
	line-height: 1.3;
`;

export const ActiveCardActions = styled.div`
	display: flex;
	align-items: center;
	gap: 0.5rem;
	flex-shrink: 0;
`;

/**
 * Responsive square clock face using native CSS trigonometric polar coordinates.
 * Fits cleanly on 375px portrait viewports with zero horizontal overflow.
 */
export const ClockFace = styled.div`
	--clock-radius: 40%;
	--pile-width: clamp(2.5rem, 12.2%, 4.1rem);

	position: relative;
	width: min(100%, 32rem);
	aspect-ratio: 1 / 1;
	border-radius: 50%;
	background-color: color-mix(in oklch, ${themeColor('container-1')} 55%, ${themeColor('surface')});
	border: 1px solid ${themeColor('container-2')};
	box-shadow: inset 0 0 0 0.25rem color-mix(in oklch, ${themeColor('surface')} 60%, transparent);

	@media (forced-colors: active) {
		border: 2px solid CanvasText;
	}
`;

export const ClockPileAnchor = styled.div`
	position: absolute;
	width: var(--pile-width);
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 0.125rem;
	transform: translate(-50%, -50%);
	z-index: 1;

	/* Center Kings pile (index 0) */
	&[data-hour='0'] {
		left: 50%;
		top: 50%;
		z-index: 2;
	}

	/* 12 outer hour piles positioned with CSS sin()/cos() polar coordinates */
	&[data-hour='1'] {
		--hour-angle: 30deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}
	&[data-hour='2'] {
		--hour-angle: 60deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}
	&[data-hour='3'] {
		--hour-angle: 90deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}
	&[data-hour='4'] {
		--hour-angle: 120deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}
	&[data-hour='5'] {
		--hour-angle: 150deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}
	&[data-hour='6'] {
		--hour-angle: 180deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}
	&[data-hour='7'] {
		--hour-angle: 210deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}
	&[data-hour='8'] {
		--hour-angle: 240deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}
	&[data-hour='9'] {
		--hour-angle: 270deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}
	&[data-hour='10'] {
		--hour-angle: 300deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}
	&[data-hour='11'] {
		--hour-angle: 330deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}
	&[data-hour='12'] {
		--hour-angle: 0deg;
		left: calc(50% + var(--clock-radius) * sin(var(--hour-angle)));
		top: calc(50% - var(--clock-radius) * cos(var(--hour-angle)));
	}

	&[data-target='true'] {
		z-index: 3;
	}
`;

export const PileCardStack = styled.div`
	position: relative;
	width: 100%;
	border-radius: 0.45rem;
	transition: transform 150ms ease, box-shadow 150ms ease;

	&[data-target='true'] {
		transform: scale(1.06);
		box-shadow: 0 0 0 2px ${themeColor('accent')};
	}

	&[data-complete='true'] {
		box-shadow: 0 0 0 2px ${themeColor('status-success')};
	}

	&[data-wrong='true'] {
		box-shadow: 0 0 0 2px ${themeColor('status-danger')};
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;

		&[data-target='true'] {
			transform: none;
		}
	}

	@media (forced-colors: active) {
		&[data-target='true'] {
			outline: 3px solid Highlight;
		}
		&[data-complete='true'] {
			outline: 2px solid Mark;
		}
	}
`;

export const PileFooter = styled.div`
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: 0.2rem;
	line-height: 1;
`;

export const HourLabel = styled.span`
	font-size: 0.7rem;
	font-weight: 800;
	color: ${themeColor('text-1')};
	background-color: ${themeColor('surface')};
	border: 1px solid ${themeColor('container-2')};
	border-radius: 0.3rem;
	padding: 0.1rem 0.3rem;
	font-variant-numeric: tabular-nums;

	&[data-target='true'] {
		background-color: ${themeColor('accent')};
		color: oklch(from ${themeColor('accent')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
		border-color: ${themeColor('accent')};
	}

	&[data-complete='true'] {
		background-color: color-mix(in oklch, ${themeColor('status-success')} 18%, ${themeColor('surface')});
		border-color: ${themeColor('status-success')};
	}

	@media (forced-colors: active) {
		border: 1px solid ButtonBorder;

		&[data-target='true'] {
			background-color: Highlight;
			color: HighlightText;
		}
	}
`;

export const PileCount = styled.span`
	font-size: 0.65rem;
	font-weight: 600;
	color: ${themeColor('text-2')};
	font-variant-numeric: tabular-nums;
`;

export const DialogActions = styled.div`
	display: flex;
	justify-content: flex-end;
	gap: 0.75rem;
	margin-top: 1.25rem;
	flex-wrap: wrap;
`;
