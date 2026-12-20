import type { FrenchCard, FrenchRank, FrenchSuit } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import { type SpiderBoardState, TABLEAU_COUNT } from './types';
import {
	applyMove,
	canDealRow,
	canPlaceOnTableau,
	findHintMove,
	getLegalMoves,
	getMovableRunStartIndex,
	getRemainingDeals,
	hasAnyLegalMove,
	isMovableTableauSuffix,
	isWon,
	validateMove,
} from './validator';

let cardCounter = 0;

function card(suit: FrenchSuit, rank: FrenchRank, faceUp = true): FrenchCard {
	cardCounter += 1;
	return {
		id: `test-${cardCounter}-${suit}-${rank}`,
		kind: 'french',
		suit,
		rank,
		faceUp,
		deckIndex: 0,
	};
}

function createEmptyBoard(overrides: Partial<SpiderBoardState> = {}): SpiderBoardState {
	return {
		stock: [],
		tableau: Array.from({ length: TABLEAU_COUNT }, () => []),
		completedSets: 0,
		completedSuits: [],
		suitCount: 4,
		...overrides,
	};
}

function buildDescendingRun(suit: FrenchSuit, fromRank: FrenchRank, toRank: FrenchRank): FrenchCard[] {
	const cards: FrenchCard[] = [];
	for (let r = fromRank; r >= toRank; r -= 1) {
		cards.push(card(suit, r as FrenchRank, true));
	}
	return cards;
}

