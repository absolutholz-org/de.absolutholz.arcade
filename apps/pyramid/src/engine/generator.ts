import { flipCard, shuffleCards } from '@arcade/lib-cards/deck';
import { createFrenchDeck, type FrenchCard } from '@arcade/lib-cards/french';
import { createSeededRng, generateDealSeed } from '@arcade/lib-cards/rng';
import {
	DEFAULT_PYRAMID_SETTINGS,
	type GeneratedDeal,
	getCoveringIndices,
	getInitialPassesRemaining,
	PYRAMID_ROWS,
	type PyramidBoardState,
	type PyramidCard,
	type PyramidDifficulty,
	type PyramidSettings,
} from './types';
import { hasAnyLegalMove } from './validator';

export interface GenerateDealOptions {
	/** Optional positive integer seed. When omitted, a random deal seed is generated. */
	readonly seed?: number;
	/** Optional settings overrides applied to the dealt board. */
	readonly settings?: Partial<PyramidSettings>;
}

/**
 * Deals a deterministic 52-card Pyramid Solitaire layout from `seed` and `difficulty`.
 * - 28 cards dealt face-up into the 7-row pyramid (rows 0..6, 1..7 cards per row).
 * - Remaining 24 cards placed face-down in the stock.
 * - `passesRemaining` derived from `difficulty`.
 */
export function dealFromSeed(
	seed: number,
	difficulty: PyramidDifficulty,
	settings: Partial<PyramidSettings> = {},
): PyramidBoardState {
	const rng = createSeededRng(seed);
	const orderedDeck = createFrenchDeck({ faceUp: false });
	const shuffled = shuffleCards(orderedDeck, rng);

	const pyramid: PyramidCard[] = [];
	let cursor = 0;

	for (let row = 0; row < PYRAMID_ROWS; row += 1) {
		for (let col = 0; col <= row; col += 1) {
			const baseCard = flipCard(shuffled[cursor] as FrenchCard, true);
			pyramid.push({
				...baseCard,
				index: cursor,
				row,
				col,
				coveredBy: getCoveringIndices(row, col),
				removed: false,
			});
			cursor += 1;
		}
	}

	const stock = shuffled.slice(cursor);
	const resolvedSettings: PyramidSettings = {
		...DEFAULT_PYRAMID_SETTINGS,
		...settings,
	};

	const board: PyramidBoardState = {
		pyramid,
		stock,
		waste: [],
		removedCount: 0,
		passesRemaining: getInitialPassesRemaining(difficulty),
		moveCount: 0,
		score: 0,
		status: 'playing',
		settings: resolvedSettings,
	};

	return {
		...board,
		status: hasAnyLegalMove(board) ? 'playing' : 'deadlock',
	};
}

/**
 * Generates a Pyramid Solitaire deal for `difficulty`.
 * Deterministic whenever `options.seed` is supplied.
 */
export function generateDeal(difficulty: PyramidDifficulty, options: GenerateDealOptions = {}): GeneratedDeal {
	const seed = options.seed ?? generateDealSeed();
	const board = dealFromSeed(seed, difficulty, options.settings);

	return {
		difficulty,
		seed,
		board,
	};
}
