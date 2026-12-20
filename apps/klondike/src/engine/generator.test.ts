import { describe, expect, it } from 'vitest';
import { dealFromSeed, generateDeal } from './generator';
import {
	EXPERT_MAX_STOCK_PASSES,
	INITIAL_STOCK_CARDS,
	INITIAL_TABLEAU_CARDS,
	TABLEAU_COUNT,
	TOTAL_CARDS,
} from './types';

describe('Klondike generator & initial 28/24 deal invariants', () => {
	it('deals 28 tableau cards (1..7 per column, bottom face-up) and 24 face-down stock cards deterministically', () => {
		const boardA = dealFromSeed(12345, 'medium');
		const boardB = dealFromSeed(12345, 'medium');

		expect(boardA).toEqual(boardB);
		expect(boardA.tableau).toHaveLength(TABLEAU_COUNT);
		expect(boardA.stock).toHaveLength(INITIAL_STOCK_CARDS);
		expect(boardA.waste).toHaveLength(0);
		expect(boardA.stockPasses).toBe(1);

		const seenIds = new Set<string>();
		let tableauCount = 0;

		for (let col = 0; col < TABLEAU_COUNT; col += 1) {
			const column = boardA.tableau[col];
			expect(column).toHaveLength(col + 1);
			tableauCount += column?.length ?? 0;

			column?.forEach((card, row) => {
				seenIds.add(card.id);
				const isBottom = row === col;
				expect(card.faceUp).toBe(isBottom);
			});
		}

		expect(tableauCount).toBe(INITIAL_TABLEAU_CARDS);

		for (const stockCard of boardA.stock) {
			seenIds.add(stockCard.id);
			expect(stockCard.faceUp).toBe(false);
		}

		expect(seenIds.size).toBe(TOTAL_CARDS);
	});

	it('applies exact drawCount and maxStockPasses rules per difficulty tier', () => {
		const easyBoard = dealFromSeed(101, 'easy');
		expect(easyBoard.drawCount).toBe(1);
		expect(easyBoard.maxStockPasses).toBeNull();

		const mediumBoard = dealFromSeed(101, 'medium');
		expect(mediumBoard.drawCount).toBe(1);
		expect(mediumBoard.maxStockPasses).toBeNull();

		const hardBoard = dealFromSeed(101, 'hard');
		expect(hardBoard.drawCount).toBe(3);
		expect(hardBoard.maxStockPasses).toBeNull();

		const expertBoard = dealFromSeed(101, 'expert');
		expect(expertBoard.drawCount).toBe(3);
		expect(expertBoard.maxStockPasses).toBe(EXPERT_MAX_STOCK_PASSES);
	});

	it('generates solver-verified winnable deals for easy and hard, and direct seeded deals for medium and expert', () => {
		const easyDeal = generateDeal('easy', { seed: 42 });
		expect(easyDeal.difficulty).toBe('easy');
		expect(easyDeal.verifiedSolvable).toBe(true);
		expect(easyDeal.solutionLength).toBeGreaterThan(0);
		expect(easyDeal.board.drawCount).toBe(1);
		expect(easyDeal.board.maxStockPasses).toBeNull();

		const mediumDeal = generateDeal('medium', { seed: 42 });
		expect(mediumDeal.difficulty).toBe('medium');
		expect(mediumDeal.seed).toBe(42);
		expect(mediumDeal.verifiedSolvable).toBe(false);
		expect(mediumDeal.board.drawCount).toBe(1);
		expect(mediumDeal.board.maxStockPasses).toBeNull();

		const hardDeal = generateDeal('hard', { seed: 42 });
		expect(hardDeal.difficulty).toBe('hard');
		expect(hardDeal.verifiedSolvable).toBe(true);
		expect(hardDeal.solutionLength).toBeGreaterThan(0);
		expect(hardDeal.board.drawCount).toBe(3);
		expect(hardDeal.board.maxStockPasses).toBeNull();

		const expertDeal = generateDeal('expert', { seed: 42 });
		expect(expertDeal.difficulty).toBe('expert');
		expect(expertDeal.seed).toBe(42);
		expect(expertDeal.verifiedSolvable).toBe(false);
		expect(expertDeal.board.drawCount).toBe(3);
		expect(expertDeal.board.maxStockPasses).toBe(EXPERT_MAX_STOCK_PASSES);
	});
});
