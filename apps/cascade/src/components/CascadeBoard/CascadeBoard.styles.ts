import { focusVisibleRing } from '@arcade/lib-ui/styles/focus.css';
import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';

export const BoardFrame = styled.div`
	position: relative;
	width: 100%;
	/* Scale smoothly from compact 5x5 (~26rem) up to 50rem while fitting within 100dvh */
	max-width: min(
		50rem,
		calc(16rem + var(--grid-cols, 15) * 2rem),
		calc((100dvh - var(--game-header-height, 3.5rem) - 14rem) * var(--grid-cols, 15) / var(--grid-rows, 10))
	);
	aspect-ratio: var(--grid-cols, 15) / var(--grid-rows, 10);
	margin-inline: auto;
	min-height: 0;
	flex-shrink: 1;
	padding: 0.25rem;
	border-radius: var(--radius-md);
	background-color: ${themeColor('container-1')};
	border: 2px dashed ${themeColor('container-2')};
	box-shadow: 0 4px 20px oklch(0% 0 0 / 0.08);
	user-select: none;
	touch-action: manipulation;

	/* Colorblind-safe vibrant OKLCH palette with light-dark() adaptation */
	--cascade-tile-0: ${themeColor('rainbow-1')};
	--cascade-tile-0-border: oklch(from ${themeColor('rainbow-1')} calc(l - 0.12) c h);
	--cascade-tile-1: ${themeColor('rainbow-2')};
	--cascade-tile-1-border: oklch(from ${themeColor('rainbow-2')} calc(l - 0.12) c h);
	--cascade-tile-2: ${themeColor('rainbow-3')};
	--cascade-tile-2-border: oklch(from ${themeColor('rainbow-3')} calc(l - 0.12) c h);
	--cascade-tile-3: ${themeColor('rainbow-4')};
	--cascade-tile-3-border: oklch(from ${themeColor('rainbow-4')} calc(l - 0.12) c h);
	--cascade-tile-4: ${themeColor('rainbow-5')};
	--cascade-tile-4-border: oklch(from ${themeColor('rainbow-5')} calc(l - 0.12) c h);
	--cascade-tile-5: ${themeColor('rainbow-6')};
	--cascade-tile-5-border: oklch(from ${themeColor('rainbow-6')} calc(l - 0.12) c h);
	--cascade-tile-stone: ${themeColor('container-2')};
	--cascade-tile-stone-border: oklch(from ${themeColor('text-2')} l c h / 0.55);
	--cascade-tile-ice-tint: color-mix(in oklch, ${themeColor('status-info')} 34%, ${themeColor('surface')});
	--cascade-tile-ice-border: ${themeColor('status-info')};

	@media (min-width: 640px) {
		padding: 0.75rem;
	}

	&[data-mega-pulse='true'] {
		animation: cascadeMegaPulse 380ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@keyframes cascadeMegaPulse {
		0% {
			transform: scale(1);
			box-shadow: 0 4px 20px oklch(0% 0 0 / 0.08);
		}
		35% {
			transform: scale(1.015);
			box-shadow: 0 0 0 4px ${themeColor('accent')}, 0 8px 28px oklch(0% 0 0 / 0.16);
		}
		100% {
			transform: scale(1);
			box-shadow: 0 4px 20px oklch(0% 0 0 / 0.08);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		&[data-mega-pulse='true'] {
			animation: none;
		}
	}

	@media (forced-colors: active) {
		border: 2px solid ButtonBorder;
		background-color: Canvas;
	}
`;

export const BoardViewport = styled.div`
	position: relative;
	width: 100%;
	height: 100%;
	border-radius: var(--radius-sm);
	background-color: ${themeColor('surface')};
	overflow: hidden;

	&[data-paused='true'] {
		visibility: hidden;
		pointer-events: none;
	}
`;

export const GridContainer = styled.div`
	display: grid;
	grid-template-rows: repeat(var(--grid-rows, 10), minmax(0, 1fr));
	width: 100%;
	height: 100%;
	gap: 0.0625rem;
	padding: 0.125rem;

	@media (min-width: 640px) {
		gap: 0.1875rem;
		padding: 0.375rem;
	}
`;

