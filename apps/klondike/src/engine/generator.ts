import { flipCard, shuffleCards } from '@arcade/lib-cards/deck';
import { createFrenchDeck, type FrenchCard } from '@arcade/lib-cards/french';
import { createSeededRng, generateDealSeed, MAX_DEAL_SEED, MIN_DEAL_SEED } from '@arcade/lib-cards/rng';
import { solveKlondike } from './solver';
import {
	type GeneratedDeal,
	getDrawCount,
	getMaxStockPasses,
	isSolverVerifiedDifficulty,
	type KlondikeBoardState,
	type KlondikeDifficulty,
	type SolverOptions,
	TABLEAU_COUNT,
} from './types';

export interface GenerateDealOptions {
	/** Optional starting seed (positive integer). When omitted, a random seed is chosen. */
	readonly seed?: number;
	/** When true, deals `seed` directly without probing subsequent seeds for winnability. */
	readonly exactSeed?: boolean;
	/** Maximum candidate seeds to inspect when searching for a winnable deal (`easy`/`hard`). */
	readonly maxAttempts?: number;
	/** Optional solver budget overrides for `easy`/`hard` verification. */
	readonly solverOptions?: SolverOptions;
}

/**
 * Deals a deterministic 52-card Klondike layout from `seed` and `difficulty`.
 * - 28 cards dealt across 7 tableau columns (1, 2, 3, 4, 5, 6, 7 cards) with only the bottom card face-up.
 * - Remaining 24 cards placed face-down in the stock.
 * - Draw count and pass limit derived from `difficulty`.
 */
export function dealFromSeed(seed: number, difficulty: KlondikeDifficulty): KlondikeBoardState {
	const rng = createSeededRng(seed);
	const orderedDeck = createFrenchDeck({ faceUp: false });
	const shuffled = shuffleCards(orderedDeck, rng);

	const tableau: FrenchCard[][] = Array.from({ length: TABLEAU_COUNT }, () => []);
	let cursor = 0;

	for (let col = 0; col < TABLEAU_COUNT; col += 1) {
		const count = col + 1;
		const column = tableau[col] as FrenchCard[];
		for (let row = 0; row < count; row += 1) {
			const card = shuffled[cursor] as FrenchCard;
			cursor += 1;
			const isBottomCard = row === count - 1;
			column.push(isBottomCard ? flipCard(card, true) : card);
		}
	}

	const stock = shuffled.slice(cursor);

	return {
		stock,
		waste: [],
		foundations: {
			spades: [],
			hearts: [],
			diamonds: [],
			clubs: [],
		},
		tableau,
		drawCount: getDrawCount(difficulty),
		stockPasses: 1,
		maxStockPasses: getMaxStockPasses(difficulty),
	};
}

function normalizeCandidateSeed(baseSeed: number, offset: number): number {
	const span = MAX_DEAL_SEED - MIN_DEAL_SEED + 1;
	const normalizedBase = ((((Math.trunc(baseSeed) - MIN_DEAL_SEED) % span) + span) % span) + MIN_DEAL_SEED;
	return ((normalizedBase - MIN_DEAL_SEED + offset) % span) + MIN_DEAL_SEED;
}

function getDefaultSolverOptions(difficulty: KlondikeDifficulty): SolverOptions {
	if (difficulty === 'easy') {
		return { maxStates: 1_200, heuristicWeight: 3 };
	}
	return { maxStates: 3_000, heuristicWeight: 3 };
}

/**
 * Generates a Klondike deal according to the 4 difficulty tiers:
 * - `easy`: Draw 1, unlimited passes, solver-verified winnable.
 * - `medium`: Draw 1, unlimited passes, pure random seed.
 * - `hard`: Draw 3, unlimited passes, solver-verified winnable.
 * - `expert`: Draw 3, max 3 stock passes, pure random seed.
 *
 * Deterministic when `options.seed` is supplied.
 */
export function generateDeal(difficulty: KlondikeDifficulty, options: GenerateDealOptions = {}): GeneratedDeal {
	const baseSeed = options.seed ?? generateDealSeed();

	// Pure random tiers (`medium`, `expert`) or explicit exact-seed requests skip solver search
	if (options.exactSeed || !isSolverVerifiedDifficulty(difficulty)) {
		const board = dealFromSeed(baseSeed, difficulty);
		return {
			difficulty,
			seed: baseSeed,
			board,
			verifiedSolvable: false,
			solutionLength: 0,
			statesExplored: 0,
		};
	}

	const solverOptions = options.solverOptions ?? getDefaultSolverOptions(difficulty);
	const maxAttempts = options.maxAttempts ?? (difficulty === 'hard' ? 80 : 40);

	for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
		const candidateSeed = normalizeCandidateSeed(baseSeed, attempt);
		const board = dealFromSeed(candidateSeed, difficulty);
		const result = solveKlondike(board, solverOptions);

		if (result.solvable) {
			return {
				difficulty,
				seed: candidateSeed,
				board,
				verifiedSolvable: true,
				solutionLength: result.solution.length,
				statesExplored: result.statesExplored,
			};
		}
	}

	// Deterministic last-resort deal with a wider solver budget on baseSeed
	const lastResortBoard = dealFromSeed(baseSeed, difficulty);
	const lastResortResult = solveKlondike(lastResortBoard, { maxStates: 12_000, heuristicWeight: 3 });
	return {
		difficulty,
		seed: baseSeed,
		board: lastResortBoard,
		verifiedSolvable: lastResortResult.solvable,
		solutionLength: lastResortResult.solution.length,
		statesExplored: lastResortResult.statesExplored,
	};
}
