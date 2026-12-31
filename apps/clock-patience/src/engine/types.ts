import type { FrenchCard } from '@arcade/lib-cards/french';

export const CLOCK_DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'] as const;
export type ClockDifficulty = (typeof CLOCK_DIFFICULTIES)[number];

export const CLOCK_PILE_COUNT = 13;
export const CARDS_PER_PILE = 4;
export const TOTAL_CARDS = 52;
export const TOTAL_KINGS = 4;
export const KING_RANK = 13;

/**
 * Clock pile index:
 * - `0`: Center pile (Kings)
 * - `1..12`: Outer clock hour piles (Ace = 1, 2..10 = face value, Jack = 11, Queen = 12)
 */
export type ClockPileIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface ClockPile {
	readonly index: ClockPileIndex;
	/** Face-down stack; the last element (`faceDown[faceDown.length - 1]`) is the top card flipped next. */
	readonly faceDown: readonly FrenchCard[];
	/** Face-up cards tucked onto this hour pile in chronological order. */
	readonly faceUp: readonly FrenchCard[];
}

export type ClockPiles = readonly [
	ClockPile,
	ClockPile,
	ClockPile,
	ClockPile,
	ClockPile,
	ClockPile,
	ClockPile,
	ClockPile,
	ClockPile,
	ClockPile,
	ClockPile,
	ClockPile,
	ClockPile,
];

export type ClockPhase = 'idle' | 'playing' | 'won' | 'lost';

export interface ClockBoardState {
	/** Fixed 13-pile clock layout (index `0` = center Kings, `1..12` = clock hours). */
	readonly piles: ClockPiles;
	/** Currently flipped card waiting to be placed onto its matching clock hour pile. */
	readonly inHand: FrenchCard | null;
	/** Number of Kings tucked face-up onto the center pile (`0..4`). */
	readonly revealedKings: number;
	/** Remaining unflipped face-down cards across all 13 piles (`0..52`). */
	readonly totalFaceDown: number;
	/** Whether the single-use `easy` mode 4th-King rescue has been consumed. */
	readonly rescueUsed: boolean;
	/** Total valid moves executed on this board. */
	readonly moveCount: number;
	/** Wrong-pile placement attempts (tracked in `expert` mode). */
	readonly mistakes: number;
	/** Current lifecycle phase of the deal. */
	readonly phase: ClockPhase;
	/** Deterministic deal seed. */
	readonly seed: number;
	/** Active difficulty tier. */
	readonly difficulty: ClockDifficulty;
}

export type ClockMove =
	| { readonly type: 'draw-center' }
	| { readonly type: 'place-card'; readonly targetPile: ClockPileIndex }
	| { readonly type: 'use-rescue' };

export type ClockSettings = {
	/** When true, automatically places `inHand` on its matching pile when permitted by difficulty. */
	readonly autoPlace: boolean;
	/** When true, highlights the clock hour pile matching `inHand`. */
	readonly highlightTarget: boolean;
	/** When true, asks for confirmation before abandoning an active deal for a new deal. */
	readonly confirmDealAbandon: boolean;
};

export const DEFAULT_CLOCK_SETTINGS: ClockSettings = {
	autoPlace: true,
	highlightTarget: true,
	confirmDealAbandon: true,
};

export interface ClockSessionSnapshot {
	readonly schemaVersion: 1;
	readonly difficulty: ClockDifficulty;
	readonly dealSeed: number;
	readonly initialBoard: ClockBoardState;
	readonly board: ClockBoardState;
	readonly elapsedSeconds: number;
	readonly moveCount: number;
	readonly mistakes: number;
	readonly rescueUsed: boolean;
	readonly updatedAt: number;
}

export interface GeneratedClockDeal {
	readonly difficulty: ClockDifficulty;
	readonly seed: number;
	readonly board: ClockBoardState;
}
