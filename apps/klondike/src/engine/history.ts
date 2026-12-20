import type { KlondikeBoardState } from './types';

export interface KlondikeHistoryState {
	readonly past: readonly KlondikeBoardState[];
	readonly present: KlondikeBoardState;
	readonly future: readonly KlondikeBoardState[];
	/** Total undo actions executed during the current deal (used for `isFlawless`). */
	readonly undoCount: number;
}

const DEFAULT_MAX_HISTORY_DEPTH = 300;

/**
 * Creates a fresh immutable undo/redo stack for a Klondike deal.
 */
export function createHistory(initial: KlondikeBoardState): KlondikeHistoryState {
	return {
		past: [],
		present: initial,
		future: [],
		undoCount: 0,
	};
}

/**
 * Pushes a new board state onto the history stack, clearing any redo future.
 */
export function pushHistory(
	history: KlondikeHistoryState,
	next: KlondikeBoardState,
	maxDepth = DEFAULT_MAX_HISTORY_DEPTH,
): KlondikeHistoryState {
	const nextPast = [...history.past, history.present];
	if (nextPast.length > maxDepth) {
		nextPast.shift();
	}

	return {
		past: nextPast,
		present: next,
		future: [],
		undoCount: history.undoCount,
	};
}

/**
 * Reverts to the previous board state (including restoring any auto-flipped face-down cards)
 * and increments `undoCount`. Returns the original history reference when no past states exist.
 */
export function undoHistory(history: KlondikeHistoryState): KlondikeHistoryState {
	if (history.past.length === 0) {
		return history;
	}

	const previous = history.past[history.past.length - 1] as KlondikeBoardState;
	return {
		past: history.past.slice(0, -1),
		present: previous,
		future: [history.present, ...history.future],
		undoCount: history.undoCount + 1,
	};
}

/**
 * Re-applies the next undone board state without altering `undoCount`.
 * Returns the original history reference when no future states exist.
 */
export function redoHistory(history: KlondikeHistoryState): KlondikeHistoryState {
	if (history.future.length === 0) {
		return history;
	}

	const next = history.future[0] as KlondikeBoardState;
	return {
		past: [...history.past, history.present],
		present: next,
		future: history.future.slice(1),
		undoCount: history.undoCount,
	};
}

export function canUndo(history: KlondikeHistoryState): boolean {
	return history.past.length > 0;
}

export function canRedo(history: KlondikeHistoryState): boolean {
	return history.future.length > 0;
}

/**
 * Returns true when the player won without using Undo at any point during the deal.
 */
export function isFlawlessRun(history: Pick<KlondikeHistoryState, 'undoCount'>, won: boolean): boolean {
	return won && history.undoCount === 0;
}
