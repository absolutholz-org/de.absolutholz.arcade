import type { FreeCellBoardState } from './types';

export interface FreeCellHistoryState {
	readonly past: readonly FreeCellBoardState[];
	readonly present: FreeCellBoardState;
	readonly future: readonly FreeCellBoardState[];
	/** Total undo actions executed during the current deal (used for `isFlawless`). */
	readonly undoCount: number;
}

const DEFAULT_MAX_HISTORY_DEPTH = 300;

/**
 * Creates a fresh immutable undo/redo stack for a deal.
 */
export function createHistory(initial: FreeCellBoardState): FreeCellHistoryState {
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
	history: FreeCellHistoryState,
	next: FreeCellBoardState,
	maxDepth = DEFAULT_MAX_HISTORY_DEPTH,
): FreeCellHistoryState {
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
 * Reverts to the previous board state and increments `undoCount`.
 * Returns the original history reference when no past states exist.
 */
export function undoHistory(history: FreeCellHistoryState): FreeCellHistoryState {
	if (history.past.length === 0) {
		return history;
	}

	const previous = history.past[history.past.length - 1] as FreeCellBoardState;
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
export function redoHistory(history: FreeCellHistoryState): FreeCellHistoryState {
	if (history.future.length === 0) {
		return history;
	}

	const next = history.future[0] as FreeCellBoardState;
	return {
		past: [...history.past, history.present],
		present: next,
		future: history.future.slice(1),
		undoCount: history.undoCount,
	};
}

export function canUndo(history: FreeCellHistoryState): boolean {
	return history.past.length > 0;
}

export function canRedo(history: FreeCellHistoryState): boolean {
	return history.future.length > 0;
}

/**
 * Returns true when the player won without using Undo at any point during the deal.
 */
export function isFlawlessRun(history: Pick<FreeCellHistoryState, 'undoCount'>, won: boolean): boolean {
	return won && history.undoCount === 0;
}
