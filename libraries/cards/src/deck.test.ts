import { describe, expect, it } from 'vitest';
import { type BaseCard, filterDeck, flipCard, shuffleCards } from './deck';
import { createSeededRng } from './rng';

interface TestCard extends BaseCard<'test'> {
	readonly label: string;
}

function makeTestDeck(count: number): TestCard[] {
	return Array.from({ length: count }, (_, index) => ({
		id: `test-${index}`,
		kind: 'test',
		faceUp: false,
		deckIndex: 0,
		label: `Card ${index}`,
	}));
}

describe('shuffleCards', () => {
	it('preserves all elements without mutating the input array', () => {
		const original = makeTestDeck(52);
		const snapshot = [...original];
		const shuffled = shuffleCards(original, createSeededRng(777));

		expect(original).toEqual(snapshot);
		expect(shuffled).not.toBe(original);
		expect(shuffled).toHaveLength(original.length);
		expect(new Set(shuffled.map((card) => card.id))).toEqual(new Set(original.map((card) => card.id)));
		expect(shuffled).not.toEqual(original);
	});

	it('is deterministic when given the same seeded RNG', () => {
		const deck = makeTestDeck(24);
		const first = shuffleCards(deck, createSeededRng(2026));
		const second = shuffleCards(deck, createSeededRng(2026));

		expect(first).toEqual(second);
	});

	it('handles empty and single-card arrays', () => {
		const rng = createSeededRng(1);
		expect(shuffleCards([], rng)).toEqual([]);

		const single = makeTestDeck(1);
		const shuffled = shuffleCards(single, rng);
		expect(shuffled).toEqual(single);
		expect(shuffled).not.toBe(single);
	});

	it('produces approximately uniform position frequencies across repeated shuffles', () => {
		const items = [0, 1, 2, 3];
		const trials = 12_000;
		const counts = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
		const rng = createSeededRng(314159);

		for (let trial = 0; trial < trials; trial += 1) {
			const shuffled = shuffleCards(items, rng);
			for (let pos = 0; pos < shuffled.length; pos += 1) {
				const value = shuffled[pos] as number;
				const row = counts[pos] as number[];
				row[value] = (row[value] ?? 0) + 1;
			}
		}

		// Expected frequency per cell is 3,000; allow generous 5% tolerance around uniform distribution.
		const expected = trials / items.length;
		for (const row of counts) {
			for (const count of row) {
				expect(Math.abs(count - expected)).toBeLessThan(expected * 0.05);
			}
		}
	});

	it('throws RangeError if the RNG yields an invalid sample', () => {
		const deck = makeTestDeck(5);
		expect(() => shuffleCards(deck, () => 1)).toThrow(RangeError);
		expect(() => shuffleCards(deck, () => -0.5)).toThrow(RangeError);
	});
});

describe('filterDeck', () => {
	it('returns a new filtered array without mutating the source deck', () => {
		const deck = makeTestDeck(10);
		const evenCards = filterDeck(deck, (card) => Number(card.id.split('-')[1]) % 2 === 0);

		expect(deck).toHaveLength(10);
		expect(evenCards).toHaveLength(5);
		expect(evenCards.map((card) => card.id)).toEqual(['test-0', 'test-2', 'test-4', 'test-6', 'test-8']);
	});
});

describe('flipCard', () => {
	it('toggles faceUp when no explicit value is passed', () => {
		const card: TestCard = { id: 'c1', kind: 'test', faceUp: false, deckIndex: 0, label: 'A' };
		const flippedUp = flipCard(card);
		const flippedDown = flipCard(flippedUp);

		expect(card.faceUp).toBe(false);
		expect(flippedUp.faceUp).toBe(true);
		expect(flippedUp.label).toBe('A');
		expect(flippedDown.faceUp).toBe(false);
	});

	it('sets explicit faceUp state and preserves reference when unchanged', () => {
		const card: TestCard = { id: 'c1', kind: 'test', faceUp: true, deckIndex: 0, label: 'A' };

		expect(flipCard(card, true)).toBe(card);
		const faceDown = flipCard(card, false);
		expect(faceDown).not.toBe(card);
		expect(faceDown.faceUp).toBe(false);
	});
});
