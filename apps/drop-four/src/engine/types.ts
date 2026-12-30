export type DiscColor = 'red' | 'yellow';

export type CellValue = DiscColor | null;

export interface BoardCoord {
	readonly col: number;
	readonly row: number;
}

export type WinAxis = 'horizontal' | 'vertical' | 'diagonal-down' | 'diagonal-up';

export interface WinResult {
	readonly winner: DiscColor;
	readonly winningCells: readonly BoardCoord[];
	readonly winAxis: WinAxis;
}

export interface DropFourState {
	/** Flat row-major 7x6 board (length 42, row 0 = top, row 5 = bottom). Flat array for Firestore compatibility. */
	readonly board: readonly CellValue[];
	readonly currentTurn: DiscColor;
	readonly startingPlayer: DiscColor;
	readonly winner: DiscColor | 'draw' | null;
	readonly winningCells: readonly BoardCoord[] | null;
	readonly winAxis: WinAxis | null;
	readonly moveCount: number;
	readonly lastMove: BoardCoord | null;
	readonly isComplete: boolean;
	readonly player1Name: string;
	readonly player2Name: string;
	readonly player1Wins: number;
	readonly player2Wins: number;
}

export type DropFourAction =
	| { readonly type: 'DROP_DISC'; readonly payload: { readonly col: number; readonly senderDisc?: DiscColor } }
	| { readonly type: 'RESET_GAME' }
	| { readonly type: 'RESTART' }
	| {
			readonly type: 'SET_PLAYERS';
			readonly payload: { readonly player1Name: string; readonly player2Name: string };
	  };
