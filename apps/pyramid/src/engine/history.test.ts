import { describe, expect, it } from 'vitest';
import { dealFromSeed } from './generator';
import { canRedo, canUndo, createHistory, isFlawlessRun, pushHistory, redoHistory, undoHistory } from './history';
import { applyMove } from './validator';

describe('Pyramid history', () => {
	it('restores exact board state, stock/waste order, and passesRemaining across undo and redo', () => {
		const initial = dealFromSeed(321, 'hard'); // passesRemaining: 1
		let history = createHistory(initial);

		expect(canUndo(history)).toBe(false);
		expect(canRedo(history)).toBe(false);
		expect(isFlawlessRun(history, true)).toBe(true);

		// Draw all 24 cards from stock into waste
		let board = initial;
		for (let step = 0; step < 24; step += 1) {
			board = applyMove(board, { type: 'draw-stock' });
			history = pushHistory(history, board);
		}
		const beforeRecycle = board;
		expect(beforeRecycle.stock).toHaveLength(0);
		expect(beforeRecycle.waste).toHaveLength(24);
		expect(beforeRecycle.passesRemaining).toBe(1);

		// Recycle stock (passesRemaining 1 -> 0)
		const afterRecycle = applyMove(beforeRecycle, { type: 'recycle-stock' });
		history = pushHistory(history, afterRecycle);
		expect(history.present.passesRemaining).toBe(0);
		expect(history.present.stock).toHaveLength(24);
		expect(history.present.waste).toHaveLength(0);

		// Undo recycle -> exact beforeRecycle state & passesRemaining restored
		history = undoHistory(history);
		expect(history.present).toEqual(beforeRecycle);
		expect(history.present.passesRemaining).toBe(1);
		expect(history.present.waste).toHaveLength(24);
		expect(history.undoCount).toBe(1);
		expect(canRedo(history)).toBe(true);
		expect(isFlawlessRun(history, true)).toBe(false);

		// Redo recycle -> exact afterRecycle state restored without changing undoCount
		history = redoHistory(history);
		expect(history.present).toEqual(afterRecycle);
		expect(history.present.passesRemaining).toBe(0);
		expect(history.undoCount).toBe(1);
		expect(canRedo(history)).toBe(false);
	});

	it('clears redo future when pushing a new state after undo', () => {
		const initial = dealFromSeed(99, 'medium');
		let history = createHistory(initial);

		const step1 = applyMove(initial, { type: 'draw-stock' });
		history = pushHistory(history, step1);

		const step2 = applyMove(step1, { type: 'draw-stock' });
		history = pushHistory(history, step2);

		history = undoHistory(history);
		expect(canRedo(history)).toBe(true);

		const branchStep = applyMove(history.present, { type: 'draw-stock' });
		history = pushHistory(history, branchStep);
		expect(canRedo(history)).toBe(false);
		expect(history.future).toHaveLength(0);
	});

	it('returns the same reference when undoing empty past or redoing empty future', () => {
		const initial = dealFromSeed(7, 'easy');
		const history = createHistory(initial);

		expect(undoHistory(history)).toBe(history);
		expect(redoHistory(history)).toBe(history);
	});
});
