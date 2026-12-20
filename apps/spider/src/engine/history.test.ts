import type { FrenchCard, FrenchRank, FrenchSuit } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import { canRedo, canUndo, createHistory, isFlawlessRun, pushHistory, redoHistory, undoHistory } from './history';
import { type SpiderBoardState, TABLEAU_COUNT } from './types';
import { applyMove } from './validator';

let cardCounter = 0;

function card(suit: FrenchSuit, rank: FrenchRank, faceUp = true): FrenchCard {
	cardCounter += 1;
	return {
		id: `hist-${cardCounter}-${suit}-${rank}`,
		kind: 'french',
		suit,
		rank,
		faceUp,
		deckIndex: 0,
	};
}

function buildDescendingRun(suit: FrenchSuit, fromRank: FrenchRank, toRank: FrenchRank): FrenchCard[] {
	const cards: FrenchCard[] = [];
	for (let r = fromRank; r >= toRank; r -= 1) {
		cards.push(card(suit, r as FrenchRank, true));
	}
	return cards;
}

describe('Spider history (immutable Undo/Redo)', () => {
	it('restores extracted K->A sets and flipped face-down cards on Undo, and tracks undoCount for isFlawless', () => {
		const hiddenCol0 = card('hearts', 5, false);
		const hiddenCol1 = card('clubs', 9, false);
		const kTo2 = buildDescendingRun('spades', 13, 2);
		const ace = card('spades', 1, true);

		const initialBoard: SpiderBoardState = {
			stock: [],
			tableau: [[hiddenCol0, ...kTo2], [hiddenCol1, ace], ...Array.from({ length: TABLEAU_COUNT - 2 }, () => [])],
			completedSets: 0,
			completedSuits: [],
			suitCount: 4,
		};

		let history = createHistory(initialBoard);
		expect(canUndo(history)).toBe(false);
		expect(canRedo(history)).toBe(false);
		expect(isFlawlessRun(history, true)).toBe(true);

		// Move Ace onto K..2 -> completes K->A set and flips both hiddenCol0 and hiddenCol1
		const afterSetClear = applyMove(history.present, {
			type: 'tableau-to-tableau',
			fromCol: 1,
			cardIndex: 1,
			toCol: 0,
		});
		expect(afterSetClear.completedSets).toBe(1);
		expect(afterSetClear.tableau[0]?.[0]?.faceUp).toBe(true);
		expect(afterSetClear.tableau[1]?.[0]?.faceUp).toBe(true);

		history = pushHistory(history, afterSetClear);
		expect(canUndo(history)).toBe(true);
		expect(history.undoCount).toBe(0);

		// Undo restores completedSets back to 0 and restores both face-down cards
		history = undoHistory(history);
		expect(history.present).toEqual(initialBoard);
		expect(history.present.completedSets).toBe(0);
		expect(history.present.completedSuits).toEqual([]);
		expect(history.present.tableau[0]?.[0]?.faceUp).toBe(false);
		expect(history.present.tableau[1]?.[0]?.faceUp).toBe(false);
		expect(history.undoCount).toBe(1);
		expect(canRedo(history)).toBe(true);
		expect(isFlawlessRun(history, true)).toBe(false);

		// Redo re-applies the set completion without changing undoCount
		history = redoHistory(history);
		expect(history.present).toEqual(afterSetClear);
		expect(history.undoCount).toBe(1);
		expect(canRedo(history)).toBe(false);
	});

	it('clears redo future when a new move is pushed after undo', () => {
		const initialBoard: SpiderBoardState = {
			stock: [],
			tableau: [
				[card('spades', 7)],
				[card('hearts', 8)],
				[card('clubs', 8)],
				...Array.from({ length: TABLEAU_COUNT - 3 }, () => []),
			],
			completedSets: 0,
			completedSuits: [],
			suitCount: 4,
		};

		let history = createHistory(initialBoard);
		const branchA = applyMove(initialBoard, { type: 'tableau-to-tableau', fromCol: 0, cardIndex: 0, toCol: 1 });
		const branchB = applyMove(initialBoard, { type: 'tableau-to-tableau', fromCol: 0, cardIndex: 0, toCol: 2 });

		history = pushHistory(history, branchA);
		history = undoHistory(history);
		expect(canRedo(history)).toBe(true);

		history = pushHistory(history, branchB);
		expect(canRedo(history)).toBe(false);
		expect(history.present).toEqual(branchB);
	});
});
