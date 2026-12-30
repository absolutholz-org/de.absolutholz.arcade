import { type JSX, type KeyboardEvent, useCallback, useMemo, useRef, useState } from 'react';
import { COLS, getCell, getColumnEmptyCount, getDropRow, ROWS } from '../../engine/dropFourEngine.ts';
import type { BoardCoord, CellValue, DiscColor } from '../../engine/types.ts';
import * as S from './DropFourBoard.styles.ts';

export interface DropFourBoardProps {
	readonly board: readonly CellValue[];
	readonly currentTurn: DiscColor;
	readonly winningCells: readonly BoardCoord[] | null;
	readonly lastMove: BoardCoord | null;
	readonly disabled?: boolean;
	readonly showSymbols?: boolean;
	readonly highlightWinningLine?: boolean;
	readonly showLastMove?: boolean;
	readonly boardLabel: string;
	readonly getColumnLabel: (col: number, available: number, isFull: boolean) => string;
	readonly onDropColumn: (col: number) => void;
	readonly onFullColumnAttempt?: (col: number) => void;
}

const COL_INDICES = Array.from({ length: COLS }, (_, i) => i);
const ROW_INDICES = Array.from({ length: ROWS }, (_, i) => i);

function DiscSymbol({ disc }: { readonly disc: DiscColor }): JSX.Element {
	if (disc === 'red') {
		return (
			<S.DiscSymbolSvg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
				<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="3" />
			</S.DiscSymbolSvg>
		);
	}

	return (
		<S.DiscSymbolSvg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
			<polygon
				points="12,4 20,19 4,19"
				fill="none"
				stroke="currentColor"
				strokeWidth="3"
				strokeLinejoin="round"
			/>
		</S.DiscSymbolSvg>
	);
}

export interface MiniDiscProps {
	readonly disc: DiscColor;
	readonly showSymbol?: boolean;
}

export function MiniDisc({ disc, showSymbol = false }: MiniDiscProps): JSX.Element {
	return (
		<S.MiniDisc data-disc={disc} aria-hidden="true">
			{showSymbol && <DiscSymbol disc={disc} />}
		</S.MiniDisc>
	);
}

export function DropFourBoard({
	board,
	currentTurn,
	winningCells,
	lastMove,
	disabled = false,
	showSymbols = false,
	highlightWinningLine = true,
	showLastMove = true,
	boardLabel,
	getColumnLabel,
	onDropColumn,
	onFullColumnAttempt,
}: DropFourBoardProps): JSX.Element {
	const [focusedCol, setFocusedCol] = useState<number>(3);
	const [hoveredCol, setHoveredCol] = useState<number | null>(null);
	const colRefs = useRef<(HTMLButtonElement | null)[]>([]);

	const activePreviewCol = hoveredCol ?? focusedCol;

	const winningSet = useMemo(() => {
		const set = new Set<string>();
		if (highlightWinningLine && winningCells) {
			for (const cell of winningCells) {
				set.add(`${cell.col},${cell.row}`);
			}
		}
		return set;
	}, [highlightWinningLine, winningCells]);

	const handleColumnAction = useCallback(
		(col: number) => {
			if (disabled) return;
			const dropRow = getDropRow(board, col);
			if (dropRow === -1) {
				onFullColumnAttempt?.(col);
				return;
			}
			onDropColumn(col);
		},
		[board, disabled, onDropColumn, onFullColumnAttempt],
	);

	const handleKeyDown = useCallback(
		(event: KeyboardEvent<HTMLButtonElement>, col: number) => {
			let targetCol: number | null = null;
			switch (event.key) {
				case 'ArrowLeft':
					targetCol = (col + COLS - 1) % COLS;
					break;
				case 'ArrowRight':
					targetCol = (col + 1) % COLS;
					break;
				case 'Home':
					targetCol = 0;
					break;
				case 'End':
					targetCol = COLS - 1;
					break;
				case 'Enter':
				case ' ':
					event.preventDefault();
					handleColumnAction(col);
					return;
				default:
					return;
			}

			if (targetCol !== null) {
				event.preventDefault();
				setFocusedCol(targetCol);
				colRefs.current[targetCol]?.focus();
			}
		},
		[handleColumnAction],
	);

	return (
		<S.BoardWrapper onMouseLeave={() => setHoveredCol(null)}>
			<S.PreviewRow aria-hidden="true">
				{COL_INDICES.map((col) => {
					const canDrop = !disabled && getDropRow(board, col) !== -1;
					const showGhost = canDrop && activePreviewCol === col;
					return (
						<S.PreviewSlot key={`drop-four-preview-${col}`}>
							<S.GhostDisc data-disc={currentTurn} data-visible={showGhost ? 'true' : 'false'}>
								{showSymbols && <DiscSymbol disc={currentTurn} />}
							</S.GhostDisc>
						</S.PreviewSlot>
					);
				})}
			</S.PreviewRow>

			<S.BoardFrame role="group" aria-label={boardLabel}>
				{COL_INDICES.map((col) => {
					const emptyCount = getColumnEmptyCount(board, col);
					const dropRow = getDropRow(board, col);
					const isFull = dropRow === -1;
					const isFocused = focusedCol === col;
					const isActiveCol = !disabled && !isFull && activePreviewCol === col;

					return (
						<S.ColumnButton
							key={`drop-four-col-${col}`}
							ref={(el) => {
								colRefs.current[col] = el;
							}}
							type="button"
							tabIndex={isFocused ? 0 : -1}
							disabled={disabled}
							aria-disabled={disabled || isFull}
							aria-label={getColumnLabel(col + 1, emptyCount, isFull)}
							data-active-col={isActiveCol ? 'true' : undefined}
							onClick={() => handleColumnAction(col)}
							onMouseEnter={() => setHoveredCol(col)}
							onFocus={() => setFocusedCol(col)}
							onKeyDown={(e) => handleKeyDown(e, col)}
						>
							{ROW_INDICES.map((row) => {
								const cellValue = getCell(board, col, row);
								const isWinning = winningSet.has(`${col},${row}`);
								const isLastMove =
									lastMove !== null &&
									lastMove.col === col &&
									lastMove.row === row &&
									cellValue !== null;
								const isTargetPreview = isActiveCol && row === dropRow && cellValue === null;

								return (
									<S.SlotWell
										key={`drop-four-cell-${col}-${row}`}
										data-target-preview={isTargetPreview ? 'true' : undefined}
									>
										{cellValue !== null && (
											<S.Disc
												data-disc={cellValue}
												data-row={String(row)}
												data-dropping={isLastMove ? 'true' : undefined}
												data-last-move={showLastMove && isLastMove ? 'true' : undefined}
												data-winning={isWinning ? 'true' : undefined}
											>
												{showSymbols && <DiscSymbol disc={cellValue} />}
											</S.Disc>
										)}
									</S.SlotWell>
								);
							})}
						</S.ColumnButton>
					);
				})}
			</S.BoardFrame>
		</S.BoardWrapper>
	);
}
