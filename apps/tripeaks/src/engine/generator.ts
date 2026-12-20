import { flipCard, shuffleCards } from '@arcade/lib-cards/deck';
import { createFrenchDeck, type FrenchCard, type FrenchRank } from '@arcade/lib-cards/french';
import { createSeededRng, generateDealSeed, MAX_DEAL_SEED, MIN_DEAL_SEED } from '@arcade/lib-cards/rng';
import {
	type GeneratedDeal,
	isGradedDifficulty,
	isWrapAllowed,
	TABLEAU_SLOT_COUNT,
	TRIPEAKS_LAYOUT,
	type TriPeaksBoardState,
	type TriPeaksDifficulty,
	type TriPeaksTableauSlot,
} from './types';
import { canMatchRank } from './validator';

export interface GenerateDealOptions {
	/** Optional starting seed (positive integer). When omitted, a random seed is chosen. */
	readonly seed?: number;
	/** When true, deals `seed` directly without probing subsequent seeds for grading (`easy` / `expert`). */
	readonly exactSeed?: boolean;
	/** Maximum candidate seeds to evaluate when grading `easy` or `expert` deals. */
	readonly maxAttempts?: number;
	/** Maximum DFS nodes explored per candidate seed in the bounded solver. */
	readonly maxSolverNodes?: number;
}

export interface TriPeaksSolveResult {
	readonly solvable: boolean;
	/** Number of stock cards remaining when the tableau is cleared (`-1` if unsolved). */
	readonly stockRemaining: number;
	readonly nodesExplored: number;
}

const DEFAULT_EASY_MAX_ATTEMPTS = 24;
const DEFAULT_EXPERT_MAX_ATTEMPTS = 48;
const DEFAULT_MAX_SOLVER_NODES = 4_000;
const EASY_TARGET_STOCK_MARGIN = 3;
const EXPERT_TARGET_MAX_STOCK_MARGIN = 5;

/** Precomputed 28-bit cover masks for fast solver checks. */
const COVER_MASKS: readonly number[] = TRIPEAKS_LAYOUT.map((slot) => {
	let mask = 0;
	for (const childIndex of slot.coveredBy) {
		mask |= 1 << childIndex;
	}
	return mask;
});

/** Precomputed parent slot indices covered by each slot (for move ordering). */
const PARENT_INDICES: readonly (readonly number[])[] = TRIPEAKS_LAYOUT.map((_, slotIndex) =>
	TRIPEAKS_LAYOUT.filter((parent) => parent.coveredBy.includes(slotIndex)).map((parent) => parent.index),
);

/**
 * Deals a deterministic 52-card TriPeaks layout from `seed` and `difficulty`:
 * - 28 cards in the 3-peak overlapping pyramid (rows 0..2 face-down, row 3 of 10 cards face-up)
 * - 1 card turned face-up onto `waste`
 * - 23 cards remaining face-down in `stock`
 */
export function dealFromSeed(seed: number, difficulty: TriPeaksDifficulty): TriPeaksBoardState {
	const rng = createSeededRng(seed);
	const orderedDeck = createFrenchDeck({ faceUp: false });
	const shuffled = shuffleCards(orderedDeck, rng);

	const tableau: TriPeaksTableauSlot[] = TRIPEAKS_LAYOUT.map((layoutSlot, index) => {
		const dealtCard = shuffled[index] as FrenchCard;
		const isBaseRow = layoutSlot.coveredBy.length === 0;
		return {
			...layoutSlot,
			card: isBaseRow ? flipCard(dealtCard, true) : dealtCard,
		};
	});

	const initialWasteCard = flipCard(shuffled[TABLEAU_SLOT_COUNT] as FrenchCard, true);
	const stock = shuffled.slice(TABLEAU_SLOT_COUNT + 1);

	return {
		tableau,
		stock,
		waste: [initialWasteCard],
		streak: 0,
		maxStreak: 0,
		peaksCleared: 0,
		allowWrap: isWrapAllowed(difficulty),
	};
}

/**
 * Bounded memoized DFS solver for TriPeaks Solitaire.
 * Exploits suit-invariance by encoding states as `(tableauMask, stockLength, wasteRank)`.
 */
