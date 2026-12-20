import type { FrenchCard, FrenchRank, FrenchSuit } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import { TRIPEAKS_LAYOUT, type TriPeaksBoardState, type TriPeaksTableauSlot } from './types';
import {
	applyMove,
	canMatchRank,
	findHintMove,
	getLegalMoves,
	getRemainingTableauCount,
	hasAnyLegalMove,
	isSlotUncovered,
	isWon,
	validateMove,
} from './validator';

function makeCard(rank: FrenchRank, suit: FrenchSuit = 'spades', faceUp = true, suffix = ''): FrenchCard {
	return {
		id: `test-${suit}-${rank}${suffix}`,
		kind: 'french',
		suit,
		rank,
		faceUp,
		deckIndex: 0,
	};
}

function makeBoard(overrides: {
	cards?: Partial<Record<number, FrenchCard>>;
	stock?: readonly FrenchCard[];
	waste?: readonly FrenchCard[];
	streak?: number;
	maxStreak?: number;
	allowWrap?: boolean;
}): TriPeaksBoardState {
	const cards = overrides.cards ?? {};
	const tableau: TriPeaksTableauSlot[] = TRIPEAKS_LAYOUT.map((slot) => ({
		...slot,
		card: cards[slot.index] ?? null,
	}));
	const peaksCleared = [0, 1, 2].filter((idx) => tableau[idx]?.card === null).length;

	return {
		tableau,
		stock: overrides.stock ?? [],
		waste: overrides.waste ?? [makeCard(5, 'hearts', true, '-w')],
		streak: overrides.streak ?? 0,
		maxStreak: overrides.maxStreak ?? 0,
		peaksCleared,
		allowWrap: overrides.allowWrap ?? true,
	};
}