export const GridRow = styled.div`
	display: grid;
	grid-template-columns: repeat(var(--grid-cols, 15), minmax(0, 1fr));
	gap: 0.0625rem;
	min-height: 0;

	@media (min-width: 640px) {
		gap: 0.1875rem;
	}
`;

export const CellButton = styled.button`
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	height: 100%;
	min-width: 0;
	min-height: 0;
	padding: 0;
	border: 1px solid transparent;
	border-radius: 0.25rem;
	background: transparent;
	cursor: default;
	will-change: transform;
	transition:
		transform 140ms ease-out,
		filter 140ms ease-out,
		box-shadow 140ms ease-out,
		opacity 160ms ease-out;

	@media (min-width: 640px) {
		border-radius: 0.3125rem;
	}

	${focusVisibleRing}

	&[data-empty='true'] {
		background-color: transparent;
		border-color: transparent;
		cursor: default;
	}

	&[data-empty='false'] {
		cursor: pointer;
		box-shadow: inset 0 -2px 0 oklch(0% 0 0 / 0.2), inset 0 1px 0 oklch(100% 0 0 / 0.28);
	}

	&[data-color='0'] {
		background-color: var(--cascade-tile-0);
		border-color: var(--cascade-tile-0-border);
	}

	&[data-color='1'] {
		background-color: var(--cascade-tile-1);
		border-color: var(--cascade-tile-1-border);
	}

	&[data-color='2'] {
		background-color: var(--cascade-tile-2);
		border-color: var(--cascade-tile-2-border);
	}

	&[data-color='3'] {
		background-color: var(--cascade-tile-3);
		border-color: var(--cascade-tile-3-border);
	}

	&[data-color='4'] {
		background-color: var(--cascade-tile-4);
		border-color: var(--cascade-tile-4-border);
	}

	&[data-color='5'] {
		background-color: var(--cascade-tile-5);
		border-color: var(--cascade-tile-5-border);
	}

	&[data-kind='stone'] {
		background-color: var(--cascade-tile-stone);
		border-color: var(--cascade-tile-stone-border);
		border-width: 2px;
		cursor: not-allowed;
		box-shadow: inset 0 2px 0 oklch(from ${themeColor('surface')} l c h / 0.25),
			inset 0 -2px 0 oklch(from ${themeColor('text-1')} l c h / 0.25);
	}

	&[data-kind='prism'] {
		background-image: conic-gradient(
			from 30deg,
			var(--cascade-tile-0),
			var(--cascade-tile-1),
			var(--cascade-tile-2),
			var(--cascade-tile-3),
			var(--cascade-tile-4),
			var(--cascade-tile-5),
			var(--cascade-tile-0)
		);
		border-color: ${themeColor('text-1')};
		border-width: 2px;
		box-shadow: inset 0 0 0 1px ${themeColor('surface')};
	}

	&[data-frozen='true'] {
		cursor: not-allowed;
		border-color: var(--cascade-tile-ice-border);
		border-width: 2px;
		box-shadow:
			inset 0 0 0 2px var(--cascade-tile-ice-tint),
			inset 0 0 8px var(--cascade-tile-ice-border);
	}

	&[data-hovered='true'] {
		filter: brightness(1.1);
		transform: scale(0.95);
		box-shadow: 0 0 0 2px oklch(100% 0 0 / 0.7), inset 0 -2px 0 oklch(0% 0 0 / 0.2);
		z-index: 2;
	}

	&[data-selected='true'] {
		filter: brightness(1.16);
		transform: scale(0.92);
		box-shadow:
			0 0 0 2px ${themeColor('surface')},
			0 0 0 4px ${themeColor('text-1')};
		z-index: 3;
	}

	&[data-orphan='true'] {
		opacity: 0.72;
		border-style: dashed;
		border-width: 2px;
		box-shadow: 0 0 0 1px ${themeColor('text-1')};
		animation: cascadeOrphanPulse 1.4s ease-in-out infinite;
	}

	@keyframes cascadeOrphanPulse {
		0%,
		100% {
			transform: scale(0.96);
			opacity: 0.78;
		}
		50% {
			transform: scale(0.9);
			opacity: 0.55;
		}
	}

	&[data-tile-style='shapes'][data-empty='false'] {
		background-color: transparent;
		border-color: transparent;
		box-shadow: none;
		--tile-shape-fill: transparent;
		--tile-shape-stroke: transparent;

		&[data-color='0'] {
			--tile-shape-fill: var(--cascade-tile-0);
			--tile-shape-stroke: var(--cascade-tile-0-border);
		}
		&[data-color='1'] {
			--tile-shape-fill: var(--cascade-tile-1);
			--tile-shape-stroke: var(--cascade-tile-1-border);
		}
		&[data-color='2'] {
			--tile-shape-fill: var(--cascade-tile-2);
			--tile-shape-stroke: var(--cascade-tile-2-border);
		}
		&[data-color='3'] {
			--tile-shape-fill: var(--cascade-tile-3);
			--tile-shape-stroke: var(--cascade-tile-3-border);
		}
		&[data-color='4'] {
			--tile-shape-fill: var(--cascade-tile-4);
			--tile-shape-stroke: var(--cascade-tile-4-border);
		}
		&[data-color='5'] {
			--tile-shape-fill: var(--cascade-tile-5);
			--tile-shape-stroke: var(--cascade-tile-5-border);
		}

		&[data-kind='stone'] {
			background-color: var(--cascade-tile-stone);
			border: 2px solid var(--cascade-tile-stone-border);
		}

		&[data-kind='prism'] {
			background-image: conic-gradient(
				from 30deg,
				var(--cascade-tile-0),
				var(--cascade-tile-1),
				var(--cascade-tile-2),
				var(--cascade-tile-3),
				var(--cascade-tile-4),
				var(--cascade-tile-5),
				var(--cascade-tile-0)
			);
			border: 2px solid ${themeColor('text-1')};
		}

		&[data-frozen='true'] {
			border: 2px solid var(--cascade-tile-ice-border);
			box-shadow: inset 0 0 0 2px var(--cascade-tile-ice-tint);
		}

		&[data-hovered='true'] {
			box-shadow: none;
			filter: brightness(1.1) drop-shadow(0 0 2px oklch(100% 0 0 / 0.75));
		}

		&[data-selected='true'] {
			box-shadow:
				0 0 0 2px ${themeColor('surface')},
				0 0 0 4px ${themeColor('text-1')};
		}

		&[data-orphan='true'] {
			border-color: transparent;
			box-shadow: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		transition: none;
		&[data-orphan='true'] {
			animation: none;
		}
	}

	@media (forced-colors: active) {
		&[data-empty='false'] {
			border: 2px solid ButtonBorder;
			background-color: ButtonFace;
			color: ButtonText;
		}
		&[data-tile-style='shapes'][data-empty='false'] {
			border: none;
			background-color: transparent;
		}
		&[data-selected='true'] {
			border: 3px solid Highlight;
			outline: 2px solid Highlight;
		}
		&[data-tile-style='shapes'][data-selected='true'] {
			border: none;
			outline: 2px solid Highlight;
		}
		&[data-orphan='true'] {
			border: 2px dashed Mark;
		}
		&[data-tile-style='shapes'][data-orphan='true'] {
			border: none;
		}
		&[data-kind='stone'] {
			border: 2px solid GrayText;
			background-color: Canvas;
			color: GrayText;
		}
		&[data-kind='prism'] {
			border: 3px double Highlight;
			background-image: none;
			background-color: ButtonFace;
			color: Highlight;
		}
		&[data-frozen='true'] {
			border: 2px dotted CanvasText;
		}
	}
`;

