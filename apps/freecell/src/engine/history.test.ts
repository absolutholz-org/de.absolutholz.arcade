import { describe, expect, it } from 'vitest';
import { dealFromSeed } from './generator';
import { canRedo, canUndo, createHistory, isFlawlessRun, pushHistory, redoHistory, undoHistory } from './history';
import { applyMove } from './validator';

describe('FreeCellHistoryState', () => {
	it('tracks undo/redo immutably and increments undoCount for isFlawless', () => {
		const board0 = dealFromSeed(99, 'easy');
		const board1 = applyMove(board0, {
			from: { zone: 'cascade', index: 0, cardIndex: 6 },
			to: { zone: 'freecell', index: 0 },
			cardCount: 1,
		});
		const board2 = applyMove(board1, {
			from: { zone: 'cascade', index: 1, cardIndex: 6 },
			to: { zone: 'freecell', index: 1 },
			cardCount: 1,
		});

		const h0 = createHistory(board0);
		expect(canUndo(h0)).toBe(false);
		expect(canRedo(h0)).toBe(false);
		expect(h0.undoCount).toBe(0);
		expect(isFlawlessRun(h0, true)).toBe(true);
		expect(isFlawlessRun(h0, false)).toBe(false);

		const h1 = pushHistory(h0, board1);
		const h2 = pushHistory(h1, board2);
		expect(h2.past.length).toBe(2);
		expect(h2.undoCount).toBe(0);

		const hUndo = undoHistory(h2);
		expect(hUndo.present).toBe(board1);
		expect(hUndo.undoCount).toBe(1);
		expect(canRedo(hUndo)).toBe(true);
		expect(isFlawlessRun(hUndo, true)).toBe(false);

		// Redo restores board2 without decrementing undoCount
		const hRedo = redoHistory(hUndo);
		expect(hRedo.present).toBe(board2);
		expect(hRedo.undoCount).toBe(1);
		expect(canRedo(hRedo)).toBe(false);

		// Pushing a new move after undo clears future while retaining undoCount
		const boardAlt = applyMove(board1, {
			from: { zone: 'cascade', index: 2, cardIndex: 6 },
			to: { zone: 'freecell', index: 2 },
			cardCount: 1,
		});
		const hBranch = pushHistory(hUndo, boardAlt);
		expect(canRedo(hBranch)).toBe(false);
		expect(hBranch.undoCount).toBe(1);
	});

	it('respects maxDepth cap and ignores no-op undo/redo', () => {
		const board0 = dealFromSeed(12, 'medium');
		let history = createHistory(board0);

		expect(undoHistory(history)).toBe(history);
		expect(redoHistory(history)).toBe(history);

		for (let i = 0; i < 5; i += 1) {
			history = pushHistory(history, board0, 3);
		}
		expect(history.past.length).toBe(3);
	});
});
