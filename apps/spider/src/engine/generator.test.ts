import { FRENCH_RANKS, type FrenchCard } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import { dealFromSeed, generateDeal } from './generator';
import { INITIAL_STOCK_CARDS, INITIAL_TABLEAU_CARDS, SPIDER_DIFFICULTIES, TABLEAU_COUNT, TOTAL_CARDS } from './types';

function collectAllCards(board: ReturnType<typeof dealFromSeed>): FrenchCard[] {
	return [...board.stock, ...board.tableau.flat()];
}

describe('Spider deal generator', () => {
	it('deals 104 unique cards with exact 54/50 layout across all 4 difficulty tiers', () => {
		for (const difficulty of SPIDER_DIFFICULTIES) {
			const board = dealFromSeed(42_001, difficulty);
			const allCards = collectAllCards(board);

			expect(allCards).toHaveLength(TOTAL_CARDS);
			expect(new Set(allCards.map((c) => c.id)).size).toBe(TOTAL_CARDS);
			expect(board.tableau).toHaveLength(TABLEAU_COUNT);
			expect(board.tableau.flat()).toHaveLength(INITIAL_TABLEAU_CARDS);
			expect(board.stock).toHaveLength(INITIAL_STOCK_CARDS);
			expect(board.completedSets).toBe(0);
			expect(board.completedSuits).toEqual([]);

			// All stock cards start face-down
			expect(board.stock.every((card) => !card.faceUp)).toBe(true);

			// Columns 0..3: 6 cards (5 face-down, 1 face-up)
			// Columns 4..9: 5 cards (4 face-down, 1 face-up)
			for (let col = 0; col < TABLEAU_COUNT; col += 1) {
				const column = board.tableau[col] as readonly FrenchCard[];
				const expectedLength = col < 4 ? 6 : 5;
				expect(column).toHaveLength(expectedLength);

				for (let row = 0; row < expectedLength; row += 1) {
					expect(column[row]?.faceUp).toBe(row === expectedLength - 1);
				}
			}
		}
	});

	it('composes exact suit distributions for 1-suit (easy), 2-suit (medium), and 4-suit (hard/expert)', () => {
		// Easy: 104 Spades (8 copies of each rank)
		const easyBoard = dealFromSeed(101, 'easy');
		const easyCards = collectAllCards(easyBoard);
		expect(easyBoard.suitCount).toBe(1);
		expect(easyCards.every((c) => c.suit === 'spades')).toBe(true);
		for (const rank of FRENCH_RANKS) {
			expect(easyCards.filter((c) => c.rank === rank)).toHaveLength(8);
		}

		// Medium: 52 Spades + 52 Hearts (4 copies of each rank per suit)
		const mediumBoard = dealFromSeed(101, 'medium');
		const mediumCards = collectAllCards(mediumBoard);
		expect(mediumBoard.suitCount).toBe(2);
		expect(mediumCards.filter((c) => c.suit === 'spades')).toHaveLength(52);
		expect(mediumCards.filter((c) => c.suit === 'hearts')).toHaveLength(52);
		expect(mediumCards.filter((c) => c.suit === 'diamonds')).toHaveLength(0);
		expect(mediumCards.filter((c) => c.suit === 'clubs')).toHaveLength(0);

		// Hard & Expert: 26 of each of the 4 suits (2 copies of each rank per suit)
		for (const tier of ['hard', 'expert'] as const) {
			const board = dealFromSeed(101, tier);
			const cards = collectAllCards(board);
			expect(board.suitCount).toBe(4);
			expect(cards.filter((c) => c.suit === 'spades')).toHaveLength(26);
			expect(cards.filter((c) => c.suit === 'hearts')).toHaveLength(26);
			expect(cards.filter((c) => c.suit === 'diamonds')).toHaveLength(26);
			expect(cards.filter((c) => c.suit === 'clubs')).toHaveLength(26);
		}
	});

	it('is deterministic for the same seed and difficulty', () => {
		const first = dealFromSeed(987_654, 'medium');
		const second = dealFromSeed(987_654, 'medium');
		expect(first).toEqual(second);

		const different = dealFromSeed(987_655, 'medium');
		expect(different).not.toEqual(first);
	});

	it('generates deterministic graded deals for hard (4 Suits Winnable) and direct deals for other tiers', () => {
		const easyDeal = generateDeal('easy', { seed: 777 });
		expect(easyDeal.seed).toBe(777);
		expect(easyDeal.attempts).toBe(1);
		expect(easyDeal.board).toEqual(dealFromSeed(777, 'easy'));

		const expertDeal = generateDeal('expert', { seed: 777 });
		expect(expertDeal.seed).toBe(777);
		expect(expertDeal.attempts).toBe(1);
		expect(expertDeal.board).toEqual(dealFromSeed(777, 'expert'));

		const hardFirst = generateDeal('hard', { seed: 777, maxAttempts: 8, maxRolloutSteps: 60 });
		const hardSecond = generateDeal('hard', { seed: 777, maxAttempts: 8, maxRolloutSteps: 60 });
		expect(hardFirst).toEqual(hardSecond);
		expect(hardFirst.board).toEqual(dealFromSeed(hardFirst.seed, 'hard'));
		expect(hardFirst.qualityScore).toBeGreaterThan(0);

		// exactSeed bypasses grading even on hard
		const hardExact = generateDeal('hard', { seed: 777, exactSeed: true });
		expect(hardExact.seed).toBe(777);
		expect(hardExact.attempts).toBe(1);
	});
});
