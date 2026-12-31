import type { FrenchCard, FrenchRank, FrenchSuit } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import { dealFromSeed } from './generator';
import {
	DEFAULT_PYRAMID_SETTINGS,
	getCoveringIndices,
	getInitialPassesRemaining,
	getPyramidIndex,
	PYRAMID_CARD_COUNT,
	PYRAMID_ROWS,
	type PyramidBoardState,
	type PyramidCard,
	type PyramidSettings,
} from './types';
import {
	applyMove,
	canDrawStock,
	canPairSumTo13,
	canRecycleStock,
	checkWin,
	getCardValue,
	getLegalMoves,
	hasAnyLegalMove,
	isExposed,
	isKing,
	validateMove,
} from './validator';

function makeCard(rank: FrenchRank, suit: FrenchSuit = 'spades', faceUp = true, idSuffix = ''): FrenchCard {
	return {
		id: `0-${suit}-${rank}${idSuffix}`,
		kind: 'french',
		suit,
		rank,
		faceUp,
		deckIndex: 0,
	};
}

function makeCustomBoard(options: {
	pyramidRanks?: readonly FrenchRank[];
	removedIndices?: readonly number[];
	stock?: readonly FrenchCard[];
	waste?: readonly FrenchCard[];
	passesRemaining?: number | null;
	settings?: Partial<PyramidSettings>;
}): PyramidBoardState {
	const removedSet = new Set(options.removedIndices ?? []);
	const pyramid: PyramidCard[] = [];
	let index = 0;

	for (let row = 0; row < PYRAMID_ROWS; row += 1) {
		for (let col = 0; col <= row; col += 1) {
			const rank = options.pyramidRanks?.[index] ?? (2 as FrenchRank);
			pyramid.push({
				...makeCard(rank, 'hearts', true, `-p${index}`),
				index,
				row,
				col,
				coveredBy: getCoveringIndices(row, col),
				removed: removedSet.has(index),
			});
			index += 1;
		}
	}

	return {
		pyramid,
		stock: options.stock ?? [],
		waste: options.waste ?? [],
		removedCount: removedSet.size,
		passesRemaining: options.passesRemaining === undefined ? 0 : options.passesRemaining,
		moveCount: 0,
		score: 0,
		status: 'playing',
		settings: { ...DEFAULT_PYRAMID_SETTINGS, ...options.settings },
	};
}

