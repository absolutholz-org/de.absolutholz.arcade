import { themeColor } from '@arcade/lib-ui/styles/theme/theme.utils';
import { styled } from '@linaria/react';
import type { CSSProperties, JSX } from 'react';
import { SHAPE_GLYPHS } from '../../config/shapes.ts';
import type { ColorIndex, Grid } from '../../engine/types.ts';

interface GridBoardProps {
	readonly grid: Grid;
	readonly size: number;
	readonly showColorblindShapes: boolean;
	readonly currentColor: ColorIndex;
	readonly floodedCluster: ReadonlySet<string>;
	readonly id?: string;
}

const BoardFrame = styled.section`
	display: block;
	width: 100%;
	max-width: 32rem;
	margin: 0 auto;
	aspect-ratio: 1 / 1;
	padding: 0.5rem;
	background: ${themeColor('container-1')};
	border: 2px solid ${themeColor('container-2')};
	border-radius: 0.75rem;
	box-shadow: 0 0.25rem 0.75rem oklch(from ${themeColor('text-1')} l c h / 0.12);

	@media (forced-colors: active) {
		background: Canvas;
		border: 2px solid ButtonBorder;
		box-shadow: none;
	}
`;

const BoardGrid = styled.div`
	display: grid;
	grid-template-columns: repeat(var(--grid-size, 14), minmax(0, 1fr));
	grid-template-rows: repeat(var(--grid-size, 14), minmax(0, 1fr));
	width: 100%;
	height: 100%;
	gap: 1px;
	background: ${themeColor('container-2')};
	border-radius: 0.375rem;
	overflow: hidden;

	@media (forced-colors: active) {
		background: ButtonBorder;
	}
`;

const CellDiv = styled.div`
	display: grid;
	place-items: center;
	min-width: 0;
	min-height: 0;
	user-select: none;
	transition: background-color 0.15s ease-out;

	&[data-color='0'] { --flood-color: ${themeColor('rainbow-1')}; }
	&[data-color='1'] { --flood-color: ${themeColor('rainbow-4')}; }
	&[data-color='2'] { --flood-color: ${themeColor('rainbow-3')}; }
	&[data-color='3'] { --flood-color: ${themeColor('rainbow-6')}; }
	&[data-color='4'] { --flood-color: ${themeColor('rainbow-2')}; }
	&[data-color='5'] { --flood-color: ${themeColor('rainbow-5')}; }

	&[data-color] {
		background-color: var(--flood-color);
		color: oklch(from var(--flood-color) clamp(0.12, (0.62 - l) * 100, 0.98) 0.02 h);
	}

	&[data-flooded='true'] {
		box-shadow: inset 0 0 0 1px oklch(from ${themeColor('surface')} l c h / 0.3);
	}

	@media (forced-colors: active) {
		background-color: Canvas;
		color: CanvasText;
		border: 1px solid ButtonBorder;

		&[data-flooded='true'] {
			box-shadow: none;
			border: 2px solid Highlight;
			outline: 1px solid Highlight;
			outline-offset: -2px;
		}
	}
`;

const ShapeSymbolSpan = styled.span`
	font-size: clamp(0.45rem, calc(12rem / var(--grid-size, 14)), 0.875rem);
	line-height: 1;
	font-weight: 900;
	opacity: 0.85;
	pointer-events: none;

	&[data-visible='false'] {
		display: none;
		opacity: 0;
	}

	@media (forced-colors: active) {
		display: inline;
		opacity: 1;
		color: CanvasText;
	}
`;

export function GridBoard({
	grid,
	size,
	showColorblindShapes,
	floodedCluster,
	id = 'color-flood-grid',
}: GridBoardProps): JSX.Element {
	return (
		<BoardFrame id={id} aria-label="Color Flood game board">
			<BoardGrid data-size={String(size)} style={{ '--grid-size': size } as CSSProperties}>
				{grid.map((row, r) => {
					const rowKey = row.join('-');
					return (
						<div key={`color-flood-row-${r}-${rowKey}`} style={{ display: 'contents' }}>
							{row.map((color, c) => {
								const key = `${r},${c}`;
								const isFlooded = floodedCluster.has(key);
								return (
									<CellDiv
										key={`color-flood-cell-${key}`}
										data-color={String(color)}
										data-flooded={isFlooded ? 'true' : 'false'}
										aria-label={`Row ${r + 1}, Column ${c + 1}: Color ${color + 1}${isFlooded ? ' (controlled)' : ''}`}
									>
										<ShapeSymbolSpan
											data-visible={showColorblindShapes ? 'true' : 'false'}
											aria-hidden="true"
										>
											{SHAPE_GLYPHS[color]}
										</ShapeSymbolSpan>
									</CellDiv>
								);
							})}
						</div>
					);
				})}
			</BoardGrid>
		</BoardFrame>
	);
}
