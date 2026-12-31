import { shuffleCards } from '@arcade/lib-cards/deck';
import { createFrenchDeck } from '@arcade/lib-cards/french';
import { createSeededRng, generateDealSeed } from '@arcade/lib-cards/rng';
import {
	CARDS_PER_PILE,
	CLOCK_PILE_COUNT,
	type ClockBoardState,
	type ClockDifficulty,
	type ClockPile,
	type ClockPileIndex,
	type ClockPiles,
	type GeneratedClockDeal,
	TOTAL_CARDS,
} from './types';

export interface GenerateDealOptions {
	/** Optional positive integer seed. When omitted, a random deal seed is generated. */
	readonly seed?: number;
}

/**
 * Deals a deterministic 52-card Clock Patience layout from `seed` and `difficulty`.
 * Deals exactly 4 face-down cards to each of the 13 piles (`0` = center Kings, `1..12` = clock hours).
 */
export function dealFromSeed(seed: number, difficulty: ClockDifficulty): ClockBoardState {
	const rng = createSeededRng(seed);
	const orderedDeck = createFrenchDeck({ faceUp: false });
	const shuffled = shuffleCards(orderedDeck, rng);

	const pilesList: ClockPile[] = [];
	for (let index = 0; index < CLOCK_PILE_COUNT; index += 1) {
		const start = index * CARDS_PER_PILE;
		pilesList.push({
			index: index as ClockPileIndex,
			faceDown: shuffled.slice(start, start + CARDS_PER_PILE),
			faceUp: [],
		});
	}

	return {
		piles: pilesList as unknown as ClockPiles,
		inHand: null,
		revealedKings: 0,
		totalFaceDown: TOTAL_CARDS,
		rescueUsed: false,
		moveCount: 0,
		mistakes: 0,
		phase: 'idle',
		seed,
		difficulty,
	};
}

/**
 * Generates a Clock Patience deal for `difficulty`.
 * Deterministic whenever `options.seed` is supplied.
 */
export function generateDeal(difficulty: ClockDifficulty, options: GenerateDealOptions = {}): GeneratedClockDeal {
	const seed = options.seed ?? generateDealSeed();
	const board = dealFromSeed(seed, difficulty);

	return {
		difficulty,
		seed,
		board,
	};
}