describe('TriPeaks validator & move mechanics', () => {
	it('auto-flips a covered parent card ONLY after both covering children are cleared', () => {
		// Slot 9 is covered by slots 18 and 19
		const board = makeBoard({
			cards: {
				9: makeCard(8, 'clubs', false, '-9'),
				18: makeCard(6, 'spades', true, '-18'),
				19: makeCard(7, 'diamonds', true, '-19'),
			},
			waste: [makeCard(5, 'hearts', true, '-w')],
		});

		expect(isSlotUncovered(board, 9)).toBe(false);
		expect(validateMove(board, { type: 'play-card', slotIndex: 9 })).toEqual({
			valid: false,
			reason: 'card-covered',
		});

		// Clear first child (slot 18: rank 6 matches waste 5)
		const afterFirst = applyMove(board, { type: 'play-card', slotIndex: 18 });
		expect(afterFirst.tableau[18]?.card).toBeNull();
		expect(isSlotUncovered(afterFirst, 9)).toBe(false);
		expect(afterFirst.tableau[9]?.card?.faceUp).toBe(false);

		// Clear second child (slot 19: rank 7 matches waste 6) -> slot 9 automatically flips face-up
		const afterSecond = applyMove(afterFirst, { type: 'play-card', slotIndex: 19 });
		expect(afterSecond.tableau[19]?.card).toBeNull();
		expect(isSlotUncovered(afterSecond, 9)).toBe(true);
		expect(afterSecond.tableau[9]?.card?.faceUp).toBe(true);

		// Now slot 9 (rank 8) can be played onto waste (rank 7)
		const afterParent = applyMove(afterSecond, { type: 'play-card', slotIndex: 9 });
		expect(getRemainingTableauCount(afterParent)).toBe(0);
		expect(isWon(afterParent)).toBe(true);
	});

	it('enforces +/-1 rank matching with K<->A wrap enabled vs. disabled', () => {
		expect(canMatchRank(1, 13, true)).toBe(true);
		expect(canMatchRank(13, 1, true)).toBe(true);
		expect(canMatchRank(1, 13, false)).toBe(false);
		expect(canMatchRank(13, 1, false)).toBe(false);
		expect(canMatchRank(2, 1, false)).toBe(true);
		expect(canMatchRank(12, 13, false)).toBe(true);
		expect(canMatchRank(5, 5, true)).toBe(false);

		const wrapBoard = makeBoard({
			cards: { 18: makeCard(1, 'spades', true) },
			waste: [makeCard(13, 'hearts', true)],
			allowWrap: true,
		});
		expect(validateMove(wrapBoard, { type: 'play-card', slotIndex: 18 })).toEqual({ valid: true });

		const noWrapBoard = makeBoard({
			cards: { 18: makeCard(1, 'spades', true) },
			waste: [makeCard(13, 'hearts', true)],
			allowWrap: false,
		});
		expect(validateMove(noWrapBoard, { type: 'play-card', slotIndex: 18 })).toEqual({
			valid: false,
			reason: 'rank-mismatch',
		});
	});

	it('increments streak & maxStreak on tableau plays and resets streak to 0 on draw-stock', () => {
		const board = makeBoard({
			cards: {
				18: makeCard(6, 'spades', true),
				19: makeCard(7, 'hearts', true),
				20: makeCard(11, 'clubs', true),
			},
			stock: [makeCard(10, 'diamonds', false)],
			waste: [makeCard(5, 'hearts', true)],
		});

		const step1 = applyMove(board, { type: 'play-card', slotIndex: 18 });
		expect(step1.streak).toBe(1);
		expect(step1.maxStreak).toBe(1);

		const step2 = applyMove(step1, { type: 'play-card', slotIndex: 19 });
		expect(step2.streak).toBe(2);
		expect(step2.maxStreak).toBe(2);

		const step3 = applyMove(step2, { type: 'draw-stock' });
		expect(step3.streak).toBe(0);
		expect(step3.maxStreak).toBe(2);
		expect(step3.stock).toHaveLength(0);
		expect(step3.waste[step3.waste.length - 1]?.rank).toBe(10);
		expect(step3.waste[step3.waste.length - 1]?.faceUp).toBe(true);

		// Play after draw starts a new streak without lowering maxStreak
		const step4 = applyMove(step3, { type: 'play-card', slotIndex: 20 });
		expect(step4.streak).toBe(1);
		expect(step4.maxStreak).toBe(2);
	});

	it('tracks peaksCleared from 0 to 3 as apex slots 0, 1, and 2 are cleared', () => {
		const board = makeBoard({
			cards: {
				0: makeCard(6, 'spades', true),
				1: makeCard(7, 'hearts', true),
				2: makeCard(8, 'clubs', true),
			},
			waste: [makeCard(5, 'diamonds', true)],
		});

		expect(board.peaksCleared).toBe(0);

		const afterPeak0 = applyMove(board, { type: 'play-card', slotIndex: 0 });
		expect(afterPeak0.peaksCleared).toBe(1);

		const afterPeak1 = applyMove(afterPeak0, { type: 'play-card', slotIndex: 1 });
		expect(afterPeak1.peaksCleared).toBe(2);

		const afterPeak2 = applyMove(afterPeak1, { type: 'play-card', slotIndex: 2 });
		expect(afterPeak2.peaksCleared).toBe(3);
		expect(isWon(afterPeak2)).toBe(true);
	});

	it('detects deadlock when stock is empty and no uncovered tableau card matches top waste', () => {
		const deadlocked = makeBoard({
			cards: {
				18: makeCard(2, 'spades', true),
				19: makeCard(9, 'hearts', true),
			},
			stock: [],
			waste: [makeCard(5, 'clubs', true)],
		});

		expect(isWon(deadlocked)).toBe(false);
		expect(hasAnyLegalMove(deadlocked)).toBe(false);
		expect(getLegalMoves(deadlocked)).toEqual([]);
		expect(findHintMove(deadlocked)).toBeNull();

		// Adding a stock card resolves deadlock
		const withStock: TriPeaksBoardState = {
			...deadlocked,
			stock: [makeCard(3, 'diamonds', false)],
		};
		expect(hasAnyLegalMove(withStock)).toBe(true);
		expect(findHintMove(withStock)).toEqual({ type: 'draw-stock' });
	});

	it('findHintMove prefers the playable tableau card that uncovers the most parent cards', () => {
		// Slot 21 is shared between slot 11 and slot 12!
		// If slots 20 and 22 are already cleared, clearing slot 21 uncovers BOTH 11 and 12 (2 cards).
		// Slot 18 only uncovers slot 9 (since slot 19 is cleared) -> 1 card.
		const board = makeBoard({
			cards: {
				9: makeCard(10, 'clubs', false),
				11: makeCard(11, 'spades', false),
				12: makeCard(12, 'hearts', false),
				18: makeCard(6, 'spades', true),
				21: makeCard(4, 'diamonds', true),
			},
			stock: [makeCard(2, 'clubs', false)],
			waste: [makeCard(5, 'hearts', true)],
		});

		const hint = findHintMove(board);
		expect(hint).toEqual({ type: 'play-card', slotIndex: 21 });
	});
});
