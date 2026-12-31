import type { FrenchCard } from '@arcade/lib-cards/french';

export const PYRAMID_DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'] as const;
export type PyramidDifficulty = (typeof PYRAMID_DIFFICULTIES)[number];

export const PYRAMID_ROWS = 7;
export const PYRAMID_CARD_COUNT = 28;
export const INITIAL_STOCK_CARDS = 24;
export const TOTAL_CARDS = 52;
export const TARGET_PAIR_SUM = 13;
export const KING_RANK = 13;

/**
 * Returns the initial number of stock recycles permitted for a difficulty tier.
 * - `easy`: unlimited recycles (`null`)
 * - `medium`: 2 recycles (3 total passes)
 * - `hard`: 1 recycle (2 total passes)
 * - `expert`: 0 recycles (single pass through the stock)
 */
export function getInitialPassesRemaining(difficulty: PyramidDifficulty): number | null {
	switch (difficulty) {
		case 'easy':
			return null;
		case 'medium':
			return 2;
		case 'hard':
			return 1;
		case 'expert':
			return 0;
	}
}

/**
 * Converts a 0-based `(row, col)` coordinate in the 7-row pyramid to its flat array index (`0..27`).
 */
export function getPyramidIndex(row: number, col: number): number {
	return (row * (row + 1)) / 2 + col;
}

/**
 * Returns the two child indices `(row + 1, col)` and `(row + 1, col + 1)` covering `(row, col)`,
 * or `null` for the bottom row (`row === 6`).
 */
export function getCoveringIndices(row: number, col: number): readonly [number, number] | null {
	if (row >= PYRAMID_ROWS - 1) {
		return null;
	}
	return [getPyramidIndex(row + 1, col), getPyramidIndex(row + 1, col + 1)];
}

export interface PyramidCard extends FrenchCard {
	/** Flat index in the 28-card pyramid array (`0..27`). */
	readonly index: number;
	/** Zero-based row (`0..6`), where `0` is the apex and `6` is the bottom row. */
	readonly row: number;
	/** Zero-based column within the row (`0..row`). */
	readonly col: number;
	/** Indices of the two cards directly below covering this card, or `null` on row 6. */
	readonly coveredBy: readonly [number, number] | null;
	/** True once this pyramid card has been paired/removed. */
	readonly removed: boolean;
}

export type PyramidStatus = 'playing' | 'won' | 'deadlock' | 'abandoned';

export type PyramidSettings = {
	/** When true, the top card of the stock can be paired with an exposed pyramid card or waste top, or removed if King. */
	readonly allowStockPairing: boolean;
	/** When true, tapping an exposed King removes it immediately without requiring a second click. */
	readonly tapToRemoveKings: boolean;
	/** When true, subtly highlights exposed cards that sum to 13 with the currently selected card. */
	readonly highlightPairableCards: boolean;
	/** When true, asks for confirmation before abandoning an active deal for a new deal. */
	readonly confirmDealAbandon: boolean;
};

export const DEFAULT_PYRAMID_SETTINGS: PyramidSettings = {
	allowStockPairing: false,
	tapToRemoveKings: true,
	highlightPairableCards: true,
	confirmDealAbandon: true,
};

export interface PyramidBoardState {
	/** 28 pyramid cards in row-major order (rows 0..6). */
	readonly pyramid: readonly PyramidCard[];
	/** Face-down draw pile; the last element (`stock[stock.length - 1]`) is the next card drawn. */
	readonly stock: readonly FrenchCard[];
	/** Face-up waste pile; the last element (`waste[waste.length - 1]`) is the exposed playable card. */
	readonly waste: readonly FrenchCard[];
	/** Number of pyramid cards removed so far (`0..28`). */
	readonly removedCount: number;
	/** Remaining stock recycles (`null` = unlimited, `0` = no recycles left). */
	readonly passesRemaining: number | null;
	/** Total moves executed on this board. */
	readonly moveCount: number;
	/** Cumulative score for this deal. */
	readonly score: number;
	/** Current board gameplay status. */
	readonly status: PyramidStatus;
	/** Active rule and display settings for this board. */
	readonly settings: PyramidSettings;
}

export type PyramidCardLocation =
	| { readonly zone: 'pyramid'; readonly index: number }
	| { readonly zone: 'waste' }
	| { readonly zone: 'stock' };

export type PyramidMove =
	| {
			readonly type: 'remove-king';
			readonly source: PyramidCardLocation;
	  }
	| {
			readonly type: 'remove-pair';
			readonly first: PyramidCardLocation;
			readonly second: PyramidCardLocation;
	  }
	| {
			readonly type: 'draw-stock';
	  }
	| {
			readonly type: 'recycle-stock';
	  };

export interface PyramidSessionSnapshot {
	readonly schemaVersion: 1;
	readonly difficulty: PyramidDifficulty;
	readonly dealSeed: number;
	readonly initialBoard: PyramidBoardState;
	readonly board: PyramidBoardState;
	readonly status: PyramidStatus;
	readonly elapsedSeconds: number;
	readonly moveCount: number;
	readonly undoCount: number;
	readonly removedCount: number;
	readonly score: number;
	readonly stockRecycles: number;
	readonly updatedAt: number;
}

export interface GeneratedDeal {
	readonly difficulty: PyramidDifficulty;
	readonly seed: number;
	readonly board: PyramidBoardState;
}
