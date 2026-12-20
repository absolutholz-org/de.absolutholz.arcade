import type { FrenchCard, FrenchRank, FrenchSuit } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import type { Foundations, FreeCellBoardState } from './types';
import {
	applyMove,
	applySafeAutoFoundationSweep,
	calculateSupermoveCapacity,
	hasAnyLegalMove,
	isAutoCompleteReady,
	isSafeAutoFoundationCard,
	isWon,
	validateMove,
} from './validator';

function makeCard(suit: FrenchSuit, rank: FrenchRank): FrenchCard {
	return {
		id: `0-${suit}-${rank}`,
		kind: 'french',
		suit,
		rank,
		faceUp: true,
		deckIndex: 0,
	};
}

function makeFoundations(ranks: Partial<Record<FrenchSuit, number>> = {}): Foundations {
	const buildPile = (suit: FrenchSuit): FrenchCard[] => {
		const top = ranks[suit] ?? 0;
		const pile: FrenchCard[] = [];
		for (let r = 1; r <= top; r += 1) {
			pile.push(makeCard(suit, r as FrenchRank));
		}
		return pile;
	};

	return {
		spades: buildPile('spades'),
		hearts: buildPile('hearts'),
		diamonds: buildPile('diamonds'),
		clubs: buildPile('clubs'),
	};
}

function makeBoard(overrides: Partial<FreeCellBoardState> = {}): FreeCellBoardState {
	return {
		cascades: [[], [], [], [], [], [], [], []],
		freeCells: [null, null, null, null],
		foundations: makeFoundations(),
		...overrides,
	};
}

describe('calculateSupermoveCapacity', () => {
	it('computes M = (1 + F_empty) * 2^(C_empty*) for non-empty target cascades', () => {
		const board = makeBoard({
			cascades: [
				[makeCard('spades', 10)],
				[makeCard('hearts', 9)],
				[makeCard('clubs', 8)],
				[makeCard('diamonds', 7)],
				[makeCard('spades', 6)],
				[makeCard('hearts', 5)],
				[], // 1 empty cascade
				[], // 2 empty cascades
			],
			freeCells: [makeCard('clubs', 13), null, null, null], // 3 empty free cells
		});

		// Target cascade 0 is non-empty -> F_empty = 3, C_empty* = 2 -> (1 + 3) * 2^2 = 16
		expect(calculateSupermoveCapacity(board, 0)).toBe(16);
	});

	it('excludes the destination cascade from C_empty* when moving into an empty cascade', () => {
		const board = makeBoard({
			cascades: [
				[makeCard('spades', 10)],
				[makeCard('hearts', 9)],
				[makeCard('clubs', 8)],
				[makeCard('diamonds', 7)],
				[makeCard('spades', 6)],
				[makeCard('hearts', 5)],
				[makeCard('clubs', 4)],
				[], // 1 empty cascade (index 7)
			],
			freeCells: [makeCard('clubs', 13), makeCard('hearts', 13), null, null], // 2 empty free cells
		});

		// Non-empty target (col 0): (1 + 2) * 2^1 = 6
		expect(calculateSupermoveCapacity(board, 0)).toBe(6);
		// Empty target (col 7): excludes col 7 -> C_empty* = 0 -> (1 + 2) * 2^0 = 3
		expect(calculateSupermoveCapacity(board, 7)).toBe(3);
	});

	it('respects 2-free-cell expert capacity', () => {
		const board = makeBoard({
			cascades: [
				[makeCard('spades', 10)],
				[makeCard('hearts', 9)],
				[makeCard('clubs', 8)],
				[makeCard('diamonds', 7)],
				[makeCard('spades', 6)],
				[makeCard('hearts', 5)],
				[makeCard('clubs', 4)],
				[], // 1 empty cascade
			],
			freeCells: [null, null], // 2 active free cells, both empty
		});

		// Non-empty target: (1 + 2) * 2^1 = 6
		expect(calculateSupermoveCapacity(board, 0)).toBe(6);
		// Empty target: (1 + 2) * 2^0 = 3
		expect(calculateSupermoveCapacity(board, 7)).toBe(3);
		// With both expert free cells occupied: (1 + 0) * 2^0 = 1 into empty cascade
		const fullExpert = { ...board, freeCells: [makeCard('spades', 13), makeCard('hearts', 13)] };
		expect(calculateSupermoveCapacity(fullExpert, 7)).toBe(1);
		expect(calculateSupermoveCapacity(fullExpert, 0)).toBe(2);
	});

	it('rejects supermoves that exceed capacity into an empty cascade', () => {
		// 1 empty free cell, 1 empty cascade (index 7) -> capacity into col 7 is (1 + 1) * 2^0 = 2
		const board = makeBoard({
			cascades: [
				[makeCard('spades', 10), makeCard('hearts', 9), makeCard('clubs', 8)],
				[makeCard('diamonds', 11)],
				[makeCard('spades', 12)],
				[makeCard('hearts', 12)],
				[makeCard('clubs', 12)],
				[makeCard('diamonds', 12)],
				[makeCard('spades', 11)],
				[],
			],
			freeCells: [makeCard('clubs', 2), makeCard('hearts', 2), makeCard('diamonds', 2), null],
		});

		// Moving 3 cards into empty col 7 fails (required 3, available 2)
		const tooLarge = validateMove(board, {
			from: { zone: 'cascade', index: 0, cardIndex: 0 },
			to: { zone: 'cascade', index: 7 },
			cardCount: 3,
		});
		expect(tooLarge).toEqual({
			valid: false,
			reason: 'exceeds-supermove-capacity',
			requiredCapacity: 3,
			availableCapacity: 2,
		});

		// Moving 3 cards onto non-empty col 1 (J♦) succeeds: (1 + 1) * 2^1 = 4 >= 3
		const validToNonEmpty = validateMove(board, {
			from: { zone: 'cascade', index: 0, cardIndex: 0 },
			to: { zone: 'cascade', index: 1 },
			cardCount: 3,
		});
		expect(validToNonEmpty).toEqual({ valid: true });
	});
});

