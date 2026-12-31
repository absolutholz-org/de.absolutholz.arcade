import type { PyramidBoardState } from './types';

export interface PyramidHistoryState {
	readonly past: readonly PyramidBoardState[];
	readonly present: PyramidBoardState;
	readonly future: readonly PyramidBoardState[];
	/** Total undo actions executed during the current deal (used for `isFlawless`). */
	readonly undoCount: number;
}

const DEFAULT_MAX_HISTORY_DEPTH = 300;

/**
 * Creates a fresh immutable undo/redo stack for a Pyramid Solitaire deal.
 */
export function createHistory(initial: PyramidBoardState): PyramidHistoryState {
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
	history: PyramidHistoryState,
	next: PyramidBoardState,
	maxDepth = DEFAULT_MAX_HISTORY_DEPTH,
): PyramidHistoryState {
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
 * Reverts to the previous board state (restoring removed cards, stock/waste order,
 * `passesRemaining`, and score) and increments `undoCount`.
 * Returns the original history reference when no past states exist.
 */
export function undoHistory(history: PyramidHistoryState): PyramidHistoryState {
	if (history.past.length === 0) {
		return history;
	}

	const previous = history.past[history.past.length - 1] as PyramidBoardState;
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
export function redoHistory(history: PyramidHistoryState): PyramidHistoryState {
	if (history.future.length === 0) {
		return history;
	}

	const next = history.future[0] as PyramidBoardState;
	return {
		past: [...history.past, history.present],
		present: next,
		future: history.future.slice(1),
		undoCount: history.undoCount,
	};
}

export function canUndo(history: PyramidHistoryState): boolean {
	return history.past.length > 0;
}

export function canRedo(history: PyramidHistoryState): boolean {
	return history.future.length > 0;
}

/**
 * Returns true when the player won without using Undo at any point during the deal.
 */
export function isFlawlessRun(history: Pick<PyramidHistoryState, 'undoCount'>, won: boolean): boolean {
	return won && history.undoCount === 0;
}