export const TileSymbol = styled.svg`
	position: relative;
	z-index: 1;
	width: 56%;
	height: 56%;
	pointer-events: none;
	fill: oklch(100% 0 0 / 0.88);
	stroke: oklch(0% 0 0 / 0.24);
	stroke-width: 1.5;

	&[data-visible='false'] {
		display: none;
	}

	[data-tile-style='shapes'] & {
		width: 44%;
		height: 44%;
	}

	@media (forced-colors: active) {
		display: block;
		fill: ButtonText;
		stroke: none;

		[data-tile-style='shapes'] &[data-visible='false'] {
			display: none;
		}
	}
`;

export const TileShapeSvg = styled.svg`
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	pointer-events: none;
	fill: var(--tile-shape-fill);
	stroke: var(--tile-shape-stroke);
	stroke-width: 1.5;
	filter: drop-shadow(0 1px 0 oklch(0% 0 0 / 0.22));

	[data-orphan='true'] & {
		stroke: ${themeColor('text-1')};
		stroke-dasharray: 3 2;
		stroke-width: 1.75;
	}

	@media (forced-colors: active) {
		fill: ButtonFace;
		stroke: ButtonText;
		stroke-width: 2;
		filter: none;

		[data-selected='true'] & {
			stroke: Highlight;
			stroke-width: 2.5;
		}

		[data-orphan='true'] & {
			stroke: Mark;
			stroke-dasharray: 3 2;
		}
	}
`;

