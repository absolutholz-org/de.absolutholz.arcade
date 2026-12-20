import { describe, expect, it } from 'vitest';
import { generateDeal } from './generator';
import { findHintMove, solveKlondike } from './solver';
import { applyMove, isLegalMove, isWon } from './validator';

describe('Klondike bounded solver', () => {
	it('produces a legal, replayable winning move sequence for Draw 1 (easy)', () => {
		const deal = generateDeal('easy', { seed: 2025 });
		const result = solveKlondike(deal.board, { maxStates: 3_000 });

		expect(result.solvable).toBe(true);
		expect(result.solution.length).toBeGreaterThan(0);

		let current = deal.board;
		for (const move of result.solution) {
			expect(isLegalMove(current, move)).toBe(true);
			current = applyMove(current, move);
		}
		expect(isWon(current)).toBe(true);
	});

	it('produces a legal, replayable winning move sequence for Draw 3 (hard)', () => {
		const deal = generateDeal('hard', { seed: 2025 });
		const result = solveKlondike(deal.board, { maxStates: 5_000 });

		expect(result.solvable).toBe(true);
		expect(result.solution.length).toBeGreaterThan(0);

		let current = deal.board;
		for (const move of result.solution) {
			expect(isLegalMove(current, move)).toBe(true);
			current = applyMove(current, move);
		}
		expect(isWon(current)).toBe(true);
	});

	it('returns a legal hint move on an active deal', () => {
		const deal = generateDeal('easy', { seed: 777 });
		const hint = findHintMove(deal.board);

		expect(hint).not.toBeNull();
		if (hint) {
			expect(isLegalMove(deal.board, hint)).toBe(true);
		}
	});
});