describe('Spider validator & state transitions', () => {
	it('allows stacking any suit on rank + 1 and any card on an empty column', () => {
		expect(canPlaceOnTableau(card('hearts', 6), [card('spades', 7)])).toBe(true);
		expect(canPlaceOnTableau(card('spades', 6), [card('spades', 7)])).toBe(true);
		expect(canPlaceOnTableau(card('clubs', 5), [card('diamonds', 7)])).toBe(false);
		expect(canPlaceOnTableau(card('diamonds', 8), [card('clubs', 7)])).toBe(false);
		expect(canPlaceOnTableau(card('hearts', 3), [])).toBe(true);
		expect(canPlaceOnTableau(card('hearts', 6), [card('spades', 7, false)])).toBe(false);
	});

	it('allows picking up only same-suit descending runs, while dropping onto any suit of rank + 1', () => {
		const board = createEmptyBoard({
			tableau: [
				// Mixed-suit descending suffix: 9♠ -> 8♥ -> 7♥ (only 8♥-7♥ is movable as a run)
				[card('spades', 9), card('hearts', 8), card('hearts', 7)],
				[card('clubs', 9)],
				[card('diamonds', 10)],
				[],
				[],
				[],
				[],
				[],
				[],
				[],
			],
		});

		expect(getMovableRunStartIndex(board.tableau[0] as readonly FrenchCard[])).toBe(1);
		expect(isMovableTableauSuffix(board.tableau[0] as readonly FrenchCard[], 1)).toBe(true);
		expect(isMovableTableauSuffix(board.tableau[0] as readonly FrenchCard[], 0)).toBe(false);

		// Attempting to pick up mixed-suit 9♠-8♥-7♥ is rejected
		expect(validateMove(board, { type: 'tableau-to-tableau', fromCol: 0, cardIndex: 0, toCol: 2 })).toEqual({
			valid: false,
			reason: 'invalid-run',
		});

		// Picking up same-suit 8♥-7♥ and dropping onto off-suit 9♣ is legal
		const validMove = { type: 'tableau-to-tableau' as const, fromCol: 0, cardIndex: 1, toCol: 1 };
		expect(validateMove(board, validMove)).toEqual({ valid: true });

		const next = applyMove(board, validMove);
		expect(next.tableau[0]).toHaveLength(1);
		expect(next.tableau[0]?.[0]?.rank).toBe(9);
		expect(next.tableau[1]).toHaveLength(3);
		expect(next.tableau[1]?.map((c) => `${c.suit[0]}${c.rank}`)).toEqual(['c9', 'h8', 'h7']);
	});

	it('automatically extracts a completed same-suit K->A sequence and flips any newly exposed face-down card', () => {
		const hiddenCard = card('diamonds', 4, false);
		const kTo3 = buildDescendingRun('spades', 13, 3);
		const twoAndAce = buildDescendingRun('spades', 2, 1);

		const board = createEmptyBoard({
			tableau: [[hiddenCard, ...kTo3], [card('clubs', 10, false), ...twoAndAce], [], [], [], [], [], [], [], []],
		});

		const next = applyMove(board, {
			type: 'tableau-to-tableau',
			fromCol: 1,
			cardIndex: 1,
			toCol: 0,
		});

		expect(next.completedSets).toBe(1);
		expect(next.completedSuits).toEqual(['spades']);
		// K->A removed from col 0, and hiddenCard beneath it was flipped face-up
		expect(next.tableau[0]).toHaveLength(1);
		expect(next.tableau[0]?.[0]?.id).toBe(hiddenCard.id);
		expect(next.tableau[0]?.[0]?.faceUp).toBe(true);
		// Source col 1 also flipped its newly exposed face-down card
		expect(next.tableau[1]).toHaveLength(1);
		expect(next.tableau[1]?.[0]?.faceUp).toBe(true);
	});

	it('does NOT extract a K->A sequence if suits are mixed', () => {
		const kTo2Spades = buildDescendingRun('spades', 13, 2);
		const aceHearts = card('hearts', 1);

		const board = createEmptyBoard({
			tableau: [kTo2Spades, [aceHearts], [], [], [], [], [], [], [], []],
		});

		const next = applyMove(board, {
			type: 'tableau-to-tableau',
			fromCol: 1,
			cardIndex: 0,
			toCol: 0,
		});

		expect(next.completedSets).toBe(0);
		expect(next.tableau[0]).toHaveLength(13);
	});

	it('also extracts a completed K->A sequence when triggered by deal-row', () => {
		const kTo2Spades = buildDescendingRun('spades', 13, 2);
		const hiddenUnderRun = card('hearts', 9, false);
		// Stock pops from the end; col 0 receives stock[9] (last element)
		const stock: FrenchCard[] = [
			card('clubs', 5, false),
			card('clubs', 6, false),
			card('clubs', 7, false),
			card('clubs', 8, false),
			card('clubs', 9, false),
			card('clubs', 10, false),
			card('clubs', 11, false),
			card('clubs', 12, false),
			card('clubs', 13, false),
			card('spades', 1, false), // popped first -> dealt to col 0!
		];

		const board = createEmptyBoard({
			stock,
			tableau: [
				[hiddenUnderRun, ...kTo2Spades],
				[card('hearts', 2)],
				[card('hearts', 3)],
				[card('hearts', 4)],
				[card('hearts', 5)],
				[card('hearts', 6)],
				[card('hearts', 7)],
				[card('hearts', 8)],
				[card('hearts', 9)],
				[card('hearts', 10)],
			],
		});

		expect(getRemainingDeals(board)).toBe(1);
		const next = applyMove(board, { type: 'deal-row' });

		expect(next.stock).toHaveLength(0);
		expect(next.completedSets).toBe(1);
		expect(next.completedSuits).toEqual(['spades']);
		expect(next.tableau[0]).toHaveLength(1);
		expect(next.tableau[0]?.[0]?.id).toBe(hiddenUnderRun.id);
		expect(next.tableau[0]?.[0]?.faceUp).toBe(true);
	});

	it('blocks deal-row when any tableau column is empty and requireNonEmptyToDeal is true', () => {
		const stock = Array.from({ length: 10 }, (_, idx) => card('spades', ((idx % 13) + 1) as FrenchRank, false));
		const board = createEmptyBoard({
			stock,
			tableau: [
				[card('spades', 1)],
				[card('spades', 2)],
				[], // Empty column!
				[card('spades', 4)],
				[card('spades', 5)],
				[card('spades', 6)],
				[card('spades', 7)],
				[card('spades', 8)],
				[card('spades', 9)],
				[card('spades', 10)],
			],
		});

		expect(canDealRow(board, { requireNonEmptyToDeal: true })).toBe(false);
		expect(validateMove(board, { type: 'deal-row' }, { requireNonEmptyToDeal: true })).toEqual({
			valid: false,
			reason: 'empty-column-blocks-deal',
		});

		// Permitted when requireNonEmptyToDeal is false
		expect(canDealRow(board, { requireNonEmptyToDeal: false })).toBe(true);
		const dealt = applyMove(board, { type: 'deal-row' }, { requireNonEmptyToDeal: false });
		expect(dealt.stock).toHaveLength(0);
		expect(dealt.tableau[2]).toHaveLength(1);
		expect(dealt.tableau[2]?.[0]?.faceUp).toBe(true);
	});

	it('detects victory at completedSets === 8 and deadlock when no legal moves remain', () => {
		const wonBoard = createEmptyBoard({
			completedSets: 8,
			completedSuits: ['spades', 'spades', 'hearts', 'hearts', 'diamonds', 'diamonds', 'clubs', 'clubs'],
		});
		expect(isWon(wonBoard)).toBe(true);
		expect(hasAnyLegalMove(wonBoard)).toBe(false);
		expect(getLegalMoves(wonBoard)).toEqual([]);
		expect(findHintMove(wonBoard)).toBeNull();

		// Deadlocked board: stock empty, all 10 columns occupied with Kings (rank 13) so no card can land on rank+1
		const deadlockedBoard = createEmptyBoard({
			stock: [],
			tableau: Array.from({ length: TABLEAU_COUNT }, () => [card('spades', 13)]),
		});
		expect(isWon(deadlockedBoard)).toBe(false);
		expect(hasAnyLegalMove(deadlockedBoard)).toBe(false);
		expect(getLegalMoves(deadlockedBoard)).toEqual([]);
		expect(findHintMove(deadlockedBoard)).toBeNull();
	});

	it('findHintMove prioritizes completing K->A sets and same-suit builds over off-suit moves or dealing', () => {
		const kTo2 = buildDescendingRun('spades', 13, 2);
		const stock = Array.from({ length: 10 }, (_, idx) => card('hearts', ((idx % 13) + 1) as FrenchRank, false));
		const board = createEmptyBoard({
			stock,
			tableau: [
				kTo2,
				[card('spades', 1)],
				[card('hearts', 8)],
				[card('clubs', 7)],
				[card('diamonds', 13)],
				[card('diamonds', 13)],
				[card('diamonds', 13)],
				[card('diamonds', 13)],
				[card('diamonds', 13)],
				[card('diamonds', 13)],
			],
		});

		const hint = findHintMove(board);
		expect(hint).toEqual({
			type: 'tableau-to-tableau',
			fromCol: 1,
			cardIndex: 0,
			toCol: 0,
		});
	});
});
