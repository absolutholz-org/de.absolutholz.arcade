import { flipCard, shuffleCards } from '@arcade/lib-cards/deck';
import { createFrenchDeck, type FrenchCard } from '@arcade/lib-cards/french';
import { createSeededRng, generateDealSeed, MAX_DEAL_SEED, MIN_DEAL_SEED } from '@arcade/lib-cards/rng';
import {
	type GeneratedDeal,
	getCopiesPerSuit,
	getSuitCount,
	getSuitsForDifficulty,
	isGradedDifficulty,
	type SpiderBoardState,
	type SpiderDifficulty,
	TABLEAU_COUNT,
} from './types';
import { applyMove, canDealRow, getLegalMoves, isWon, scoreTableauMove } from './validator';

export interface GenerateDealOptions {
	/** Optional starting seed (positive integer). When omitted, a random seed is chosen. */
	readonly seed?: number;
	/** When true, deals `seed` directly without probing subsequent seeds for grading (`hard`). */
	readonly exactSeed?: boolean;
	/** Maximum candidate seeds to evaluate when grading `hard` (4 Suits Winnable) deals. */
	readonly maxAttempts?: number;
	/** Maximum rollout steps per candidate seed during `hard` deal grading. */
	readonly maxRolloutSteps?: number;
}

const DEFAULT_HARD_MAX_ATTEMPTS = 20;
const DEFAULT_ROLLOUT_STEPS = 120;

/**
 * Deals a deterministic 104-card Spider Solitaire layout from `seed` and `difficulty`.
 * - Columns `0..3` receive 6 cards (5 face-down, 1 face-up) -> 24 cards.
 * - Columns `4..9` receive 5 cards (4 face-down, 1 face-up) -> 30 cards.
 * - Remaining 50 cards stay face-down in `stock` (5 deals of 10).
 */
export function dealFromSeed(seed: number, difficulty: SpiderDifficulty): SpiderBoardState {
	const rng = createSeededRng(seed);
	const suits = getSuitsForDifficulty(difficulty);
	const copiesPerSuit = getCopiesPerSuit(difficulty);
	const orderedDeck = createFrenchDeck({
		suits,
		copiesPerSuit,
		faceUp: false,
	});
	const shuffled = shuffleCards(orderedDeck, rng);

	const tableau: FrenchCard[][] = Array.from({ length: TABLEAU_COUNT }, () => []);
	let cursor = 0;

	for (let col = 0; col < TABLEAU_COUNT; col += 1) {
		const count = col < 4 ? 6 : 5;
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
		tableau,
		completedSets: 0,
		completedSuits: [],
		suitCount: getSuitCount(difficulty),
	};
}

function normalizeCandidateSeed(baseSeed: number, offset: number): number {
	const span = MAX_DEAL_SEED - MIN_DEAL_SEED + 1;
	const normalizedBase = ((((Math.trunc(baseSeed) - MIN_DEAL_SEED) % span) + span) % span) + MIN_DEAL_SEED;
	return ((normalizedBase - MIN_DEAL_SEED + offset) % span) + MIN_DEAL_SEED;
}

function getBoardSignature(board: SpiderBoardState): string {
	return `${board.completedSets}|${board.stock.length}|${board.tableau
		.map((col) => col.map((c) => `${c.faceUp ? 'U' : 'D'}${c.suit[0]}${c.rank}`).join(','))
		.join(';')}`;
}

function countFaceUpCards(board: SpiderBoardState): number {
	let count = 0;
	for (const column of board.tableau) {
		for (const card of column) {
			if (card.faceUp) {
				count += 1;
			}
		}
	}
	return count;
}

/**
 * Runs a fast deterministic greedy rollout on `initialBoard` to verify solvability or grade
 * playability for `hard` (4 Suits Winnable) deals.
 */
