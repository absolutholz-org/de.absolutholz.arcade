import type { FrenchCard, FrenchSuit } from '@arcade/lib-cards/french';

export const FREECELL_DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'] as const;
export type FreeCellDifficulty = (typeof FREECELL_DIFFICULTIES)[number];

export const CASCADE_COUNT = 8;
export const TOTAL_CARDS = 52;

/**
 * Returns the number of active free cells for a difficulty tier.
 * Classic tiers (`easy`, `medium`, `hard`) use 4 free cells; `expert` uses 2.
 */
export function getFreeCellCount(difficulty: FreeCellDifficulty): 2 | 4 {
	return difficulty === 'expert' ? 2 : 4;
}

export type Foundations = Readonly<Record<FrenchSuit, readonly FrenchCard[]>>;

export interface FreeCellBoardState {
	/** 8 tableau columns, top-to-bottom (last element is the exposed bottom card). */
	readonly cascades: readonly (readonly FrenchCard[])[];
	/** Active free cell slots (4 for easy/medium/hard, 2 for expert). */
	readonly freeCells: readonly (FrenchCard | null)[];
	/** 4 suit foundations built ascending from Ace (1) to King (13). */
	readonly foundations: Foundations;
}

export type MoveSource =
	| {
			readonly zone: 'cascade';
			readonly index: number;
			/** Index of the first card in the moved suffix (bottom card is `cascade.length - 1`). */
			readonly cardIndex: number;
	  }
	| {
			readonly zone: 'freecell';
			readonly index: number;
	  };

export type MoveTarget =
	| {
			readonly zone: 'cascade';
			readonly index: number;
	  }
	| {
			readonly zone: 'freecell';
			readonly index: number;
	  }
	| {
			readonly zone: 'foundation';
			readonly suit: FrenchSuit;
	  };

export interface FreeCellMove {
	readonly from: MoveSource;
	readonly to: MoveTarget;
	/** Number of cards moved (1 for single-card moves, > 1 for supermoves). */
	readonly cardCount: number;
	/** True when the move was triggered by Horne safe auto-foundation sweep. */
	readonly isAutoFoundation?: boolean;
}

export type FreeCellStatus = 'playing' | 'won' | 'deadlock' | 'abandoned';

export interface FreeCellSettings {
	readonly fourColorDeck: boolean;
	readonly autoMoveToFoundation: boolean;
	readonly tapToAutoMove: boolean;
	readonly confirmDealAbandon: boolean;
}

export const DEFAULT_FREECELL_SETTINGS: FreeCellSettings = {
	fourColorDeck: false,
	autoMoveToFoundation: true,
	tapToAutoMove: false,
	confirmDealAbandon: true,
};

export interface FreeCellSessionSnapshot {
	readonly schemaVersion: 1;
	readonly difficulty: FreeCellDifficulty;
	readonly dealSeed: number;
	readonly initialBoard: FreeCellBoardState;
	readonly board: FreeCellBoardState;
	readonly status: FreeCellStatus;
	readonly elapsedSeconds: number;
	readonly moveCount: number;
	readonly undoCount: number;
	readonly cardsToFoundation: number;
	readonly supermovesExecuted: number;
	readonly maxFreeCellsUsed: number;
	readonly updatedAt: number;
}

export interface SolverOptions {
	/** Maximum number of states to expand before aborting (default: 15_000). */
	readonly maxStates?: number;
	/** Heuristic weight for weighted A* search (default: 3). */
	readonly heuristicWeight?: number;
}

export interface SolverResult {
	readonly solvable: boolean;
	readonly solution: readonly FreeCellMove[];
	readonly statesExplored: number;
	readonly timedOut: boolean;
}

export interface GeneratedDeal {
	readonly difficulty: FreeCellDifficulty;
	readonly seed: number;
	readonly board: FreeCellBoardState;
	readonly solutionLength: number;
	readonly statesExplored: number;
}
