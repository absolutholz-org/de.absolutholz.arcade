import type { TriPeaksBoardState } from './types';

export interface TriPeaksHistoryState {
	readonly past: readonly TriPeaksBoardState[];
	readonly present: TriPeaksBoardState;
	readonly future: readonly TriPeaksBoardState[];
	/** Total undo actions executed during the current deal (used for `isFlawlessRun`). */
	readonly undoCount: number;
}

const DEFAULT_MAX_HISTORY_DEPTH = 150;

/**
 * Creates a fresh immutable undo/redo stack for a TriPeaks Solitaire deal.
 */
export function createHistory(initial: TriPeaksBoardState): TriPeaksHistoryState {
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
	history: TriPeaksHistoryState,
	next: TriPeaksBoardState,
	maxDepth = DEFAULT_MAX_HISTORY_DEPTH,
): TriPeaksHistoryState {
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
 * Reverts to the previous board state (restoring cleared cards, face-down cover states,
 * `streak`, `maxStreak`, and `peaksCleared`) and increments `undoCount`.
 * Returns the original history reference when no past states exist.
 */
export function undoHistory(history: TriPeaksHistoryState): TriPeaksHistoryState {
	if (history.past.length === 0) {
		return history;
	}

	const previous = history.past[history.past.length - 1] as TriPeaksBoardState;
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
export function redoHistory(history: TriPeaksHistoryState): TriPeaksHistoryState {
	if (history.future.length === 0) {
		return history;
	}

	const next = history.future[0] as TriPeaksBoardState;
	return {
		past: [...history.past, history.present],
		present: next,
		future: history.future.slice(1),
		undoCount: history.undoCount,
	};
}

export function canUndo(history: TriPeaksHistoryState): boolean {
	return history.past.length > 0;
}

export function canRedo(history: TriPeaksHistoryState): boolean {
	return history.future.length > 0;
}

/**
 * Returns true when the player won without using Undo at any point during the deal.
 */
export function isFlawlessRun(history: Pick<TriPeaksHistoryState, 'undoCount'>, won: boolean): boolean {
	return won && history.undoCount === 0;
}
