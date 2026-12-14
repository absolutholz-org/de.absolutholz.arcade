import { describe, expect, it } from 'vitest';
import {
	createFrenchDeck,
	FRENCH_RANKS,
	FRENCH_SUITS,
	type FrenchCard,
	type FrenchRank,
	type FrenchSuit,
	getFrenchSuitColor,
	isAlternatingFrenchColor,
	isFrenchJoker,
	isRankStep,
	isSameFrenchSuit,
	isValidFrenchRun,
} from './french';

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

describe('createFrenchDeck', () => {
	it('creates a standard 52-card deck with unique IDs and faceUp=false by default', () => {
		const deck = createFrenchDeck();

		expect(deck).toHaveLength(52);
		expect(new Set(deck.map((card) => card.id)).size).toBe(52);
		expect(deck.every((card) => card.kind === 'french' && card.faceUp === false && card.deckIndex === 0)).toBe(
			true,
		);

		for (const suit of FRENCH_SUITS) {
			const suitCards = deck.filter((card) => card.suit === suit);
			expect(suitCards.map((card) => card.rank)).toEqual([...FRENCH_RANKS]);
		}
	});

	it('supports initial faceUp=true (e.g. FreeCell)', () => {
		const deck = createFrenchDeck({ faceUp: true });
		expect(deck).toHaveLength(52);
		expect(deck.every((card) => card.faceUp)).toBe(true);
	});

	it('creates a 54-card deck when 2 jokers are requested', () => {
		const deck = createFrenchDeck({ jokers: 2 });
		const jokers = deck.filter(isFrenchJoker);

		expect(deck).toHaveLength(54);
		expect(new Set(deck.map((card) => card.id)).size).toBe(54);
		expect(jokers).toHaveLength(2);
		expect(jokers.map((joker) => joker.color)).toEqual(['red', 'black']);
	});

	it('creates 104-card Spider multi-decks (1-suit, 2-suit, and 4-suit)', () => {
		const spiderOneSuit = createFrenchDeck({ suits: ['spades'], copiesPerSuit: 8 });
		expect(spiderOneSuit).toHaveLength(104);
		expect(new Set(spiderOneSuit.map((card) => card.id)).size).toBe(104);
		expect(new Set(spiderOneSuit.map((card) => card.suit))).toEqual(new Set(['spades']));
		expect(new Set(spiderOneSuit.map((card) => card.deckIndex)).size).toBe(8);

		const spiderTwoSuit = createFrenchDeck({ suits: ['spades', 'hearts'], copiesPerSuit: 4 });
		expect(spiderTwoSuit).toHaveLength(104);
		expect(new Set(spiderTwoSuit.map((card) => card.id)).size).toBe(104);

		const spiderFourSuit = createFrenchDeck({ copiesPerSuit: 2 });
		expect(spiderFourSuit).toHaveLength(104);
		expect(new Set(spiderFourSuit.map((card) => card.id)).size).toBe(104);
	});

	it('creates stripped decks for Skat (32 cards) and Euchre (24 cards)', () => {
		const skatDeck = createFrenchDeck({ ranks: [7, 8, 9, 10, 11, 12, 13, 1] });
		expect(skatDeck).toHaveLength(32);
		expect(new Set(skatDeck.map((card) => card.id)).size).toBe(32);

		const euchreDeck = createFrenchDeck({ ranks: [9, 10, 11, 12, 13, 1] });
		expect(euchreDeck).toHaveLength(24);
		expect(new Set(euchreDeck.map((card) => card.id)).size).toBe(24);
	});

	it('rejects negative or non-integer counts', () => {
		expect(() => createFrenchDeck({ copiesPerSuit: -1 })).toThrow(RangeError);
		expect(() => createFrenchDeck({ copiesPerSuit: 1.5 })).toThrow(RangeError);
		expect(() => createFrenchDeck({ jokers: -2 })).toThrow(RangeError);
		expect(() => createFrenchDeck({ jokers: 0.5 })).toThrow(RangeError);
	});
});

describe('French card predicates', () => {
	it('maps suits to traditional black/red colors', () => {
		expect(getFrenchSuitColor('spades')).toBe('black');
		expect(getFrenchSuitColor('clubs')).toBe('black');
		expect(getFrenchSuitColor('hearts')).toBe('red');
		expect(getFrenchSuitColor('diamonds')).toBe('red');
	});

	it('evaluates alternating colors and same suit accurately', () => {
		const spade7 = makeCard('spades', 7);
		const club6 = makeCard('clubs', 6);
		const heart6 = makeCard('hearts', 6);
		const diamond5 = makeCard('diamonds', 5);

		expect(isAlternatingFrenchColor(spade7, heart6)).toBe(true);
		expect(isAlternatingFrenchColor(heart6, club6)).toBe(true);
		expect(isAlternatingFrenchColor(spade7, club6)).toBe(false);
		expect(isAlternatingFrenchColor(heart6, diamond5)).toBe(false);

		expect(isSameFrenchSuit(spade7, makeCard('spades', 2))).toBe(true);
		expect(isSameFrenchSuit(spade7, club6)).toBe(false);
	});

	it('evaluates rank steps with and without K-A wrapping', () => {
		expect(isRankStep(5, 6)).toBe(true);
		expect(isRankStep(6, 5)).toBe(false);
		expect(isRankStep(6, 5, -1)).toBe(true);
		expect(isRankStep(5, 7, 2)).toBe(true);

		expect(isRankStep(13, 1, 1, false)).toBe(false);
		expect(isRankStep(13, 1, 1, true)).toBe(true);
		expect(isRankStep(1, 13, -1, false)).toBe(false);
		expect(isRankStep(1, 13, -1, true)).toBe(true);
	});

	it('validates descending runs for alternating-color, same-suit, and any-suit rules', () => {
		const alternatingRun = [makeCard('spades', 9), makeCard('hearts', 8), makeCard('clubs', 7)];
		const sameSuitRun = [makeCard('hearts', 10), makeCard('hearts', 9), makeCard('hearts', 8)];
		const mixedColorSameParityRun = [makeCard('spades', 9), makeCard('clubs', 8), makeCard('hearts', 7)];
		const brokenGapRun = [makeCard('spades', 9), makeCard('hearts', 7)];
		const ascendingRun = [makeCard('spades', 7), makeCard('hearts', 8)];

		expect(isValidFrenchRun([], 'alternating-color')).toBe(false);
		expect(isValidFrenchRun([makeCard('spades', 9)], 'alternating-color')).toBe(true);
		expect(isValidFrenchRun([makeCard('spades', 9)], 'same-suit')).toBe(true);

		expect(isValidFrenchRun(alternatingRun, 'alternating-color')).toBe(true);
		expect(isValidFrenchRun(alternatingRun, 'same-suit')).toBe(false);
		expect(isValidFrenchRun(alternatingRun, 'any-suit')).toBe(true);

		expect(isValidFrenchRun(sameSuitRun, 'same-suit')).toBe(true);
		expect(isValidFrenchRun(sameSuitRun, 'alternating-color')).toBe(false);
		expect(isValidFrenchRun(sameSuitRun, 'any-suit')).toBe(true);

		expect(isValidFrenchRun(mixedColorSameParityRun, 'alternating-color')).toBe(false);
		expect(isValidFrenchRun(mixedColorSameParityRun, 'same-suit')).toBe(false);
		expect(isValidFrenchRun(mixedColorSameParityRun, 'any-suit')).toBe(true);

		expect(isValidFrenchRun(brokenGapRun, 'any-suit')).toBe(false);
		expect(isValidFrenchRun(ascendingRun, 'any-suit')).toBe(false);
	});
});