export function solveTriPeaks(board: TriPeaksBoardState, maxNodes = DEFAULT_MAX_SOLVER_NODES): TriPeaksSolveResult {
	const topWaste = board.waste[board.waste.length - 1];
	if (!topWaste) {
		return { solvable: false, stockRemaining: -1, nodesExplored: 0 };
	}

	let initialMask = 0;
	const slotRanks = new Uint8Array(TABLEAU_SLOT_COUNT);
	for (let i = 0; i < TABLEAU_SLOT_COUNT; i += 1) {
		const card = (board.tableau[i] as TriPeaksTableauSlot).card;
		if (card !== null) {
			initialMask |= 1 << i;
			slotRanks[i] = card.rank;
		}
	}

	if (initialMask === 0) {
		return { solvable: true, stockRemaining: board.stock.length, nodesExplored: 1 };
	}

	const stockRanks = new Uint8Array(board.stock.length);
	for (let i = 0; i < board.stock.length; i += 1) {
		stockRanks[i] = (board.stock[i] as FrenchCard).rank;
	}

	const allowWrap = board.allowWrap;
	const visited = new Set<number>();
	let nodesExplored = 0;
	let solvedStockRemaining = -1;

	function dfs(mask: number, stockLen: number, wasteRank: FrenchRank): boolean {
		if (mask === 0) {
			solvedStockRemaining = stockLen;
			return true;
		}
		if (nodesExplored >= maxNodes) {
			return false;
		}

		// Safe 37-bit state key: mask (28 bits) * 512 + stockLen (5 bits) * 16 + wasteRank (4 bits)
		const stateKey = mask * 512 + stockLen * 16 + wasteRank;
		if (visited.has(stateKey)) {
			return false;
		}
		visited.add(stateKey);
		nodesExplored += 1;

		// Collect uncovered matching tableau slots
		const candidates: number[] = [];
		const candidateScores: number[] = [];

		for (let i = 0; i < TABLEAU_SLOT_COUNT; i += 1) {
			const bit = 1 << i;
			if ((mask & bit) === 0) {
				continue;
			}
			if ((mask & (COVER_MASKS[i] as number)) !== 0) {
				continue;
			}
			const rank = slotRanks[i] as FrenchRank;
			if (!canMatchRank(rank, wasteRank, allowWrap)) {
				continue;
			}

			// Heuristic: prioritize moves that uncover parent cards and climb toward peaks
			const nextMask = mask ^ bit;
			let uncoveredParents = 0;
			const parents = PARENT_INDICES[i] as readonly number[];
			for (const parentIndex of parents) {
				if ((nextMask & (1 << parentIndex)) !== 0 && (nextMask & (COVER_MASKS[parentIndex] as number)) === 0) {
					uncoveredParents += 1;
				}
			}

			candidates.push(i);
			candidateScores.push(uncoveredParents * 32 + (TABLEAU_SLOT_COUNT - i));
		}

		// Insertion-sort small candidate list by descending score
		for (let a = 1; a < candidates.length; a += 1) {
			const slot = candidates[a] as number;
			const score = candidateScores[a] as number;
			let b = a - 1;
			while (b >= 0 && (candidateScores[b] as number) < score) {
				candidates[b + 1] = candidates[b] as number;
				candidateScores[b + 1] = candidateScores[b] as number;
				b -= 1;
			}
			candidates[b + 1] = slot;
			candidateScores[b + 1] = score;
		}

		for (const slotIndex of candidates) {
			const nextMask = mask ^ (1 << slotIndex);
			const nextRank = slotRanks[slotIndex] as FrenchRank;
			if (dfs(nextMask, stockLen, nextRank)) {
				return true;
			}
		}

		if (stockLen > 0) {
			const nextWasteRank = stockRanks[stockLen - 1] as FrenchRank;
			if (dfs(mask, stockLen - 1, nextWasteRank)) {
				return true;
			}
		}

		return false;
	}

	const solvable = dfs(initialMask, board.stock.length, topWaste.rank);
	return {
		solvable,
		stockRemaining: solvedStockRemaining,
		nodesExplored,
	};
}

function normalizeCandidateSeed(baseSeed: number, offset: number): number {
	const span = MAX_DEAL_SEED - MIN_DEAL_SEED + 1;
	const normalizedBase = ((((Math.trunc(baseSeed) - MIN_DEAL_SEED) % span) + span) % span) + MIN_DEAL_SEED;
	return ((normalizedBase - MIN_DEAL_SEED + offset) % span) + MIN_DEAL_SEED;
}

/**
 * Generates a TriPeaks deal according to the 4 difficulty tiers:
 * - `easy`: Open Peaks (K<->A wrap enabled, solver-verified winnable/generous seed)
 * - `medium`: Classic Wrap (standard peaks, K<->A wrap enabled)
 * - `hard`: Strict No-Wrap (A and K do not wrap)
 * - `expert`: Razor Margin (no-wrap, tight solver-verified deal)
 *
 * Deterministic when `options.seed` is supplied.
 */
export function generateDeal(difficulty: TriPeaksDifficulty, options: GenerateDealOptions = {}): GeneratedDeal {
	const baseSeed = options.seed ?? generateDealSeed();

	if (options.exactSeed || !isGradedDifficulty(difficulty)) {
		const board = dealFromSeed(baseSeed, difficulty);
		return {
			difficulty,
			seed: baseSeed,
			board,
			verifiedSolvable: false,
			stockMargin: -1,
			attempts: 1,
		};
	}

	const maxAttempts =
		options.maxAttempts ?? (difficulty === 'easy' ? DEFAULT_EASY_MAX_ATTEMPTS : DEFAULT_EXPERT_MAX_ATTEMPTS);
	const maxSolverNodes = options.maxSolverNodes ?? DEFAULT_MAX_SOLVER_NODES;

	let bestSolvable: GeneratedDeal | null = null;

	for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
		const candidateSeed = normalizeCandidateSeed(baseSeed, attempt);
		const board = dealFromSeed(candidateSeed, difficulty);
		const result = solveTriPeaks(board, maxSolverNodes);

		if (!result.solvable) {
			continue;
		}

		const candidate: GeneratedDeal = {
			difficulty,
			seed: candidateSeed,
			board,
			verifiedSolvable: true,
			stockMargin: result.stockRemaining,
			attempts: attempt + 1,
		};

		if (difficulty === 'easy') {
			if (result.stockRemaining >= EASY_TARGET_STOCK_MARGIN) {
				return candidate;
			}
			if (!bestSolvable || candidate.stockMargin > bestSolvable.stockMargin) {
				bestSolvable = candidate;
			}
		} else {
			// `expert`: prefer tight stock margin (few leftover stock cards)
			if (result.stockRemaining <= EXPERT_TARGET_MAX_STOCK_MARGIN) {
				return candidate;
			}
			if (!bestSolvable || candidate.stockMargin < bestSolvable.stockMargin) {
				bestSolvable = candidate;
			}
		}
	}

	if (bestSolvable) {
		return bestSolvable;
	}

	return {
		difficulty,
		seed: baseSeed,
		board: dealFromSeed(baseSeed, difficulty),
		verifiedSolvable: false,
		stockMargin: -1,
		attempts: maxAttempts,
	};
}
