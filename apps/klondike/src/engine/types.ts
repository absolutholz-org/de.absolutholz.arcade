import type { FrenchCard, FrenchSuit } from '@arcade/lib-cards/french';

export const KLONDIKE_DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'] as const;
export type KlondikeDifficulty = (typeof KLONDIKE_DIFFICULTIES)[number];

export const TABLEAU_COUNT = 7;
export const TOTAL_CARDS = 52;
export const INITIAL_TABLEAU_CARDS = 28;
export const INITIAL_STOCK_CARDS = 24;
export const EXPERT_MAX_STOCK_PASSES = 3;

/**
 * Returns the number of cards drawn per stock tap for a difficulty tier.
 * `easy` / `medium`: Draw 1; `hard` / `expert`: Draw 3.
 */
export function getDrawCount(difficulty: KlondikeDifficulty): 1 | 3 {
	return difficulty === 'hard' || difficulty === 'expert' ? 3 : 1;
}

/**
 * Returns the maximum number of stock passes permitted for a difficulty tier.
 * `expert` enforces a strict 3-pass limit (initial pass + 2 recycles); all other tiers allow unlimited passes (`null`).
 */
export function getMaxStockPasses(difficulty: KlondikeDifficulty): number | null {
	return difficulty === 'expert' ? EXPERT_MAX_STOCK_PASSES : null;
}

/**
 * Returns true when deals for `difficulty` must be solver-verified winnable (`easy` and `hard`).
 * `medium` and `expert` use pure random seeded deals.
 */
export function isSolverVerifiedDifficulty(difficulty: KlondikeDifficulty): boolean {
	return difficulty === 'easy' || difficulty === 'hard';
}

export type Foundations = Readonly<Record<FrenchSuit, readonly FrenchCard[]>>;

export interface KlondikeBoardState {
	/** Face-down draw pile; the last element (`stock[stock.length - 1]`) is the next card drawn. */
	readonly stock: readonly FrenchCard[];
	/** Face-up waste pile; the last element (`waste[waste.length - 1]`) is the exposed playable card. */
	readonly waste: readonly FrenchCard[];
	/** 4 suit foundations built ascending from Ace (1) to King (13). */
	readonly foundations: Foundations;
	/** 7 tableau columns, top-to-bottom (last element is the exposed bottom card). */
	readonly tableau: readonly (readonly FrenchCard[])[];
	/** Number of cards turned per `draw-stock` action (1 or 3). */
	readonly drawCount: 1 | 3;
	/** 1-based pass counter through the stock (starts at 1; increments by 1 on each `recycle-stock`). */
	readonly stockPasses: number;
	/** Maximum allowed passes through the stock (`null` for unlimited, `3` for expert). */
	readonly maxStockPasses: number | null;
}

export type KlondikeMove =
	| {
			readonly type: 'draw-stock';
	  }
	| {
			readonly type: 'recycle-stock';
	  }
	| {
			readonly type: 'waste-to-tableau';
			readonly toCol: number;
	  }
	| {
			readonly type: 'waste-to-foundation';
			readonly suit: FrenchSuit;
			/** True when triggered by Horne safe auto-foundation sweep. */
			readonly isAutoFoundation?: boolean;
	  }
	| {
			readonly type: 'tableau-to-tableau';
			readonly fromCol: number;
			/** Index of the first face-up card in the moved suffix (bottom card is `column.length - 1`). */
			readonly cardIndex: number;
			readonly toCol: number;
	  }
	| {
			readonly type: 'tableau-to-foundation';
			readonly fromCol: number;
			readonly suit: FrenchSuit;
			/** True when triggered by Horne safe auto-foundation sweep. */
			readonly isAutoFoundation?: boolean;
	  }
	| {
			readonly type: 'foundation-to-tableau';
			readonly suit: FrenchSuit;
			readonly toCol: number;
	  };

export type KlondikeStatus = 'playing' | 'won' | 'deadlock' | 'abandoned';

export type KlondikeSettings = {
	readonly autoMoveToFoundation: boolean;
	readonly tapToAutoMove: boolean;
	readonly confirmDealAbandon: boolean;
};

export const DEFAULT_KLONDIKE_SETTINGS: KlondikeSettings = {
	autoMoveToFoundation: true,
	tapToAutoMove: false,
	confirmDealAbandon: true,
};

export interface KlondikeSessionSnapshot {
	readonly schemaVersion: 1;
	readonly difficulty: KlondikeDifficulty;
	readonly dealSeed: number;
	readonly initialBoard: KlondikeBoardState;
	readonly board: KlondikeBoardState;
	readonly status: KlondikeStatus;
	readonly elapsedSeconds: number;
	readonly moveCount: number;
	readonly undoCount: number;
	readonly cardsToFoundation: number;
	readonly stockRecycles: number;
	readonly updatedAt: number;
}

export interface SolverOptions {
	/** Maximum number of states to expand before aborting (default: 8_000). */
	readonly maxStates?: number;
	/** Heuristic weight for weighted A* search (default: 3). */
	readonly heuristicWeight?: number;
}

export interface SolverResult {
	readonly solvable: boolean;
	readonly solution: readonly KlondikeMove[];
	readonly statesExplored: number;
	readonly timedOut: boolean;
}

export interface GeneratedDeal {
	readonly difficulty: KlondikeDifficulty;
	readonly seed: number;
	readonly board: KlondikeBoardState;
	readonly verifiedSolvable: boolean;
	readonly solutionLength: number;
	readonly statesExplored: number;
}
