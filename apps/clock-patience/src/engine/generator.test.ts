import { describe, expect, it } from 'vitest';
import { dealFromSeed, generateDeal } from './generator';
import { CARDS_PER_PILE, CLOCK_PILE_COUNT, TOTAL_CARDS } from './types';

describe('Clock Patience generator', () => {
	it('deals 52 unique face-down cards with 4 cards per pile across all 13 piles', () => {
		const board = dealFromSeed(42_001, 'medium');

		expect(board.piles).toHaveLength(CLOCK_PILE_COUNT);
		expect(board.inHand).toBeNull();
		expect(board.revealedKings).toBe(0);
		expect(board.totalFaceDown).toBe(TOTAL_CARDS);
		expect(board.rescueUsed).toBe(false);
		expect(board.moveCount).toBe(0);
		expect(board.mistakes).toBe(0);
		expect(board.phase).toBe('idle');
		expect(board.seed).toBe(42_001);
		expect(board.difficulty).toBe('medium');

		const seenIds = new Set<string>();
		for (let index = 0; index < CLOCK_PILE_COUNT; index += 1) {
			const pile = board.piles[index];
			expect(pile.index).toBe(index);
			expect(pile.faceDown).toHaveLength(CARDS_PER_PILE);
			expect(pile.faceUp).toHaveLength(0);

			for (const card of pile.faceDown) {
				expect(card.faceUp).toBe(false);
				seenIds.add(card.id);
			}
		}

		expect(seenIds.size).toBe(TOTAL_CARDS);
	});

	it('produces deterministic identical deals for the same seed and distinct deals for different seeds', () => {
		const first = dealFromSeed(123_456, 'hard');
		const second = dealFromSeed(123_456, 'hard');
		const other = dealFromSeed(654_321, 'hard');

		expect(first).toEqual(second);

		const firstOrder = first.piles.flatMap((pile) => pile.faceDown.map((card) => card.id));
		const otherOrder = other.piles.flatMap((pile) => pile.faceDown.map((card) => card.id));
		expect(firstOrder).not.toEqual(otherOrder);
	});

	it('generateDeal respects an explicit seed and generates a valid positive seed when omitted', () => {
		const seeded = generateDeal('easy', { seed: 777 });
		expect(seeded.seed).toBe(777);
		expect(seeded.difficulty).toBe('easy');
		expect(seeded.board).toEqual(dealFromSeed(777, 'easy'));

		const randomDeal = generateDeal('expert');
		expect(Number.isInteger(randomDeal.seed)).toBe(true);
		expect(randomDeal.seed).toBeGreaterThan(0);
		expect(randomDeal.board.totalFaceDown).toBe(TOTAL_CARDS);
	});
});
