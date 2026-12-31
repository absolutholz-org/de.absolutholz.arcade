import { describe, expect, it } from 'vitest';
import { dealFromSeed, generateDeal } from './generator';
import { INITIAL_STOCK_CARDS, PYRAMID_CARD_COUNT, PYRAMID_DIFFICULTIES, PYRAMID_ROWS, TOTAL_CARDS } from './types';

describe('Pyramid generator', () => {
	it('deals 28 face-up pyramid cards across 7 rows and 24 face-down stock cards with 52 unique cards', () => {
		const board = dealFromSeed(12345, 'medium');

		expect(board.pyramid).toHaveLength(PYRAMID_CARD_COUNT);
		expect(board.stock).toHaveLength(INITIAL_STOCK_CARDS);
		expect(board.waste).toHaveLength(0);
		expect(board.removedCount).toBe(0);
		expect(board.moveCount).toBe(0);
		expect(board.score).toBe(0);
		expect(board.status).toBe('playing');

		// Verify all pyramid cards are face-up, unremoved, and have valid coordinates/coveredBy links
		const rowCounts = Array.from({ length: PYRAMID_ROWS }, () => 0);
		for (let index = 0; index < board.pyramid.length; index += 1) {
			const card = board.pyramid[index];
			expect(card).toBeDefined();
			if (!card) continue;
			expect(card.index).toBe(index);
			expect(card.faceUp).toBe(true);
			expect(card.removed).toBe(false);
			rowCounts[card.row] = (rowCounts[card.row] ?? 0) + 1;

			if (card.row === PYRAMID_ROWS - 1) {
				expect(card.coveredBy).toBeNull();
			} else {
				expect(card.coveredBy).not.toBeNull();
				const [leftIdx, rightIdx] = card.coveredBy as readonly [number, number];
				expect(board.pyramid[leftIdx]?.row).toBe(card.row + 1);
				expect(board.pyramid[leftIdx]?.col).toBe(card.col);
				expect(board.pyramid[rightIdx]?.row).toBe(card.row + 1);
				expect(board.pyramid[rightIdx]?.col).toBe(card.col + 1);
			}
		}
		expect(rowCounts).toEqual([1, 2, 3, 4, 5, 6, 7]);

		// Verify all stock cards are face-down
		expect(board.stock.every((card) => !card.faceUp)).toBe(true);

		// Verify 52 unique card IDs
		const allIds = new Set([...board.pyramid.map((c) => c.id), ...board.stock.map((c) => c.id)]);
		expect(allIds.size).toBe(TOTAL_CARDS);
	});

	it('produces identical deals for the same seed and different deals for different seeds', () => {
		const dealA = generateDeal('hard', { seed: 77777 });
		const dealB = generateDeal('hard', { seed: 77777 });
		const dealC = generateDeal('hard', { seed: 77778 });

		expect(dealA).toEqual(dealB);
		expect(dealA.board.pyramid.map((c) => c.id)).not.toEqual(dealC.board.pyramid.map((c) => c.id));
	});

	it('assigns the correct initial passesRemaining for each difficulty tier', () => {
		const expectedPasses = {
			easy: null,
			medium: 2,
			hard: 1,
			expert: 0,
		} as const;

		for (const difficulty of PYRAMID_DIFFICULTIES) {
			const { board } = generateDeal(difficulty, { seed: 101 });
			expect(board.passesRemaining).toBe(expectedPasses[difficulty]);
		}
	});

	it('applies optional settings overrides to the dealt board', () => {
		const { board } = generateDeal('easy', {
			seed: 202,
			settings: { allowStockPairing: true, highlightPairableCards: false },
		});

		expect(board.settings.allowStockPairing).toBe(true);
		expect(board.settings.highlightPairableCards).toBe(false);
		expect(board.settings.confirmDealAbandon).toBe(true);
	});
});
