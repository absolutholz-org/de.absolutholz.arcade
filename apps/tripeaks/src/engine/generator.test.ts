import { describe, expect, it } from 'vitest';
import { dealFromSeed, generateDeal, solveTriPeaks } from './generator';
import { INITIAL_STOCK_CARDS, INITIAL_WASTE_CARDS, TABLEAU_SLOT_COUNT, TOTAL_CARDS, TRIPEAKS_LAYOUT } from './types';

describe('TriPeaks generator & pyramid layout', () => {
	it('deals a valid 28/1/23 layout with 52 unique cards and proper initial face-up states', () => {
		const board = dealFromSeed(424242, 'medium');

		expect(board.tableau).toHaveLength(TABLEAU_SLOT_COUNT);
		expect(board.waste).toHaveLength(INITIAL_WASTE_CARDS);
		expect(board.stock).toHaveLength(INITIAL_STOCK_CARDS);
		expect(board.streak).toBe(0);
		expect(board.maxStreak).toBe(0);
		expect(board.peaksCleared).toBe(0);
		expect(board.allowWrap).toBe(true);

		const allIds = new Set<string>();
		for (const slot of board.tableau) {
			expect(slot.card).not.toBeNull();
			if (slot.card) {
				allIds.add(slot.card.id);
				// Rows 0..2 are face-down; row 3 (10 base cards) are face-up
				expect(slot.card.faceUp).toBe(slot.row === 3);
			}
		}

		for (const card of board.waste) {
			expect(card.faceUp).toBe(true);
			allIds.add(card.id);
		}

		for (const card of board.stock) {
			expect(card.faceUp).toBe(false);
			allIds.add(card.id);
		}

		expect(allIds.size).toBe(TOTAL_CARDS);
	});

	it('encodes the exact 3-peak overlapping pyramid coveredBy dependency graph', () => {
		expect(TRIPEAKS_LAYOUT).toHaveLength(28);

		const rowCounts = [0, 0, 0, 0];
		for (let i = 0; i < TRIPEAKS_LAYOUT.length; i += 1) {
			const slot = TRIPEAKS_LAYOUT[i];
			expect(slot?.index).toBe(i);
			if (slot) {
				rowCounts[slot.row] = (rowCounts[slot.row] ?? 0) + 1;
				if (slot.row < 3) {
					expect(slot.coveredBy).toHaveLength(2);
					const [leftIdx, rightIdx] = slot.coveredBy as [number, number];
					const leftChild = TRIPEAKS_LAYOUT[leftIdx];
					const rightChild = TRIPEAKS_LAYOUT[rightIdx];
					expect(leftChild?.row).toBe(slot.row + 1);
					expect(rightChild?.row).toBe(slot.row + 1);
					// Parent sits centered between its two children
					expect(slot.col).toBe(((leftChild?.col ?? 0) + (rightChild?.col ?? 0)) / 2);
				} else {
					expect(slot.coveredBy).toHaveLength(0);
				}
			}
		}

		expect(rowCounts).toEqual([3, 6, 9, 10]);

		// Verify overlapping shared base cards (indices 21 and 24 each cover two row-2 cards across adjacent peaks)
		const parentsOf21 = TRIPEAKS_LAYOUT.filter((s) => s.coveredBy.includes(21)).map((s) => s.index);
		const parentsOf24 = TRIPEAKS_LAYOUT.filter((s) => s.coveredBy.includes(24)).map((s) => s.index);
		expect(parentsOf21).toEqual([11, 12]);
		expect(parentsOf24).toEqual([14, 15]);
	});

	it('sets allowWrap according to difficulty tier and is deterministic for a given seed', () => {
		const easyA = dealFromSeed(1001, 'easy');
		const easyB = dealFromSeed(1001, 'easy');
		const medium = dealFromSeed(1001, 'medium');
		const hard = dealFromSeed(1001, 'hard');
		const expert = dealFromSeed(1001, 'expert');

		expect(easyA).toEqual(easyB);
		expect(easyA.allowWrap).toBe(true);
		expect(medium.allowWrap).toBe(true);
		expect(hard.allowWrap).toBe(false);
		expect(expert.allowWrap).toBe(false);
	});

	it('generates solver-verified winnable deals for easy (Open Peaks) and expert (Razor Margin)', () => {
		const easyDeal = generateDeal('easy', { seed: 7001 });
		expect(easyDeal.difficulty).toBe('easy');
		expect(easyDeal.board.allowWrap).toBe(true);
		expect(easyDeal.verifiedSolvable).toBe(true);
		expect(easyDeal.stockMargin).toBeGreaterThanOrEqual(0);
		expect(solveTriPeaks(easyDeal.board).solvable).toBe(true);

		// Deterministic when same seed is supplied
		const easyRepeat = generateDeal('easy', { seed: 7001 });
		expect(easyRepeat.seed).toBe(easyDeal.seed);
		expect(easyRepeat.board).toEqual(easyDeal.board);

		const expertDeal = generateDeal('expert', { seed: 7001 });
		expect(expertDeal.difficulty).toBe('expert');
		expect(expertDeal.board.allowWrap).toBe(false);
		expect(expertDeal.verifiedSolvable).toBe(true);
		expect(expertDeal.stockMargin).toBeGreaterThanOrEqual(0);
		expect(solveTriPeaks(expertDeal.board).solvable).toBe(true);
	});

	it('respects exactSeed option without probing subsequent seeds', () => {
		const deal = generateDeal('expert', { seed: 12345, exactSeed: true });
		expect(deal.seed).toBe(12345);
		expect(deal.attempts).toBe(1);
		expect(deal.board).toEqual(dealFromSeed(12345, 'expert'));
	});
});
