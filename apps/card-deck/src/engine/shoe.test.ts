import { isFrenchJoker } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import { createDeckForPreset, DECK_PRESETS } from './presets';
import {
	clampHandSize,
	createInitialState,
	dealHand,
	drawOneCard,
	getTotalCardsInShoe,
	hasDrawnCards,
	setAllHandCardsRevealed,
	shuffleShoe,
	switchPreset,
	toggleHandCardPeek,
} from './shoe';
import { DECK_PRESET_IDS, MAX_HAND_SIZE, MIN_HAND_SIZE } from './types';

describe('Card Deck Engine — Presets', () => {
	it('creates exact card counts for all 5 tabletop presets', () => {
		expect(createDeckForPreset('standard-52')).toHaveLength(52);
		expect(createDeckForPreset('jokers-54')).toHaveLength(54);
		expect(createDeckForPreset('double-104')).toHaveLength(104);
		expect(createDeckForPreset('skat-32')).toHaveLength(32);
		expect(createDeckForPreset('euchre-24')).toHaveLength(24);
	});

	it('includes 2 distinct jokers in the 54-card preset', () => {
		const deck = createDeckForPreset('jokers-54');
		const jokers = deck.filter(isFrenchJoker);
		expect(jokers).toHaveLength(2);
		expect(jokers.map((card) => card.color).sort()).toEqual(['black', 'red']);
	});

	it('uses exact Skat (7..A) and Euchre (9..A) rank subsets', () => {
		const skatRanks = new Set(
			createDeckForPreset('skat-32').map((card) => (isFrenchJoker(card) ? null : card.rank)),
		);
		expect([...skatRanks].sort((a, b) => Number(a) - Number(b))).toEqual([1, 7, 8, 9, 10, 11, 12, 13]);

		const euchreRanks = new Set(
			createDeckForPreset('euchre-24').map((card) => (isFrenchJoker(card) ? null : card.rank)),
		);
		expect([...euchreRanks].sort((a, b) => Number(a) - Number(b))).toEqual([1, 9, 10, 11, 12, 13]);
	});

	it('produces unique card IDs within every preset', () => {
		for (const presetId of DECK_PRESET_IDS) {
			const deck = createDeckForPreset(presetId);
			expect(deck).toHaveLength(DECK_PRESETS[presetId].totalCards);
			expect(new Set(deck.map((card) => card.id)).size).toBe(deck.length);
		}
	});
});

describe('Card Deck Engine — Deterministic Shuffling & Draw Without Replacement', () => {
	it('produces identical shoe orders for identical seeds', () => {
		const first = createInitialState('standard-52', { seed: 42_137 });
		const second = createInitialState('standard-52', { seed: 42_137 });
		expect(first.shoe.map((card) => card.id)).toEqual(second.shoe.map((card) => card.id));
	});

	it('produces different shoe orders for different seeds', () => {
		const first = createInitialState('standard-52', { seed: 1001 });
		const second = createInitialState('standard-52', { seed: 2002 });
		expect(first.shoe.map((card) => card.id)).not.toEqual(second.shoe.map((card) => card.id));
	});

	it('draws all 52 cards without replacement and without duplicates', () => {
		let state = createInitialState('standard-52', { seed: 777 });
		const seenIds = new Set<string>();

		expect(hasDrawnCards(state)).toBe(false);

		for (let drawIndex = 0; drawIndex < 52; drawIndex += 1) {
			const result = drawOneCard(state);
			expect(result.drawn).not.toBeNull();
			if (result.drawn) {
				expect(seenIds.has(result.drawn.id)).toBe(false);
				seenIds.add(result.drawn.id);
				expect(result.drawn.faceUp).toBe(true);
			}
			state = result.state;
			expect(getTotalCardsInShoe(state)).toBe(52);
			expect(state.shoe.length).toBe(52 - drawIndex - 1);
			expect(state.hand).toHaveLength(1);
			expect(state.discard).toHaveLength(drawIndex);
		}

		expect(seenIds.size).toBe(52);
		expect(hasDrawnCards(state)).toBe(true);

		// Drawing from an empty shoe is a safe no-op
		const emptyDraw = drawOneCard(state);
		expect(emptyDraw.drawn).toBeNull();
		expect(emptyDraw.state).toBe(state);
	});
});