function evaluateDealCandidate(
	initialBoard: SpiderBoardState,
	maxSteps: number,
): { readonly solvable: boolean; readonly qualityScore: number } {
	let current = initialBoard;
	const visited = new Set<string>([getBoardSignature(current)]);
	let openingConstructiveMoves = 0;

	const initialMoves = getLegalMoves(current, { requireNonEmptyToDeal: true });
	for (const move of initialMoves) {
		if (move.type === 'tableau-to-tableau' && scoreTableauMove(current, move) > 0) {
			openingConstructiveMoves += 1;
		}
	}

	for (let step = 0; step < maxSteps; step += 1) {
		if (isWon(current)) {
			return { solvable: true, qualityScore: 100_000 };
		}

		const legalMoves = getLegalMoves(current, { requireNonEmptyToDeal: true });
		let bestMove = null;
		let bestScore = 0;

		for (const move of legalMoves) {
			if (move.type !== 'tableau-to-tableau') {
				continue;
			}
			const score = scoreTableauMove(current, move);
			if (score <= bestScore) {
				continue;
			}
			const next = applyMove(current, move, { requireNonEmptyToDeal: true });
			const sig = getBoardSignature(next);
			if (visited.has(sig)) {
				continue;
			}
			bestScore = score;
			bestMove = { next, sig };
		}

		if (bestMove) {
			current = bestMove.next;
			visited.add(bestMove.sig);
			continue;
		}

		if (canDealRow(current, { requireNonEmptyToDeal: true })) {
			current = applyMove(current, { type: 'deal-row' }, { requireNonEmptyToDeal: true });
			visited.add(getBoardSignature(current));
			continue;
		}

		break;
	}

	if (isWon(current)) {
		return { solvable: true, qualityScore: 100_000 };
	}

	const emptyColumns = current.tableau.filter((col) => col.length === 0).length;
	const faceUpCards = countFaceUpCards(current);
	const qualityScore =
		current.completedSets * 2_000 + faceUpCards * 12 + emptyColumns * 35 + openingConstructiveMoves * 25;

	return { solvable: false, qualityScore };
}

/**
 * Generates a Spider Solitaire deal according to the 4 difficulty tiers:
 * - `easy`: 1 Suit (104 Spades)
 * - `medium`: 2 Suits (104 cards: Spades + Hearts)
 * - `hard`: 4 Suits (Winnable) — solver-verified/graded 4-suit deal
 * - `expert`: 4 Suits (Classic) — pure random shuffle
 *
 * Deterministic when `options.seed` is supplied.
 */
export function generateDeal(difficulty: SpiderDifficulty, options: GenerateDealOptions = {}): GeneratedDeal {
	const baseSeed = options.seed ?? generateDealSeed();

	if (options.exactSeed || !isGradedDifficulty(difficulty)) {
		const board = dealFromSeed(baseSeed, difficulty);
		return {
			difficulty,
			seed: baseSeed,
			board,
			verifiedSolvable: false,
			qualityScore: 0,
			attempts: 1,
		};
	}

	const maxAttempts = options.maxAttempts ?? DEFAULT_HARD_MAX_ATTEMPTS;
	const maxRolloutSteps = options.maxRolloutSteps ?? DEFAULT_ROLLOUT_STEPS;

	let bestDeal: GeneratedDeal | null = null;

	for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
		const candidateSeed = normalizeCandidateSeed(baseSeed, attempt);
		const board = dealFromSeed(candidateSeed, difficulty);
		const evaluation = evaluateDealCandidate(board, maxRolloutSteps);

		if (evaluation.solvable) {
			return {
				difficulty,
				seed: candidateSeed,
				board,
				verifiedSolvable: true,
				qualityScore: evaluation.qualityScore,
				attempts: attempt + 1,
			};
		}

		if (!bestDeal || evaluation.qualityScore > bestDeal.qualityScore) {
			bestDeal = {
				difficulty,
				seed: candidateSeed,
				board,
				verifiedSolvable: false,
				qualityScore: evaluation.qualityScore,
				attempts: attempt + 1,
			};
		}
	}

	return (
		bestDeal ?? {
			difficulty,
			seed: baseSeed,
			board: dealFromSeed(baseSeed, difficulty),
			verifiedSolvable: false,
			qualityScore: 0,
			attempts: 1,
		}
	);
}
