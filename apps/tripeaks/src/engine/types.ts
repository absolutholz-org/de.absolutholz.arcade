import type { FrenchCard } from '@arcade/lib-cards/french';

export const TRIPEAKS_DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'] as const;
export type TriPeaksDifficulty = (typeof TRIPEAKS_DIFFICULTIES)[number];

export const TOTAL_CARDS = 52;
export const TABLEAU_SLOT_COUNT = 28;
export const INITIAL_WASTE_CARDS = 1;
export const INITIAL_STOCK_CARDS = 23;
export const PEAK_INDICES = [0, 1, 2] as const;
export const TOTAL_PEAKS = 3;

export interface TriPeaksLayoutSlot {
	readonly index: number;
	readonly row: 0 | 1 | 2 | 3;
	/** Half-column coordinate (`0..18`) so each card spans 2 columns on a 20-track grid. */
	readonly col: number;
	/** Tableau slot indices directly beneath this slot that must be cleared before it flips face-up. */
	readonly coveredBy: readonly number[];
}

/**
 * Static 28-slot TriPeaks overlapping 3-peak pyramid geometry:
 * - Row 0 (indices 0..2): 3 peak apexes (face-down initially)
 * - Row 1 (indices 3..8): 6 cards (face-down initially)
 * - Row 2 (indices 9..17): 9 cards (face-down initially)
 * - Row 3 (indices 18..27): 10 shared base cards (face-up initially, `coveredBy: []`)
 */
export const TRIPEAKS_LAYOUT: readonly TriPeaksLayoutSlot[] = [
	// Row 0 — Peak apexes
	{ index: 0, row: 0, col: 3, coveredBy: [3, 4] },
	{ index: 1, row: 0, col: 9, coveredBy: [5, 6] },
	{ index: 2, row: 0, col: 15, coveredBy: [7, 8] },
	// Row 1 — Upper slopes
	{ index: 3, row: 1, col: 2, coveredBy: [9, 10] },
	{ index: 4, row: 1, col: 4, coveredBy: [10, 11] },
	{ index: 5, row: 1, col: 8, coveredBy: [12, 13] },
	{ index: 6, row: 1, col: 10, coveredBy: [13, 14] },
	{ index: 7, row: 1, col: 14, coveredBy: [15, 16] },
	{ index: 8, row: 1, col: 16, coveredBy: [16, 17] },
	// Row 2 — Lower slopes
	{ index: 9, row: 2, col: 1, coveredBy: [18, 19] },
	{ index: 10, row: 2, col: 3, coveredBy: [19, 20] },
	{ index: 11, row: 2, col: 5, coveredBy: [20, 21] },
	{ index: 12, row: 2, col: 7, coveredBy: [21, 22] },
	{ index: 13, row: 2, col: 9, coveredBy: [22, 23] },
	{ index: 14, row: 2, col: 11, coveredBy: [23, 24] },
	{ index: 15, row: 2, col: 13, coveredBy: [24, 25] },
	{ index: 16, row: 2, col: 15, coveredBy: [25, 26] },
	{ index: 17, row: 2, col: 17, coveredBy: [26, 27] },
	// Row 3 — Shared base row (uncovered & face-up at deal start)
	{ index: 18, row: 3, col: 0, coveredBy: [] },
	{ index: 19, row: 3, col: 2, coveredBy: [] },
	{ index: 20, row: 3, col: 4, coveredBy: [] },
	{ index: 21, row: 3, col: 6, coveredBy: [] },
	{ index: 22, row: 3, col: 8, coveredBy: [] },
	{ index: 23, row: 3, col: 10, coveredBy: [] },
	{ index: 24, row: 3, col: 12, coveredBy: [] },
	{ index: 25, row: 3, col: 14, coveredBy: [] },
	{ index: 26, row: 3, col: 16, coveredBy: [] },
	{ index: 27, row: 3, col: 18, coveredBy: [] },
] as const;

/**
 * Returns true when K <-> A cyclic rank wrapping is enabled for `difficulty`.
 * - `easy` (Open Peaks) & `medium` (Classic Wrap): wrap enabled
 * - `hard` (Strict No-Wrap) & `expert` (Razor Margin): wrap disabled
 */
export function isWrapAllowed(difficulty: TriPeaksDifficulty): boolean {
	return difficulty === 'easy' || difficulty === 'medium';
}

/**
 * Returns true when deals for `difficulty` are solver-verified and graded (`easy` and `expert`).
 */
export function isGradedDifficulty(difficulty: TriPeaksDifficulty): boolean {
	return difficulty === 'easy' || difficulty === 'expert';
}

export interface TriPeaksTableauSlot extends TriPeaksLayoutSlot {
	/** Present card or `null` once cleared to the waste pile. */
	readonly card: FrenchCard | null;
}

export interface TriPeaksBoardState {
	/** 28 pyramid slots in canonical index order (0..27). */
	readonly tableau: readonly TriPeaksTableauSlot[];
	/** Face-down draw stock (23 cards initially; top card is `stock[stock.length - 1]`). */
	readonly stock: readonly FrenchCard[];
	/** Face-up waste pile (starts with 1 card; active top card is `waste[waste.length - 1]`). */
	readonly waste: readonly FrenchCard[];
	/** Consecutive tableau cards cleared since the last stock draw. */
	readonly streak: number;
	/** Maximum consecutive tableau streak achieved during this deal. */
	readonly maxStreak: number;
	/** Number of peak apex cards (indices 0, 1, 2) cleared (0..3). */
	readonly peaksCleared: number;
	/** Whether A (1) <-> K (13) wrap-around matching is allowed for this deal. */
	readonly allowWrap: boolean;
}

export type TriPeaksMove =
	| {
			readonly type: 'draw-stock';
	  }
	| {
			readonly type: 'play-card';
			readonly slotIndex: number;
	  };

export type TriPeaksStatus = 'playing' | 'won' | 'deadlock' | 'abandoned';

export type TriPeaksSettings = {
	readonly confirmDealAbandon: boolean;
};

export const DEFAULT_TRIPEAKS_SETTINGS: TriPeaksSettings = {
	confirmDealAbandon: true,
};

export interface TriPeaksSessionSnapshot {
	readonly schemaVersion: 1;
	readonly difficulty: TriPeaksDifficulty;
	readonly dealSeed: number;
	readonly initialBoard: TriPeaksBoardState;
	readonly board: TriPeaksBoardState;
	readonly status: TriPeaksStatus;
	readonly elapsedSeconds: number;
	readonly moveCount: number;
	readonly undoCount: number;
	readonly stockDraws: number;
	readonly updatedAt: number;
}

export interface GeneratedDeal {
	readonly difficulty: TriPeaksDifficulty;
	readonly seed: number;
	readonly board: TriPeaksBoardState;
	readonly verifiedSolvable: boolean;
	/** Stock cards remaining on the solver's winning path (`-1` when not solver-verified). */
	readonly stockMargin: number;
	readonly attempts: number;
}
