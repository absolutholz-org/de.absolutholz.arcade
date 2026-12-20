import type { FrenchCard, FrenchSuit } from '@arcade/lib-cards/french';

export const SPIDER_DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'] as const;
export type SpiderDifficulty = (typeof SPIDER_DIFFICULTIES)[number];

export const TABLEAU_COUNT = 10;
export const TOTAL_CARDS = 104;
export const INITIAL_TABLEAU_CARDS = 54;
export const INITIAL_STOCK_CARDS = 50;
export const DEAL_BATCH_SIZE = 10;
export const TOTAL_COMPLETED_SETS = 8;
export const SET_LENGTH = 13;

/**
 * Returns the number of distinct suits used for a Spider difficulty tier.
 * - `easy`: 1 suit (Spades)
 * - `medium`: 2 suits (Spades + Hearts)
 * - `hard` / `expert`: 4 suits (Spades, Hearts, Diamonds, Clubs)
 */
export function getSuitCount(difficulty: SpiderDifficulty): 1 | 2 | 4 {
	if (difficulty === 'easy') {
		return 1;
	}
	if (difficulty === 'medium') {
		return 2;
	}
	return 4;
}

/**
 * Returns the active suit list for a Spider difficulty tier.
 */
export function getSuitsForDifficulty(difficulty: SpiderDifficulty): readonly FrenchSuit[] {
	if (difficulty === 'easy') {
		return ['spades'];
	}
	if (difficulty === 'medium') {
		return ['spades', 'hearts'];
	}
	return ['spades', 'hearts', 'diamonds', 'clubs'];
}

/**
 * Returns the number of copies of each active suit to produce a 104-card Spider deck.
 * - 1 suit -> 8 copies (8 * 13 = 104)
 * - 2 suits -> 4 copies per suit (2 * 4 * 13 = 104)
 * - 4 suits -> 2 copies per suit (4 * 2 * 13 = 104)
 */
export function getCopiesPerSuit(difficulty: SpiderDifficulty): 8 | 4 | 2 {
	if (difficulty === 'easy') {
		return 8;
	}
	if (difficulty === 'medium') {
		return 4;
	}
	return 2;
}

/**
 * Returns true when deals for `difficulty` are solver-verified/graded (`hard`: 4 Suits Winnable).
 */
export function isGradedDifficulty(difficulty: SpiderDifficulty): boolean {
	return difficulty === 'hard';
}

export interface SpiderBoardState {
	/** Face-down stock pile (50 cards initially, dealt in 5 batches of 10 from the end). */
	readonly stock: readonly FrenchCard[];
	/** 10 tableau columns, top-to-bottom (last element is the exposed bottom card). */
	readonly tableau: readonly (readonly FrenchCard[])[];
	/** Number of completed same-suit K->A sequences extracted from the tableau (0..8). */
	readonly completedSets: number;
	/** Suits of each completed K->A sequence in extraction order (length matches `completedSets`). */
	readonly completedSuits: readonly FrenchSuit[];
	/** Active suit count for this deal (1, 2, or 4). */
	readonly suitCount: 1 | 2 | 4;
}

export type SpiderMove =
	| {
			readonly type: 'deal-row';
	  }
	| {
			readonly type: 'tableau-to-tableau';
			readonly fromCol: number;
			/** Index of the first face-up card in the moved same-suit suffix. */
			readonly cardIndex: number;
			readonly toCol: number;
	  };

export type SpiderStatus = 'playing' | 'won' | 'deadlock' | 'abandoned';

export type SpiderSettings = {
	readonly confirmDealAbandon: boolean;
	readonly tapToAutoMove: boolean;
	readonly requireNonEmptyToDeal: boolean;
};

export const DEFAULT_SPIDER_SETTINGS: SpiderSettings = {
	confirmDealAbandon: true,
	tapToAutoMove: false,
	requireNonEmptyToDeal: true,
};

export interface SpiderSessionSnapshot {
	readonly schemaVersion: 1;
	readonly difficulty: SpiderDifficulty;
	readonly dealSeed: number;
	readonly initialBoard: SpiderBoardState;
	readonly board: SpiderBoardState;
	readonly status: SpiderStatus;
	readonly elapsedSeconds: number;
	readonly moveCount: number;
	readonly undoCount: number;
	readonly dealsUsed: number;
	readonly updatedAt: number;
}

export interface GeneratedDeal {
	readonly difficulty: SpiderDifficulty;
	readonly seed: number;
	readonly board: SpiderBoardState;
	readonly verifiedSolvable: boolean;
	readonly qualityScore: number;
	readonly attempts: number;
}
