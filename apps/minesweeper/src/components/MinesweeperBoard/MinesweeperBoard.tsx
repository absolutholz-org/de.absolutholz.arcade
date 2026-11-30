import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import type { CSSProperties, JSX, KeyboardEvent } from 'react';
import { useCallback, useRef } from 'react';
import type { Cell } from '../../engine/types';
import { MinesweeperCell } from '../MinesweeperCell';
import * as S from './MinesweeperBoard.styles';

export interface MinesweeperBoardProps {
	cells: Cell[];
	columns: number;
	rows: number;
	focusedCell: { col: number; row: number } | null;
	isGameOver: boolean;
	isWon: boolean;
	onReveal: (col: number, row: number) => void;
	onFlag: (col: number, row: number) => void;
	onChord: (col: number, row: number) => void;
	onSetFocus: (col: number, row: number) => void;
}

export function MinesweeperBoard({
	cells,
	columns,
	rows,
	focusedCell,
	isGameOver,
	isWon,
	onReveal,
	onFlag,
	onChord,
	onSetFocus,
}: MinesweeperBoardProps): JSX.Element {
	const { t } = useI18n('minesweeper');
	const gridRef = useRef<HTMLDivElement>(null);

	const activeCol = focusedCell?.col ?? 0;
	const activeRow = focusedCell?.row ?? 0;

	const handleKeyDown = useCallback(
		(e: KeyboardEvent<HTMLDivElement>) => {
			const currentCell = focusedCell ?? { col: 0, row: 0 };
			const { col, row } = currentCell;

			let nextCol = col;
			let nextRow = row;

			switch (e.key) {
				case 'ArrowUp':
					nextRow = Math.max(0, row - 1);
					e.preventDefault();
					break;
				case 'ArrowDown':
					nextRow = Math.min(rows - 1, row + 1);
					e.preventDefault();
					break;
				case 'ArrowLeft':
					nextCol = Math.max(0, col - 1);
					e.preventDefault();
					break;
				case 'ArrowRight':
					nextCol = Math.min(columns - 1, col + 1);
					e.preventDefault();
					break;
				case 'Home':
					nextCol = 0;
					e.preventDefault();
					break;
				case 'End':
					nextCol = columns - 1;
					e.preventDefault();
					break;
				case 'PageUp':
					nextRow = 0;
					e.preventDefault();
					break;
				case 'PageDown':
					nextRow = rows - 1;
					e.preventDefault();
					break;
				default:
					return;
			}

			if (nextCol !== col || nextRow !== row || focusedCell === null) {
				onSetFocus(nextCol, nextRow);
				const cellBtn = gridRef.current?.querySelector<HTMLButtonElement>(
					`button[data-col="${nextCol}"][data-row="${nextRow}"]`,
				);
				cellBtn?.focus();
				cellBtn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
			}
		},
		[focusedCell, columns, rows, onSetFocus],
	);

	const gridStyle: CSSProperties = {
		'--columns': columns,
		'--rows': rows,
		'--ratio': columns / rows,
	} as CSSProperties;

	return (
		<S.BoardContainer onContextMenu={(e) => e.preventDefault()}>
			<S.BoardFrame style={gridStyle}>
				<S.BoardInset onContextMenu={(e) => e.preventDefault()}>
					<S.BoardGrid
						ref={gridRef}
						role="grid"
						aria-label={t('aria.boardGrid', { cols: columns, rows })}
						aria-rowcount={rows}
						aria-colcount={columns}
						onKeyDown={handleKeyDown}
						onContextMenu={(e) => e.preventDefault()}
					>
						{Array.from({ length: rows }).map((_, r) => {
							const rowKey = `minesweeper-row-${r}`;
							return (
								<S.BoardRow key={rowKey} role="row" aria-rowindex={r + 1}>
									{Array.from({ length: columns }).map((__, c) => {
										const index = r * columns + c;
										const cell = cells[index];
										if (!cell) return null;

										const isFocused = activeCol === c && activeRow === r;

										return (
											<MinesweeperCell
												key={cell.id}
												cell={cell}
												isFocused={isFocused}
												isGameOver={isGameOver}
												isWon={isWon}
												onReveal={onReveal}
												onFlag={onFlag}
												onChord={onChord}
												onFocus={onSetFocus}
											/>
										);
									})}
								</S.BoardRow>
							);
						})}
					</S.BoardGrid>
				</S.BoardInset>
			</S.BoardFrame>
		</S.BoardContainer>
	);
}
