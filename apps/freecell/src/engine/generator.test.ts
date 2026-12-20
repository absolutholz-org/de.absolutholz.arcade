import { describe, expect, it } from 'vitest';
import { dealFromSeed, generateDeal } from './generator';
import { solveFreeCell } from './solver';
import { FREECELL_DIFFICULTIES, getFreeCellCount } from './types';
import { applyMove, isWon, validateMove } from './validator';

describe('dealFromSeed', () => {
	it('deals 52 unique face-up cards in the 4x7 + 4x6 FreeCell layout deterministically', () => {
		const boardA = dealFromSeed(12345, 'medium');
		const boardB = dealFromSeed(12345, 'medium');

		expect(boardA).toEqual(boardB);
		expect(boardA.cascades.map((c) => c.length)).toEqual([7, 7, 7, 7, 6, 6, 6, 6]);
		expect(boardA.freeCells.length).toBe(4);
		expect(boardA.freeCells.every((c) => c === null)).toBe(true);

		const allCards = boardA.cascades.flat();
		expect(allCards.length).toBe(52);
		expect(new Set(allCards.map((c) => c.id)).size).toBe(52);
		expect(allCards.every((c) => c.faceUp)).toBe(true);
	});

	it('allocates 2 free cells for expert and 4 for easy/medium/hard', () => {
		for (const difficulty of FREECELL_DIFFICULTIES) {
			const board = dealFromSeed(77, difficulty);
			expect(board.freeCells.length).toBe(getFreeCellCount(difficulty));
		}
	});
});

describe('generateDeal across all 4 difficulty tiers', () => {
	for (const difficulty of FREECELL_DIFFICULTIES) {
		it(`generates a solver-verified solvable ${difficulty} deal`, () => {
			const start = performance.now();
			const deal = generateDeal(difficulty, { seed: 2026 });
			const durationMs = performance.now() - start;

			expect(deal.difficulty).toBe(difficulty);
			expect(deal.board.freeCells.length).toBe(getFreeCellCount(difficulty));
			expect(deal.solutionLength).toBeGreaterThan(0);

			// Re-verify solvability and replay the full solution
			const verified = solveFreeCell(deal.board, { maxStates: 15_000 });
			expect(verified.solvable).toBe(true);

			let current = deal.board;
			for (const move of verified.solution) {
				expect(validateMove(current, move)).toEqual({ valid: true });
				current = applyMove(current, move);
			}
			expect(isWon(current)).toBe(true);

			// Guard against runaway generation latency
			expect(durationMs).toBeLessThan(10_000);
		});
	}
});
