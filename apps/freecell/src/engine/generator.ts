import { shuffleCards } from '@arcade/lib-cards/deck';
import { createFrenchDeck, type FrenchCard } from '@arcade/lib-cards/french';
import { createSeededRng, generateDealSeed, MAX_DEAL_SEED, MIN_DEAL_SEED } from '@arcade/lib-cards/rng';
import { solveFreeCell } from './solver';
import {
	CASCADE_COUNT,
	type FreeCellBoardState,
	type FreeCellDifficulty,
	type GeneratedDeal,
	getFreeCellCount,
	type SolverOptions,
} from './types';

export interface GenerateDealOptions {
	/** Optional starting seed (positive integer). When omitted, a random seed is chosen. */
	readonly seed?: number;
	/** When true, deals `seed` directly without probing subsequent seeds for difficulty grading. */
	readonly exactSeed?: boolean;
	/** Maximum candidate seeds to inspect before falling back to the best solvable deal found. */
	readonly maxAttempts?: number;
	/** Optional solver budget overrides. */
	readonly solverOptions?: SolverOptions;
}

interface DealDifficultyMetrics {
	readonly shallowLowCards: number;
	readonly buriedLowCards: number;
}

/**
 * Deals a deterministic 52-card face-up FreeCell layout from `seed` and `difficulty`.
 * Columns 0..3 receive 7 cards; columns 4..7 receive 6 cards (4*7 + 4*6 = 52).
 * Active free cells: 4 for `easy`/`medium`/`hard`, 2 for `expert`.
 */
export function dealFromSeed(seed: number, difficulty: FreeCellDifficulty): FreeCellBoardState {
	const rng = createSeededRng(seed);
	const orderedDeck = createFrenchDeck({ faceUp: true });
	const shuffled = shuffleCards(orderedDeck, rng);

	const cascades: FrenchCard[][] = Array.from({ length: CASCADE_COUNT }, () => []);
	for (let index = 0; index < shuffled.length; index += 1) {
		const card = shuffled[index] as FrenchCard;
		const targetCol = index % CASCADE_COUNT;
		cascades[targetCol]?.push(card);
	}

	const freeCellCount = getFreeCellCount(difficulty);
	const freeCells: (FrenchCard | null)[] = Array.from({ length: freeCellCount }, () => null);

	return {
		cascades,
		freeCells,
		foundations: {
			spades: [],
			hearts: [],
			diamonds: [],
			clubs: [],
		},
	};
}

/**
 * Inspects how accessible Aces and Twos are in the initial cascades.
 */
function analyzeInitialDeal(board: FreeCellBoardState): DealDifficultyMetrics {
	let shallowLowCards = 0;
	let buriedLowCards = 0;

	for (const cascade of board.cascades) {
		const len = cascade.length;
		for (let i = 0; i < len; i += 1) {
			const card = cascade[i] as FrenchCard;
			if (card.rank > 2) {
				continue;
			}
			const depthFromBottom = len - 1 - i;
			if (depthFromBottom <= 1) {
				shallowLowCards += 1;
			} else if (depthFromBottom >= 3) {
				buriedLowCards += 1;
			}
		}
	}

	return { shallowLowCards, buriedLowCards };
}

function normalizeCandidateSeed(baseSeed: number, offset: number): number {
	const span = MAX_DEAL_SEED - MIN_DEAL_SEED + 1;
	const normalizedBase = ((((Math.trunc(baseSeed) - MIN_DEAL_SEED) % span) + span) % span) + MIN_DEAL_SEED;
	return ((normalizedBase - MIN_DEAL_SEED + offset) % span) + MIN_DEAL_SEED;
}

function getDefaultSolverOptions(difficulty: FreeCellDifficulty): SolverOptions {
	switch (difficulty) {
		case 'easy':
			return { maxStates: 600, heuristicWeight: 3 };
		case 'medium':
			return { maxStates: 2_500, heuristicWeight: 3 };
		case 'hard':
			return { maxStates: 6_000, heuristicWeight: 3 };
		case 'expert':
			return { maxStates: 4_000, heuristicWeight: 3 };
	}
}

function matchesDifficultyTier(
	difficulty: FreeCellDifficulty,
	statesExplored: number,
	metrics: DealDifficultyMetrics,
	attempt: number,
): boolean {
	switch (difficulty) {
		case 'easy':
			return statesExplored <= 250 && metrics.shallowLowCards >= 2;
		case 'medium':
			return attempt < 12 ? statesExplored >= 30 && statesExplored <= 2_500 : statesExplored <= 2_500;
		case 'hard':
			return metrics.buriedLowCards >= 2 || statesExplored >= 150;
		case 'expert':
			return true;
	}
}

/**
 * Generates a solver-verified solvable FreeCell deal graded for `difficulty`.
 * Deterministic when `options.seed` is supplied.
 */
export function generateDeal(difficulty: FreeCellDifficulty, options: GenerateDealOptions = {}): GeneratedDeal {
	const baseSeed = options.seed ?? generateDealSeed();
	const solverOptions = options.solverOptions ?? getDefaultSolverOptions(difficulty);

	if (options.exactSeed) {
		const board = dealFromSeed(baseSeed, difficulty);
		const result = solveFreeCell(board, solverOptions);
		return {
			difficulty,
			seed: baseSeed,
			board,
			solutionLength: result.solution.length,
			statesExplored: result.statesExplored,
		};
	}

	const maxAttempts = options.maxAttempts ?? (difficulty === 'expert' ? 60 : 40);
	let fallbackDeal: GeneratedDeal | null = null;

	for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
		const candidateSeed = normalizeCandidateSeed(baseSeed, attempt);
		const board = dealFromSeed(candidateSeed, difficulty);
		const metrics = analyzeInitialDeal(board);

		// Fast structural pre-filter to avoid running the solver on obviously mismatched easy/hard deals
		if (difficulty === 'easy' && attempt < 20 && metrics.shallowLowCards < 2) {
			continue;
		}
		if (difficulty === 'hard' && attempt < 15 && metrics.buriedLowCards < 2) {
			continue;
		}

		const result = solveFreeCell(board, solverOptions);
		if (!result.solvable) {
			continue;
		}

		const candidate: GeneratedDeal = {
			difficulty,
			seed: candidateSeed,
			board,
			solutionLength: result.solution.length,
			statesExplored: result.statesExplored,
		};

		if (matchesDifficultyTier(difficulty, result.statesExplored, metrics, attempt)) {
			return candidate;
		}

		if (
			fallbackDeal === null ||
			(difficulty === 'easy' && candidate.statesExplored < fallbackDeal.statesExplored) ||
			(difficulty === 'hard' && candidate.statesExplored > fallbackDeal.statesExplored)
		) {
			fallbackDeal = candidate;
		}
	}

	if (fallbackDeal !== null) {
		return fallbackDeal;
	}

	// Deterministic last-resort deal using a wider solver budget on baseSeed
	const lastResortBoard = dealFromSeed(baseSeed, difficulty);
	const lastResortResult = solveFreeCell(lastResortBoard, { maxStates: 15_000, heuristicWeight: 3 });
	return {
		difficulty,
		seed: baseSeed,
		board: lastResortBoard,
		solutionLength: lastResortResult.solution.length,
		statesExplored: lastResortResult.statesExplored,
	};
}
