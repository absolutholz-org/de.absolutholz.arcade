import type { FrenchCard, FrenchRank, FrenchSuit } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import { canRedo, canUndo, createHistory, isFlawlessRun, pushHistory, redoHistory, undoHistory } from './history';
import { TRIPEAKS_LAYOUT, type TriPeaksBoardState, type TriPeaksTableauSlot } from './types';
import { applyMove } from './validator';

function makeCard(rank: FrenchRank, suit: FrenchSuit = 'spades', faceUp = true, suffix = ''): FrenchCard {
	return {
		id: `hist-${suit}-${rank}${suffix}`,
		kind: 'french',
		suit,
		rank,
		faceUp,
		deckIndex: 0,
	};
}

function makeBoard(cards: Partial<Record<number, FrenchCard>>, wasteRank: FrenchRank): TriPeaksBoardState {
	const tableau: TriPeaksTableauSlot[] = TRIPEAKS_LAYOUT.map((slot) => ({
		...slot,
		card: cards[slot.index] ?? null,
	}));
	const peaksCleared = [0, 1, 2].filter((idx) => tableau[idx]?.card === null).length;

	return {
		tableau,
		stock: [makeCard(12, 'diamonds', false, '-s1')],
		waste: [makeCard(wasteRank, 'hearts', true, '-w0')],
		streak: 0,
		maxStreak: 0,
		peaksCleared,
		allowWrap: true,
	};
}

describe('TriPeaks immutable Undo/Redo history', () => {
	it('restores cleared cards, face-down cover states, streak, maxStreak, and peaksCleared on Undo', () => {
		// Peak 0 is covered by slots 3 and 4; slot 4 is already cleared so clearing slot 3 uncovers & flips Peak 0!
		const initial = makeBoard(
			{
				0: makeCard(7, 'spades', false, '-peak0'),
				3: makeCard(6, 'clubs', true, '-s3'),
			},
			5,
		);

		let history = createHistory(initial);
		expect(canUndo(history)).toBe(false);
		expect(canRedo(history)).toBe(false);
		expect(isFlawlessRun(history, true)).toBe(true);

		// Move 1: clear slot 3 -> Peak 0 flips face-up, streak = 1
		const afterSlot3 = applyMove(history.present, { type: 'play-card', slotIndex: 3 });
		expect(afterSlot3.tableau[0]?.card?.faceUp).toBe(true);
		expect(afterSlot3.streak).toBe(1);
		expect(afterSlot3.peaksCleared).toBe(2); // slots 1 and 2 were empty; slot 0 still present
		history = pushHistory(history, afterSlot3);

		// Move 2: clear Peak 0 -> peaksCleared = 3, streak = 2
		const afterPeak0 = applyMove(history.present, { type: 'play-card', slotIndex: 0 });
		expect(afterPeak0.peaksCleared).toBe(3);
		expect(afterPeak0.streak).toBe(2);
		expect(afterPeak0.maxStreak).toBe(2);
		history = pushHistory(history, afterPeak0);

		// Undo Move 2: Peak 0 card restored face-up, streak = 1, peaksCleared = 2
		history = undoHistory(history);
		expect(history.undoCount).toBe(1);
		expect(history.present.tableau[0]?.card?.id).toBe('hist-spades-7-peak0');
		expect(history.present.tableau[0]?.card?.faceUp).toBe(true);
		expect(history.present.streak).toBe(1);
		expect(history.present.maxStreak).toBe(1);
		expect(history.present.peaksCleared).toBe(2);
		expect(isFlawlessRun(history, true)).toBe(false);
		expect(canRedo(history)).toBe(true);

		// Undo Move 1: slot 3 restored, Peak 0 flipped back FACE-DOWN, streak = 0
		history = undoHistory(history);
		expect(history.undoCount).toBe(2);
		expect(history.present.tableau[3]?.card?.id).toBe('hist-clubs-6-s3');
		expect(history.present.tableau[0]?.card?.faceUp).toBe(false);
		expect(history.present.streak).toBe(0);
		expect(history.present.maxStreak).toBe(0);
		expect(canUndo(history)).toBe(false);

		// Redo does not increment undoCount
		history = redoHistory(history);
		expect(history.undoCount).toBe(2);
		expect(history.present.tableau[3]?.card).toBeNull();
		expect(history.present.tableau[0]?.card?.faceUp).toBe(true);
		expect(history.present.streak).toBe(1);

		// Pushing a new branch clears redo future
		const drawn = applyMove(history.present, { type: 'draw-stock' });
		history = pushHistory(history, drawn);
		expect(canRedo(history)).toBe(false);
		expect(history.present.streak).toBe(0);
	});

	it('respects maxDepth and returns identical reference when undo/redo is unavailable', () => {
		const initial = makeBoard({ 18: makeCard(6, 'spades', true) }, 5);
		const empty = createHistory(initial);

		expect(undoHistory(empty)).toBe(empty);
		expect(redoHistory(empty)).toBe(empty);

		const step1 = applyMove(initial, { type: 'play-card', slotIndex: 18 });
		const step2 = applyMove(step1, { type: 'draw-stock' });

		let capped = pushHistory(empty, step1, 1);
		capped = pushHistory(capped, step2, 1);
		expect(capped.past).toHaveLength(1);
		expect(capped.past[0]).toBe(step1);
	});
});