describe('Pyramid validator', () => {
	describe('card values and sum-to-13 pairing rules', () => {
		it('maps Ace=1, 2-10=face value, Jack=11, Queen=12, King=13', () => {
			expect(getCardValue(makeCard(1))).toBe(1);
			expect(getCardValue(makeCard(5))).toBe(5);
			expect(getCardValue(makeCard(10))).toBe(10);
			expect(getCardValue(makeCard(11))).toBe(11);
			expect(getCardValue(makeCard(12))).toBe(12);
			expect(getCardValue(makeCard(13))).toBe(13);
		});

		it('identifies Kings exclusively as rank 13', () => {
			expect(isKing(makeCard(13, 'spades'))).toBe(true);
			expect(isKing(makeCard(12, 'hearts'))).toBe(false);
			expect(isKing(makeCard(1, 'clubs'))).toBe(false);
		});

		it('accepts all valid sum-to-13 pairs (Q+A, J+2, 10+3, 9+4, 8+5, 7+6) in both orders', () => {
			const validPairs: readonly [FrenchRank, FrenchRank][] = [
				[12, 1],
				[11, 2],
				[10, 3],
				[9, 4],
				[8, 5],
				[7, 6],
			];

			for (const [rankA, rankB] of validPairs) {
				expect(canPairSumTo13(makeCard(rankA), makeCard(rankB))).toBe(true);
				expect(canPairSumTo13(makeCard(rankB), makeCard(rankA))).toBe(true);
			}
		});

		it('rejects pairs that do not sum to 13', () => {
			const invalidPairs: readonly [FrenchRank, FrenchRank][] = [
				[13, 1],
				[13, 13],
				[12, 2],
				[6, 6],
				[7, 7],
				[1, 1],
				[8, 4],
				[10, 4],
			];

			for (const [rankA, rankB] of invalidPairs) {
				expect(canPairSumTo13(makeCard(rankA), makeCard(rankB))).toBe(false);
			}
		});
	});

	describe('exposure and uncovering rules across rows 0-6', () => {
		it('exposes only row 6 (indices 21..27) on a fresh pyramid', () => {
			const board = dealFromSeed(42, 'medium');

			for (let index = 0; index < PYRAMID_CARD_COUNT; index += 1) {
				const card = board.pyramid[index];
				expect(card).toBeDefined();
				if (card && card.row === 6) {
					expect(isExposed(board, index)).toBe(true);
				} else {
					expect(isExposed(board, index)).toBe(false);
				}
			}

			expect(isExposed(board, -1)).toBe(false);
			expect(isExposed(board, 28)).toBe(false);
		});

		it('keeps a parent covered when only one child is removed, and uncovers it when both children are removed', () => {
			// Row 5, col 2 (index 17) is covered by row 6, col 2 (index 23) and row 6, col 3 (index 24)
			const parentIndex = getPyramidIndex(5, 2);
			const leftChild = getPyramidIndex(6, 2);
			const rightChild = getPyramidIndex(6, 3);

			const onlyLeftRemoved = makeCustomBoard({ removedIndices: [leftChild] });
			expect(isExposed(onlyLeftRemoved, parentIndex)).toBe(false);

			const onlyRightRemoved = makeCustomBoard({ removedIndices: [rightChild] });
			expect(isExposed(onlyRightRemoved, parentIndex)).toBe(false);

			const bothRemoved = makeCustomBoard({ removedIndices: [leftChild, rightChild] });
			expect(isExposed(bothRemoved, parentIndex)).toBe(true);
			expect(isExposed(bothRemoved, leftChild)).toBe(false);
		});

		it('uncovers the apex (row 0, col 0) only when both row 1 cards are removed', () => {
			const allExceptApexAndRow1Right = Array.from({ length: PYRAMID_CARD_COUNT }, (_, i) => i).filter(
				(i) => i !== 0 && i !== 2,
			);
			const stillCovered = makeCustomBoard({ removedIndices: allExceptApexAndRow1Right });
			expect(isExposed(stillCovered, 0)).toBe(false);
			expect(isExposed(stillCovered, 2)).toBe(true);

			const onlyApexLeft = makeCustomBoard({
				removedIndices: Array.from({ length: PYRAMID_CARD_COUNT - 1 }, (_, i) => i + 1),
			});
			expect(isExposed(onlyApexLeft, 0)).toBe(true);
		});
	});

	describe('move validation and application', () => {
		it('removes an exposed King from pyramid or waste and rejects covered or non-King cards', () => {
			const ranks: FrenchRank[] = Array(PYRAMID_CARD_COUNT).fill(2);
			ranks[0] = 13; // covered apex King
			ranks[21] = 13; // exposed bottom-row King
			const board = makeCustomBoard({
				pyramidRanks: ranks,
				waste: [makeCard(13, 'diamonds', true, '-w')],
			});

			expect(validateMove(board, { type: 'remove-king', source: { zone: 'pyramid', index: 0 } })).toEqual({
				valid: false,
				reason: 'card-covered',
			});
			expect(validateMove(board, { type: 'remove-king', source: { zone: 'pyramid', index: 22 } })).toEqual({
				valid: false,
				reason: 'not-a-king',
			});

			const afterPyramidKing = applyMove(board, { type: 'remove-king', source: { zone: 'pyramid', index: 21 } });
			expect(afterPyramidKing.pyramid[21]?.removed).toBe(true);
			expect(afterPyramidKing.removedCount).toBe(1);
			expect(afterPyramidKing.moveCount).toBe(1);
			expect(afterPyramidKing.score).toBe(10);

			const afterWasteKing = applyMove(afterPyramidKing, { type: 'remove-king', source: { zone: 'waste' } });
			expect(afterWasteKing.waste).toHaveLength(0);
			expect(afterWasteKing.removedCount).toBe(1);
			expect(afterWasteKing.moveCount).toBe(2);
			expect(afterWasteKing.score).toBe(15);
		});

		it('removes valid pyramid+pyramid and pyramid+waste pairs and rejects same-card or invalid sums', () => {
			const ranks: FrenchRank[] = Array(PYRAMID_CARD_COUNT).fill(2);
			ranks[21] = 12; // Q
			ranks[22] = 1; // A
			ranks[23] = 8; // 8
			const board = makeCustomBoard({
				pyramidRanks: ranks,
				waste: [makeCard(5, 'clubs', true, '-w')],
			});

			expect(
				validateMove(board, {
					type: 'remove-pair',
					first: { zone: 'pyramid', index: 21 },
					second: { zone: 'pyramid', index: 21 },
				}),
			).toEqual({ valid: false, reason: 'same-card' });

			expect(
				validateMove(board, {
					type: 'remove-pair',
					first: { zone: 'pyramid', index: 21 },
					second: { zone: 'pyramid', index: 23 },
				}),
			).toEqual({ valid: false, reason: 'pair-sum-not-13' });

			const afterPyramidPair = applyMove(board, {
				type: 'remove-pair',
				first: { zone: 'pyramid', index: 21 },
				second: { zone: 'pyramid', index: 22 },
			});
			expect(afterPyramidPair.pyramid[21]?.removed).toBe(true);
			expect(afterPyramidPair.pyramid[22]?.removed).toBe(true);
			expect(afterPyramidPair.removedCount).toBe(2);
			expect(isExposed(afterPyramidPair, getPyramidIndex(5, 0))).toBe(true);

			const afterWastePair = applyMove(afterPyramidPair, {
				type: 'remove-pair',
				first: { zone: 'pyramid', index: 23 },
				second: { zone: 'waste' },
			});
			expect(afterWastePair.pyramid[23]?.removed).toBe(true);
			expect(afterWastePair.waste).toHaveLength(0);
			expect(afterWastePair.removedCount).toBe(3);
		});

		it('supports optional top-stock pairing only when allowStockPairing is enabled', () => {
			const ranks: FrenchRank[] = Array(PYRAMID_CARD_COUNT).fill(2);
			ranks[21] = 9;
			const stockTop = makeCard(4, 'spades', false, '-s');
			const wasteTop = makeCard(9, 'diamonds', true, '-w');

			const disabledBoard = makeCustomBoard({
				pyramidRanks: ranks,
				stock: [stockTop],
				waste: [wasteTop],
				settings: { allowStockPairing: false },
			});
			expect(
				validateMove(disabledBoard, {
					type: 'remove-pair',
					first: { zone: 'pyramid', index: 21 },
					second: { zone: 'stock' },
				}),
			).toEqual({ valid: false, reason: 'stock-pairing-disabled' });

			const enabledBoard = makeCustomBoard({
				pyramidRanks: ranks,
				stock: [stockTop],
				waste: [wasteTop],
				settings: { allowStockPairing: true },
			});
			expect(
				validateMove(enabledBoard, {
					type: 'remove-pair',
					first: { zone: 'pyramid', index: 21 },
					second: { zone: 'stock' },
				}),
			).toEqual({ valid: true });

			expect(
				validateMove(enabledBoard, {
					type: 'remove-pair',
					first: { zone: 'waste' },
					second: { zone: 'stock' },
				}),
			).toEqual({ valid: true });

			const afterStockPair = applyMove(enabledBoard, {
				type: 'remove-pair',
				first: { zone: 'pyramid', index: 21 },
				second: { zone: 'stock' },
			});
			expect(afterStockPair.pyramid[21]?.removed).toBe(true);
			expect(afterStockPair.stock).toHaveLength(0);
		});

		it('detects win when all 28 pyramid cards are removed even if stock/waste still has cards', () => {
			const ranks: FrenchRank[] = Array(PYRAMID_CARD_COUNT).fill(2);
			ranks[0] = 13; // apex King is the final card
			const almostWon = makeCustomBoard({
				pyramidRanks: ranks,
				removedIndices: Array.from({ length: PYRAMID_CARD_COUNT - 1 }, (_, i) => i + 1),
				stock: [makeCard(5, 'clubs', false, '-s')],
			});

			expect(checkWin(almostWon)).toBe(false);
			const wonBoard = applyMove(almostWon, { type: 'remove-king', source: { zone: 'pyramid', index: 0 } });
			expect(checkWin(wonBoard)).toBe(true);
			expect(wonBoard.status).toBe('won');
			expect(wonBoard.removedCount).toBe(PYRAMID_CARD_COUNT);
			expect(getLegalMoves(wonBoard)).toEqual([]);
		});
	});

	describe('stock drawing, recycle limits per difficulty, and deadlock detection', () => {
		it('enforces recycle limits across easy, medium, hard, and expert tiers', () => {
			expect(getInitialPassesRemaining('easy')).toBeNull();
			expect(getInitialPassesRemaining('medium')).toBe(2);
			expect(getInitialPassesRemaining('hard')).toBe(1);
			expect(getInitialPassesRemaining('expert')).toBe(0);

			// Exhaust stock on expert (0 recycles allowed)
			const expertBoard = makeCustomBoard({
				stock: [makeCard(3, 'clubs', false, '-s1'), makeCard(4, 'spades', false, '-s2')],
				passesRemaining: getInitialPassesRemaining('expert'),
			});
			const draw1 = applyMove(expertBoard, { type: 'draw-stock' });
			expect(draw1.waste.map((c) => c.rank)).toEqual([4]);
			expect(draw1.waste[0]?.faceUp).toBe(true);

			const draw2 = applyMove(draw1, { type: 'draw-stock' });
			expect(draw2.stock).toHaveLength(0);
			expect(draw2.waste.map((c) => c.rank)).toEqual([4, 3]);
			expect(canRecycleStock(draw2)).toBe(false);
			expect(validateMove(draw2, { type: 'recycle-stock' })).toEqual({
				valid: false,
				reason: 'pass-limit-reached',
			});
			expect(draw2.status).toBe('deadlock');
		});

		it('preserves draw order when recycling stock and decrements passesRemaining on finite tiers', () => {
			const c1 = makeCard(3, 'clubs', false, '-c1');
			const c2 = makeCard(4, 'spades', false, '-c2');
			const hardBoard = makeCustomBoard({
				stock: [c1, c2], // c2 is top (drawn first), c1 is drawn second
				passesRemaining: getInitialPassesRemaining('hard'), // 1 recycle
			});

			let state = applyMove(hardBoard, { type: 'draw-stock' }); // draws c2
			state = applyMove(state, { type: 'draw-stock' }); // draws c1
			expect(canDrawStock(state)).toBe(false);
			expect(canRecycleStock(state)).toBe(true);

			const recycled = applyMove(state, { type: 'recycle-stock' });
			expect(recycled.passesRemaining).toBe(0);
			expect(recycled.waste).toHaveLength(0);
			expect(recycled.stock).toHaveLength(2);
			expect(recycled.stock.every((card) => !card.faceUp)).toBe(true);

			// Next draw should produce c2 again (original draw order preserved)
			const nextPassDraw1 = applyMove(recycled, { type: 'draw-stock' });
			expect(nextPassDraw1.waste[0]?.id).toBe(c2.id);

			const nextPassDraw2 = applyMove(nextPassDraw1, { type: 'draw-stock' });
			expect(nextPassDraw2.waste[1]?.id).toBe(c1.id);
			expect(canRecycleStock(nextPassDraw2)).toBe(false);
		});

		it('allows unlimited recycles on easy without decrementing passesRemaining', () => {
			const easyBoard = makeCustomBoard({
				stock: [makeCard(3, 'clubs', false, '-c1')],
				passesRemaining: getInitialPassesRemaining('easy'),
			});

			let state = easyBoard;
			for (let cycle = 0; cycle < 4; cycle += 1) {
				state = applyMove(state, { type: 'draw-stock' });
				expect(canRecycleStock(state)).toBe(true);
				state = applyMove(state, { type: 'recycle-stock' });
				expect(state.passesRemaining).toBeNull();
			}
		});

		it('reports deadlock when no pairs, kings, draws, or recycles are available', () => {
			// All pyramid cards are 2s (2+2 != 13), stock empty, waste has a 2, 0 recycles remaining
			const deadlocked = makeCustomBoard({
				stock: [],
				waste: [makeCard(2, 'clubs', true, '-w')],
				passesRemaining: 0,
			});

			expect(getLegalMoves(deadlocked)).toEqual([]);
			expect(hasAnyLegalMove(deadlocked)).toBe(false);
		});
	});
});