describe('Horne safe auto-foundation rule', () => {
	it('always considers Aces and Twos safe when placeable on foundation', () => {
		const emptyFoundations = makeFoundations();
		expect(isSafeAutoFoundationCard(makeCard('spades', 1), emptyFoundations)).toBe(true);
		expect(isSafeAutoFoundationCard(makeCard('hearts', 1), emptyFoundations)).toBe(true);

		const withAces = makeFoundations({ spades: 1 });
		// 2♠ is safe even when both red foundations are at 0
		expect(isSafeAutoFoundationCard(makeCard('spades', 2), withAces)).toBe(true);
		// 2♥ cannot be placed yet because A♥ is not on foundation
		expect(isSafeAutoFoundationCard(makeCard('hearts', 2), withAces)).toBe(false);
	});

	it('requires both opposite-color foundations >= rank - 1 for ranks >= 3', () => {
		// 3♥ requires spades >= 2 AND clubs >= 2
		const onlySpadesReady = makeFoundations({ hearts: 2, spades: 2, clubs: 1 });
		expect(isSafeAutoFoundationCard(makeCard('hearts', 3), onlySpadesReady)).toBe(false);

		const bothBlackReady = makeFoundations({ hearts: 2, spades: 2, clubs: 2 });
		expect(isSafeAutoFoundationCard(makeCard('hearts', 3), bothBlackReady)).toBe(true);

		// 5♣ requires hearts >= 4 AND diamonds >= 4
		const redPartial = makeFoundations({ clubs: 4, hearts: 4, diamonds: 3 });
		expect(isSafeAutoFoundationCard(makeCard('clubs', 5), redPartial)).toBe(false);

		const bothRedReady = makeFoundations({ clubs: 4, hearts: 5, diamonds: 4 });
		expect(isSafeAutoFoundationCard(makeCard('clubs', 5), bothRedReady)).toBe(true);
	});

	it('chains multiple safe promotions during applySafeAutoFoundationSweep', () => {
		const board = makeBoard({
			cascades: [
				[makeCard('hearts', 3), makeCard('hearts', 2), makeCard('hearts', 1)],
				[makeCard('spades', 2), makeCard('spades', 1)],
				[makeCard('clubs', 2), makeCard('clubs', 1)],
				[makeCard('diamonds', 1)],
				[],
				[],
				[],
				[],
			],
		});

		const { board: swept, moves } = applySafeAutoFoundationSweep(board);
		// A♥, 2♥, A♠, 2♠, A♣, 2♣, A♦ all promote -> then 3♥ becomes safe because 2♠ & 2♣ are up!
		expect(moves.length).toBe(8);
		expect(swept.foundations.hearts.length).toBe(3);
		expect(swept.foundations.spades.length).toBe(2);
		expect(swept.foundations.clubs.length).toBe(2);
		expect(swept.foundations.diamonds.length).toBe(1);
	});
});

