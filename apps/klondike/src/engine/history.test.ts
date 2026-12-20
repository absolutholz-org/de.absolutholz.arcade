import type { FrenchCard, FrenchRank, FrenchSuit } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import { canRedo, canUndo, createHistory, isFlawlessRun, pushHistory, redoHistory, undoHistory } from './history';
import type { KlondikeBoardState } from './types';
import { applyMove } from './validator';

function makeCard(suit: FrenchSuit, rank: FrenchRank, faceUp = true): FrenchCard {
	return {
		id: `0-${suit}-${rank}`,
		kind: 'french',
		suit,
		rank,
		faceUp,
		deckIndex: 0,
	};
}

describe('Klondike immutable history & undo face-down restoration', () => {
	it('re-hides an auto-flipped face-down tableau card on Undo and re-flips it on Redo', () => {
		const initial: KlondikeBoardState = {
			stock: [],
			waste: [],
			foundations: { spades: [], hearts: [], diamonds: [], clubs: [] },
			tableau: [[makeCard('clubs', 7, false), makeCard('spades', 1, true)], [], [], [], [], [], []],
			drawCount: 1,
			stockPasses: 1,
			maxStockPasses: null,
		};

		let history = createHistory(initial);
		expect(canUndo(history)).toBe(false);
		expect(canRedo(history)).toBe(false);
		expect(isFlawlessRun(history, true)).toBe(true);

		// Move A♠ to foundation -> auto-flips 7♣ face-up
		const afterMove = applyMove(initial, { type: 'tableau-to-foundation', fromCol: 0, suit: 'spades' });
		expect(afterMove.tableau[0]?.[0]?.faceUp).toBe(true);

		history = pushHistory(history, afterMove);
		expect(canUndo(history)).toBe(true);
		expect(canRedo(history)).toBe(false);

		// Undo restores 7♣ back to face-down and increments undoCount
		history = undoHistory(history);
		expect(history.present.tableau[0]?.[0]?.faceUp).toBe(false);
		expect(history.present.tableau[0]).toHaveLength(2);
		expect(history.undoCount).toBe(1);
		expect(canRedo(history)).toBe(true);
		expect(isFlawlessRun(history, true)).toBe(false);

		// Redo re-applies the move and keeps undoCount unchanged
		history = redoHistory(history);
		expect(history.present.tableau[0]?.[0]?.faceUp).toBe(true);
		expect(history.present.foundations.spades).toHaveLength(1);
		expect(history.undoCount).toBe(1);
	});

	it('clears redo future when a new move is pushed after Undo', () => {
		const initial: KlondikeBoardState = {
			stock: [makeCard('hearts', 9, false), makeCard('spades', 1, false)],
			waste: [],
			foundations: { spades: [], hearts: [], diamonds: [], clubs: [] },
			tableau: [[], [], [], [], [], [], []],
			drawCount: 1,
			stockPasses: 1,
			maxStockPasses: null,
		};

		let history = createHistory(initial);
		const afterDraw1 = applyMove(initial, { type: 'draw-stock' });
		const afterDraw2 = applyMove(afterDraw1, { type: 'draw-stock' });

		history = pushHistory(history, afterDraw1);
		history = pushHistory(history, afterDraw2);
		history = undoHistory(history);
		expect(canRedo(history)).toBe(true);

		const altMove = applyMove(afterDraw1, { type: 'waste-to-foundation', suit: 'spades' });
		history = pushHistory(history, altMove);
		expect(canRedo(history)).toBe(false);
		expect(history.present.foundations.spades).toHaveLength(1);
	});
});
