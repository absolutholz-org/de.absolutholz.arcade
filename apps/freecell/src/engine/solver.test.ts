import type { FrenchCard, FrenchRank, FrenchSuit } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import { dealFromSeed } from './generator';
import { findHintMove, solveFreeCell } from './solver';
import type { Foundations, FreeCellBoardState } from './types';
import { applyMove, isWon, validateMove } from './validator';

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

function replaySolution(
	initialBoard: FreeCellBoardState,
	moves: ReturnType<typeof solveFreeCell>['solution'],
): boolean {
	let current = initialBoard;
	for (const move of moves) {
		const check = validateMove(current, move);
		if (!check.valid) {
			throw new Error(`Solver emitted illegal move: ${check.reason}`);
		}
		current = applyMove(current, move);
	}
	return isWon(current);
}

describe('solveFreeCell', () => {
	it('solves a near-endgame board and emits a 100% replayable winning move sequence', () => {
		const board: FreeCellBoardState = {
			cascades: [
				[makeCard('spades', 13), makeCard('hearts', 12)],
				[makeCard('hearts', 13), makeCard('spades', 12)],
				[makeCard('diamonds', 13), makeCard('clubs', 12)],
				[makeCard('clubs', 13), makeCard('diamonds', 12)],
				[],
				[],
				[],
				[],
			],
			freeCells: [null, null, null, null],
			foundations: makeFoundations({ spades: 11, hearts: 11, diamonds: 11, clubs: 11 }),
		};

		const result = solveFreeCell(board);
		expect(result.solvable).toBe(true);
		expect(result.solution.length).toBeGreaterThan(0);
		expect(replaySolution(board, result.solution)).toBe(true);
	});

	it('solves full 52-card classic (4-cell) deals and replays to victory', () => {
		const board = dealFromSeed(42, 'medium');
		const result = solveFreeCell(board, { maxStates: 15_000 });

		expect(result.solvable).toBe(true);
		expect(result.statesExplored).toBeGreaterThan(0);
		expect(replaySolution(board, result.solution)).toBe(true);
	});

	it('detects deadlocked unsolvable boards cleanly without timing out', () => {
		const deadlocked: FreeCellBoardState = {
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
			freeCells: [makeCard('spades', 5), makeCard('clubs', 5)],
			foundations: makeFoundations(),
		};

		const result = solveFreeCell(deadlocked);
		expect(result.solvable).toBe(false);
		expect(result.timedOut).toBe(false);
		expect(result.solution).toEqual([]);
	});

	it('findHintMove returns a legal move for an active board and null for a won board', () => {
		const activeBoard = dealFromSeed(101, 'easy');
		const hint = findHintMove(activeBoard);
		expect(hint).not.toBeNull();
		if (hint) {
			expect(validateMove(activeBoard, hint)).toEqual({ valid: true });
		}

		const wonBoard: FreeCellBoardState = {
			cascades: [[], [], [], [], [], [], [], []],
			freeCells: [null, null, null, null],
			foundations: makeFoundations({ spades: 13, hearts: 13, diamonds: 13, clubs: 13 }),
		};
		expect(findHintMove(wonBoard)).toBeNull();
	});
});
