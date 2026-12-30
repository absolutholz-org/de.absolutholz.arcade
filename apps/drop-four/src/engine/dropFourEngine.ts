import type { BoardCoord, CellValue, DiscColor, DropFourAction, DropFourState, WinAxis, WinResult } from './types.ts';

export const COLS = 7;
export const ROWS = 6;
export const WIN_LENGTH = 4;
export const TOTAL_CELLS = COLS * ROWS;

export const EMPTY_BOARD: readonly CellValue[] = Object.freeze(Array<CellValue>(TOTAL_CELLS).fill(null));

const WIN_AXES: readonly { readonly dc: number; readonly dr: number; readonly axis: WinAxis }[] = [
	{ dc: 1, dr: 0, axis: 'horizontal' },
	{ dc: 0, dr: 1, axis: 'vertical' },
	{ dc: 1, dr: 1, axis: 'diagonal-down' },
	{ dc: 1, dr: -1, axis: 'diagonal-up' },
];

export function getCellIndex(col: number, row: number): number {
	return row * COLS + col;
}

export function getCell(board: readonly CellValue[], col: number, row: number): CellValue {
	if (col < 0 || col >= COLS || row < 0 || row >= ROWS) {
		return null;
	}
	return board[getCellIndex(col, row)] ?? null;
}

export function getNextPlayer(player: DiscColor): DiscColor {
	return player === 'red' ? 'yellow' : 'red';
}

/**
 * Returns the lowest empty row index (ROWS - 1 down to 0) in the given column,
 * or -1 if the column is out of bounds or completely full.
 */
export function getDropRow(board: readonly CellValue[], col: number): number {
	if (!Number.isInteger(col) || col < 0 || col >= COLS) {
		return -1;
	}
	for (let row = ROWS - 1; row >= 0; row -= 1) {
		if (board[getCellIndex(col, row)] === null) {
			return row;
		}
	}
	return -1;
}

/**
 * Returns the number of empty slots remaining in a column.
 */
export function getColumnEmptyCount(board: readonly CellValue[], col: number): number {
	if (!Number.isInteger(col) || col < 0 || col >= COLS) {
		return 0;
	}
	let count = 0;
	for (let row = 0; row < ROWS; row += 1) {
		if (board[getCellIndex(col, row)] === null) {
			count += 1;
		}
	}
	return count;
}

/**
 * Checks all 4 axes (horizontal, vertical, both diagonals) originating from the last placed disc
 * at (col, row). Returns the winning disc color, 4 winning coordinates, and win axis if found.
 */
export function checkWinFromMove(board: readonly CellValue[], col: number, row: number): WinResult | null {
	const disc = getCell(board, col, row);
	if (disc === null) {
		return null;
	}

	for (const { dc, dr, axis } of WIN_AXES) {
		const backward: BoardCoord[] = [];
		let c = col - dc;
		let r = row - dr;
		while (getCell(board, c, r) === disc) {
			backward.unshift({ col: c, row: r });
			c -= dc;
			r -= dr;
		}

		const forward: BoardCoord[] = [];
		c = col + dc;
		r = row + dr;
		while (getCell(board, c, r) === disc) {
			forward.push({ col: c, row: r });
			c += dc;
			r += dr;
		}

		const line: BoardCoord[] = [...backward, { col, row }, ...forward];
		if (line.length >= WIN_LENGTH) {
			const moveIdx = backward.length;
			const startIdx = Math.max(0, Math.min(moveIdx, line.length - WIN_LENGTH));
			return {
				winner: disc,
				winningCells: Object.freeze(line.slice(startIdx, startIdx + WIN_LENGTH)),
				winAxis: axis,
			};
		}
	}

	return null;
}

export function createInitialState(
	startingPlayer: DiscColor = 'red',
	player1Name = 'Player 1',
	player2Name = 'Player 2',
): DropFourState {
	return {
		board: EMPTY_BOARD,
		currentTurn: startingPlayer,
		startingPlayer,
		winner: null,
		winningCells: null,
		winAxis: null,
		moveCount: 0,
		lastMove: null,
		isComplete: false,
		player1Name,
		player2Name,
		player1Wins: 0,
		player2Wins: 0,
	};
}

export function isValidDrop(state: DropFourState, col: number, senderDisc?: DiscColor): boolean {
	if (state.isComplete) {
		return false;
	}
	if (senderDisc !== undefined && senderDisc !== state.currentTurn) {
		return false;
	}
	return getDropRow(state.board, col) !== -1;
}

export function reduceDropFour(state: DropFourState, action: DropFourAction): DropFourState {
	switch (action.type) {
		case 'DROP_DISC': {
			const { col, senderDisc } = action.payload;
			if (!isValidDrop(state, col, senderDisc)) {
				return state;
			}

			const row = getDropRow(state.board, col);
			const nextBoard = [...state.board];
			nextBoard[getCellIndex(col, row)] = state.currentTurn;
			const frozenBoard = Object.freeze(nextBoard);
			const nextMoveCount = state.moveCount + 1;

			const winResult = checkWinFromMove(frozenBoard, col, row);
			if (winResult !== null) {
				return {
					...state,
					board: frozenBoard,
					winner: winResult.winner,
					winningCells: winResult.winningCells,
					winAxis: winResult.winAxis,
					moveCount: nextMoveCount,
					lastMove: { col, row },
					isComplete: true,
					player1Wins: state.player1Wins + (winResult.winner === 'red' ? 1 : 0),
					player2Wins: state.player2Wins + (winResult.winner === 'yellow' ? 1 : 0),
				};
			}

			const isDraw = nextMoveCount >= TOTAL_CELLS;
			return {
				...state,
				board: frozenBoard,
				currentTurn: isDraw ? state.currentTurn : getNextPlayer(state.currentTurn),
				winner: isDraw ? 'draw' : null,
				winningCells: null,
				winAxis: null,
				moveCount: nextMoveCount,
				lastMove: { col, row },
				isComplete: isDraw,
			};
		}

		case 'RESET_GAME':
		case 'RESTART': {
			const nextStartingPlayer = getNextPlayer(state.startingPlayer);
			return {
				...state,
				board: EMPTY_BOARD,
				currentTurn: nextStartingPlayer,
				startingPlayer: nextStartingPlayer,
				winner: null,
				winningCells: null,
				winAxis: null,
				moveCount: 0,
				lastMove: null,
				isComplete: false,
			};
		}

		case 'SET_PLAYERS': {
			return {
				...state,
				player1Name: action.payload.player1Name.trim() || 'Player 1',
				player2Name: action.payload.player2Name.trim() || 'Player 2',
			};
		}

		default:
			return state;
	}
}