export const SpecialTileIcon = styled.svg`
	position: relative;
	z-index: 2;
	width: 64%;
	height: 64%;
	pointer-events: none;

	&[data-kind='stone'] {
		fill: none;
		stroke: ${themeColor('text-2')};
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	&[data-kind='prism'] {
		fill: ${themeColor('surface')};
		stroke: ${themeColor('text-1')};
		stroke-width: 1.6;
		stroke-linejoin: round;
	}

	@media (forced-colors: active) {
		&[data-kind='stone'] {
			stroke: GrayText;
		}
		&[data-kind='prism'] {
			fill: Highlight;
			stroke: CanvasText;
		}
	}
`;

export const IceOverlaySvg = styled.svg`
	position: absolute;
	inset: 0;
	z-index: 3;
	width: 100%;
	height: 100%;
	pointer-events: none;
	fill: none;
	stroke: ${themeColor('surface')};
	stroke-width: 1.75;
	stroke-linecap: round;
	opacity: 0.92;

	@media (forced-colors: active) {
		stroke: CanvasText;
		opacity: 1;
	}
`;

export const ParticleCanvas = styled.canvas`
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	pointer-events: none;
	z-index: 5;
`;

export const FloatingPreviewBadge = styled.div`
	position: absolute;
	pointer-events: none;
	z-index: 6;
	transform: translate(-50%, -115%);
	padding: 0.1875rem 0.5rem;
	border-radius: var(--radius-full, 999px);
	background-color: ${themeColor('text-1')};
	color: ${themeColor('surface')};
	font-size: 0.8125rem;
	font-weight: 800;
	font-variant-numeric: tabular-nums;
	white-space: nowrap;
	box-shadow: 0 4px 12px oklch(0% 0 0 / 0.25);

	&[data-mega='true'] {
		background-color: ${themeColor('accent')};
		color: ${themeColor('accent-contrast')};
		font-size: 0.9375rem;
		padding: 0.25rem 0.625rem;
	}

	@media (forced-colors: active) {
		background-color: Canvas;
		color: CanvasText;
		border: 2px solid Highlight;
	}
`;

export const MegaToastBanner = styled.div`
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	pointer-events: none;
	z-index: 7;
	padding: 0.5rem 1.125rem;
	border-radius: var(--radius-full, 999px);
	background-color: ${themeColor('accent')};
	color: ${themeColor('accent-contrast')};
	font-size: 1.125rem;
	font-weight: 800;
	letter-spacing: 0.02em;
	box-shadow: 0 8px 24px oklch(0% 0 0 / 0.28);
	animation: cascadeMegaBanner 720ms cubic-bezier(0.22, 1, 0.36, 1) forwards;

	@keyframes cascadeMegaBanner {
		0% {
			opacity: 0;
			transform: translate(-50%, -35%) scale(0.8);
		}
		22% {
			opacity: 1;
			transform: translate(-50%, -50%) scale(1.06);
		}
		75% {
			opacity: 1;
			transform: translate(-50%, -58%) scale(1);
		}
		100% {
			opacity: 0;
			transform: translate(-50%, -78%) scale(0.95);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		animation: none;
		opacity: 0.95;
	}

	@media (forced-colors: active) {
		background-color: Canvas;
		color: CanvasText;
		border: 2px solid Highlight;
		box-shadow: none;
	}
`;