describe('Card Deck Engine — Deal Hand & Tap-to-Peek', () => {
	it('clamps hand sizes strictly to 2–7', () => {
		expect(clampHandSize(0)).toBe(MIN_HAND_SIZE);
		expect(clampHandSize(1)).toBe(MIN_HAND_SIZE);
		expect(clampHandSize(5)).toBe(5);
		expect(clampHandSize(99)).toBe(MAX_HAND_SIZE);
	});

	it('deals face-up and face-down hands and supports toggling individual card peek', () => {
		const initial = createInitialState('euchre-24', { seed: 9001, dealFaceMode: 'face-down' });
		const { state: dealtState, dealt } = dealHand(initial, 5, 'face-down');

		expect(dealt).toHaveLength(5);
		expect(dealtState.shoe).toHaveLength(19);
		expect(dealtState.hand.every((item) => !item.revealed && !item.card.faceUp)).toBe(true);

		const targetId = dealt[2]?.card.id ?? '';
		const peeked = toggleHandCardPeek(dealtState, targetId);
		expect(peeked.hand[2]?.revealed).toBe(true);
		expect(peeked.hand[2]?.card.faceUp).toBe(true);
		expect(peeked.hand[0]?.revealed).toBe(false);

		const hiddenAgain = toggleHandCardPeek(peeked, targetId);
		expect(hiddenAgain.hand[2]?.revealed).toBe(false);

		const allRevealed = setAllHandCardsRevealed(hiddenAgain, true);
		expect(allRevealed.hand.every((item) => item.revealed && item.card.faceUp)).toBe(true);
	});

	it('handles partial hand deals when fewer than N cards remain in the shoe', () => {
		let state = createInitialState('euchre-24', { seed: 55 });
		// Deal 7 + 7 + 7 = 21 cards, leaving 3 in the shoe
		state = dealHand(state, 7, 'face-up').state;
		state = dealHand(state, 7, 'face-up').state;
		state = dealHand(state, 7, 'face-up').state;
		expect(state.shoe).toHaveLength(3);

		const partial = dealHand(state, 5, 'face-up');
		expect(partial.dealt).toHaveLength(3);
		expect(partial.state.shoe).toHaveLength(0);
		expect(partial.state.hand).toHaveLength(3);
		expect(partial.state.discard).toHaveLength(21);
		expect(getTotalCardsInShoe(partial.state)).toBe(24);
	});

	it('shuffles and switches presets while preserving user preferences', () => {
		let state = createInitialState('standard-52', {
			seed: 123,
			dealCount: 6,
			dealFaceMode: 'face-down',
			fourColor: true,
		});
		state = drawOneCard(state).state;
		expect(hasDrawnCards(state)).toBe(true);

		const reshuffled = shuffleShoe(state, { seed: 456 });
		expect(reshuffled.shoe).toHaveLength(52);
		expect(reshuffled.hand).toHaveLength(0);
		expect(reshuffled.discard).toHaveLength(0);
		expect(reshuffled.dealCount).toBe(6);
		expect(reshuffled.dealFaceMode).toBe('face-down');
		expect(reshuffled.fourColor).toBe(true);
		expect(hasDrawnCards(reshuffled)).toBe(false);

		const switched = switchPreset(reshuffled, 'double-104', { seed: 789 });
		expect(switched.presetId).toBe('double-104');
		expect(switched.shoe).toHaveLength(104);
		expect(switched.fourColor).toBe(true);
		expect(switched.dealCount).toBe(6);
	});
});
