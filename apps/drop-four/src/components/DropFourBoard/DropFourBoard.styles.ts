import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const BoardWrapper = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	width: 100%;
	max-width: 32rem;
	margin: 0 auto;
	padding: 0.5rem;
	user-select: none;
`;

export const PreviewRow = styled.div`
	display: grid;
	grid-template-columns: repeat(7, minmax(0, 1fr));
	gap: 0.375rem;
	width: 100%;
	padding: 0 0.625rem 0.375rem;
`;

export const PreviewSlot = styled.div`
	aspect-ratio: 1 / 1;
	display: flex;
	align-items: center;
	justify-content: center;
`;

export const GhostDisc = styled.div`
	width: 82%;
	height: 82%;
	border-radius: 50%;
	opacity: 0;
	transform: translateY(-0.25rem) scale(0.88);
	transition: opacity 0.14s ease, transform 0.14s ease;
	display: flex;
	align-items: center;
	justify-content: center;
	border: 2px dashed transparent;
	pointer-events: none;

	&[data-visible="true"] {
		opacity: 0.88;
		transform: translateY(0) scale(1);
	}

	&[data-disc="red"] {
		background-color: oklch(from ${themeColor('rainbow-1')} l c h / 0.72);
		border-color: ${themeColor('rainbow-1')};
		color: oklch(from ${themeColor('rainbow-1')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
	}

	&[data-disc="yellow"] {
		background-color: oklch(from ${themeColor('rainbow-4')} l c h / 0.78);
		border-color: ${themeColor('rainbow-4')};
		color: oklch(from ${themeColor('rainbow-4')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;
		transform: none;
	}

	@media (forced-colors: active) {
		background-color: Canvas;
		border: 2px dashed Highlight;
		color: Highlight;
	}
`;

export const BoardFrame = styled.div`
	position: relative;
	display: grid;
	grid-template-columns: repeat(7, minmax(0, 1fr));
	gap: 0.375rem;
	width: 100%;
	padding: 0.625rem;
	border-radius: 1rem;
	background-color: color-mix(in oklch, ${themeColor('rainbow-2')} 78%, ${themeColor('container-2')});
	border: 2px solid color-mix(in oklch, ${themeColor('rainbow-2')} 62%, ${themeColor('text-1')});
	box-shadow: 0 0.375rem 0 color-mix(in oklch, ${themeColor('rainbow-2')} 55%, ${themeColor('text-1')});

	@media (forced-colors: active) {
		background-color: Canvas;
		border: 2px solid CanvasText;
		box-shadow: none;
	}
`;

export const ColumnButton = styled.button`
	display: flex;
	flex-direction: column;
	gap: 0.375rem;
	padding: 0;
	margin: 0;
	min-width: 24px;
	min-height: 24px;
	border: none;
	border-radius: 0.625rem;
	background-color: transparent;
	cursor: pointer;
	outline: none;
	transition: background-color 0.14s ease;

	&:hover:not(:disabled),
	&[data-active-col="true"]:not(:disabled) {
		background-color: oklch(from ${themeColor('surface')} l c h / 0.16);
	}

	&:focus-visible {
		outline: 3px solid ${themeColor('accent')};
		outline-offset: 2px;
		z-index: 2;
	}

	&:disabled {
		cursor: default;
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;
	}

	@media (forced-colors: active) {
		&:focus-visible {
			outline: 3px solid Highlight;
		}
	}
`;

export const SlotWell = styled.span`
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	aspect-ratio: 1 / 1;
	border-radius: 50%;
	background-color: ${themeColor('surface')};
	box-shadow: inset 0 2px 4px oklch(from ${themeColor('text-1')} l c h / 0.22);
	border: 1px solid oklch(from ${themeColor('container-2')} l c h / 0.6);

	&[data-target-preview="true"] {
		box-shadow:
			inset 0 0 0 2px oklch(from ${themeColor('accent')} l c h / 0.6),
			inset 0 2px 4px oklch(from ${themeColor('text-1')} l c h / 0.18);
	}

	@media (forced-colors: active) {
		background-color: Canvas;
		border: 2px solid ButtonBorder;
		box-shadow: none;

		&[data-target-preview="true"] {
			border: 2px dashed Highlight;
		}
	}
`;

export const Disc = styled.span`
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 88%;
	height: 88%;
	border-radius: 50%;
	box-shadow: inset 0 -3px 0 oklch(from ${themeColor('text-1')} l c h / 0.18);

	&[data-disc="red"] {
		background-color: ${themeColor('rainbow-1')};
		color: oklch(from ${themeColor('rainbow-1')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
		border: 2px solid color-mix(in oklch, ${themeColor('rainbow-1')} 75%, ${themeColor('text-1')});
	}

	&[data-disc="yellow"] {
		background-color: ${themeColor('rainbow-4')};
		color: oklch(from ${themeColor('rainbow-4')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
		border: 2px solid color-mix(in oklch, ${themeColor('rainbow-4')} 75%, ${themeColor('text-1')});
	}

	&[data-dropping="true"] {
		animation: drop-in 0.28s cubic-bezier(0.22, 0.92, 0.36, 1) both;
	}

	&[data-row="0"] {
		--drop-start-y: -120%;
	}
	&[data-row="1"] {
		--drop-start-y: -230%;
	}
	&[data-row="2"] {
		--drop-start-y: -340%;
	}
	&[data-row="3"] {
		--drop-start-y: -450%;
	}
	&[data-row="4"] {
		--drop-start-y: -560%;
	}
	&[data-row="5"] {
		--drop-start-y: -670%;
	}

	&[data-last-move="true"]:not([data-winning="true"]) {
		box-shadow:
			0 0 0 2px ${themeColor('surface')},
			0 0 0 4px ${themeColor('accent')};
	}

	&[data-winning="true"] {
		box-shadow:
			0 0 0 3px ${themeColor('surface')},
			0 0 0 6px ${themeColor('status-success')};
		animation: win-pulse 1.1s ease-in-out infinite alternate;
	}

	@keyframes drop-in {
		from {
			transform: translateY(var(--drop-start-y, -300%));
		}
		to {
			transform: translateY(0);
		}
	}

	@keyframes win-pulse {
		from {
			transform: scale(1);
		}
		to {
			transform: scale(1.06);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		&[data-dropping="true"],
		&[data-winning="true"] {
			animation: none;
		}
	}

	@media (forced-colors: active) {
		background-color: CanvasText;
		color: Canvas;
		border: 2px solid CanvasText;
		box-shadow: none;

		&[data-disc="yellow"] {
			background-color: Canvas;
			color: CanvasText;
			border: 3px solid CanvasText;
		}

		&[data-last-move="true"] {
			outline: 2px solid Highlight;
			outline-offset: 2px;
		}

		&[data-winning="true"] {
			outline: 3px solid Mark;
			outline-offset: 2px;
		}
	}
`;

export const DiscSymbolSvg = styled.svg`
	width: 54%;
	height: 54%;
	pointer-events: none;
`;

export const MiniDisc = styled.span`
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 1rem;
	height: 1rem;
	flex-shrink: 0;
	border-radius: 50%;
	box-shadow: inset 0 -1px 0 oklch(from ${themeColor('text-1')} l c h / 0.2);

	&[data-disc="red"] {
		background-color: ${themeColor('rainbow-1')};
		color: oklch(from ${themeColor('rainbow-1')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
		border: 1.5px solid color-mix(in oklch, ${themeColor('rainbow-1')} 75%, ${themeColor('text-1')});
	}

	&[data-disc="yellow"] {
		background-color: ${themeColor('rainbow-4')};
		color: oklch(from ${themeColor('rainbow-4')} clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
		border: 1.5px solid color-mix(in oklch, ${themeColor('rainbow-4')} 75%, ${themeColor('text-1')});
	}

	& svg {
		width: 66%;
		height: 66%;
	}

	@media (forced-colors: active) {
		background-color: CanvasText;
		color: Canvas;
		border: 1.5px solid CanvasText;
		box-shadow: none;

		&[data-disc="yellow"] {
			background-color: Canvas;
			color: CanvasText;
			border: 2px solid CanvasText;
		}
	}
`;