describe('isAutoCompleteReady', () => {
	it('returns true when every cascade is strictly non-increasing top-to-bottom', () => {
		const board = makeBoard({
			cascades: [
				[makeCard('spades', 13), makeCard('hearts', 12), makeCard('clubs', 12), makeCard('diamonds', 10)],
				[makeCard('hearts', 9), makeCard('spades', 5)],
				[],
				[],
				[],
				[],
				[],
				[],
			],
			freeCells: [makeCard('clubs', 4), null, null, null],
		});
		expect(isAutoCompleteReady(board)).toBe(true);
	});

	it('returns false when any lower-ranked card sits above a higher-ranked card', () => {
		const board = makeBoard({
			cascades: [[makeCard('spades', 4), makeCard('hearts', 9)], [], [], [], [], [], [], []],
		});
		expect(isAutoCompleteReady(board)).toBe(false);
	});

	it('returns false when the board is already won', () => {
		const wonBoard = makeBoard({
			foundations: makeFoundations({ spades: 13, hearts: 13, diamonds: 13, clubs: 13 }),
		});
		expect(isWon(wonBoard)).toBe(true);
		expect(isAutoCompleteReady(wonBoard)).toBe(false);
	});
});

describe('hasAnyLegalMove (deadlock detection)', () => {
	it('returns false when all free cells and cascades are blocked with zero legal moves', () => {
		// All exposed cards are high same-color/non-adjacent ranks, foundations empty, free cells full.
		const deadlocked = makeBoard({
			cascades: [
				[makeCard('spades', 13)],
				[makeCard('clubs', 13)],
				[makeCard('spades', 11)],
				[makeCard('clubs', 11)],
				[makeCard('spades', 9)],
				[makeCard('clubs', 9)],
				[makeCard('spades', 7)],
				[makeCard('clubs', 7)],
			],
			freeCells: [makeCard('spades', 5), makeCard('clubs', 5), makeCard('spades', 3), makeCard('clubs', 3)],
		});

		expect(hasAnyLegalMove(deadlocked)).toBe(false);
	});

	it('returns true as soon as one legal cascade or foundation move exists', () => {
		const withOneMove = makeBoard({
			cascades: [
				[makeCard('spades', 13)],
				[makeCard('clubs', 13)],
				[makeCard('spades', 11)],
				[makeCard('clubs', 11)],
				[makeCard('spades', 9)],
				[makeCard('clubs', 9)],
				[makeCard('spades', 7)],
				[makeCard('hearts', 12)], // Can move onto K♠ or K♣!
			],
			freeCells: [makeCard('spades', 5), makeCard('clubs', 5)], // 2-cell expert mode
		});

		expect(hasAnyLegalMove(withOneMove)).toBe(true);
	});

	it('applies valid moves immutably without mutating the input board', () => {
		const board = makeBoard({
			cascades: [[makeCard('spades', 10)], [makeCard('hearts', 9)], [], [], [], [], [], []],
		});

		const next = applyMove(board, {
			from: { zone: 'cascade', index: 1, cardIndex: 0 },
			to: { zone: 'cascade', index: 0 },
			cardCount: 1,
		});

		expect(board.cascades[0]?.length).toBe(1);
		expect(board.cascades[1]?.length).toBe(1);
		expect(next.cascades[0]?.length).toBe(2);
		expect(next.cascades[1]?.length).toBe(0);
	});
});
