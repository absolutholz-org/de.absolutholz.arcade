import { flipCard } from '@arcade/lib-cards/deck';
import { type FrenchCard, type FrenchRank, isRankStep } from '@arcade/lib-cards/french';
import {
	PEAK_INDICES,
	TABLEAU_SLOT_COUNT,
	type TriPeaksBoardState,
	type TriPeaksMove,
	type TriPeaksTableauSlot,
} from './types';

export type MoveValidationResult =
	| { readonly valid: true }
	| {
			readonly valid: false;
			readonly reason:
				| 'empty-stock'
				| 'invalid-slot'
				| 'slot-empty'
				| 'card-covered'
				| 'card-face-down'
				| 'empty-waste'
				| 'rank-mismatch';
	  };

function isValidSlotIndex(index: number): boolean {
	return Number.isInteger(index) && index >= 0 && index < TABLEAU_SLOT_COUNT;
}

/**
 * Returns the active face-up card on top of the waste pile, or `null` if waste is empty.
 */
export function getTopWasteCard(board: TriPeaksBoardState): FrenchCard | null {
	if (board.waste.length === 0) {
		return null;
	}
	return board.waste[board.waste.length - 1] as FrenchCard;
}

/**
 * Returns true when `slotIndex` currently holds a card and all slots in its `coveredBy` list are cleared (`null`).
 */
export function isSlotUncovered(board: TriPeaksBoardState, slotIndex: number): boolean {
	if (!isValidSlotIndex(slotIndex)) {
		return false;
	}
	const slot = board.tableau[slotIndex] as TriPeaksTableauSlot;
	if (slot.card === null) {
		return false;
	}
	for (const coverIndex of slot.coveredBy) {
		const coverSlot = board.tableau[coverIndex] as TriPeaksTableauSlot;
		if (coverSlot.card !== null) {
			return false;
		}
	}
	return true;
}

/**
 * Checks whether `candidateRank` is exactly +/-1 from `wasteRank`.
 * When `allowWrap` is true, Ace (1) and King (13) match bidirectionally.
 */
export function canMatchRank(candidateRank: FrenchRank, wasteRank: FrenchRank, allowWrap: boolean): boolean {
	return isRankStep(wasteRank, candidateRank, 1, allowWrap) || isRankStep(candidateRank, wasteRank, 1, allowWrap);
}

/**
 * Returns the number of cards still remaining on the 28-slot tableau pyramid.
 */
export function getRemainingTableauCount(board: TriPeaksBoardState): number {
	let count = 0;
	for (const slot of board.tableau) {
		if (slot.card !== null) {
			count += 1;
		}
	}
	return count;
}

/**
 * Counts how many of the 3 peak apexes (slots 0, 1, 2) have been cleared.
 */
export function countPeaksCleared(tableau: readonly TriPeaksTableauSlot[]): number {
	let cleared = 0;
	for (const peakIndex of PEAK_INDICES) {
		if ((tableau[peakIndex] as TriPeaksTableauSlot).card === null) {
			cleared += 1;
		}
	}
	return cleared;
}

/**
 * Returns true when all 28 tableau cards have been cleared.
 */
export function isWon(board: TriPeaksBoardState): boolean {
	return getRemainingTableauCount(board) === 0;
}

/**
 * Validates any TriPeaks move against stock availability, pyramid cover dependencies,
 * face-up state, and +/-1 rank matching (with or without K<->A wrap).
 */
export function validateMove(board: TriPeaksBoardState, move: TriPeaksMove): MoveValidationResult {
	switch (move.type) {
		case 'draw-stock': {
			if (board.stock.length === 0) {
				return { valid: false, reason: 'empty-stock' };
			}
			return { valid: true };
		}

		case 'play-card': {
			if (!isValidSlotIndex(move.slotIndex)) {
				return { valid: false, reason: 'invalid-slot' };
			}
			const slot = board.tableau[move.slotIndex] as TriPeaksTableauSlot;
			if (slot.card === null) {
				return { valid: false, reason: 'slot-empty' };
			}
			if (!isSlotUncovered(board, move.slotIndex)) {
				return { valid: false, reason: 'card-covered' };
			}
			if (!slot.card.faceUp) {
				return { valid: false, reason: 'card-face-down' };
			}
			const topWaste = getTopWasteCard(board);
			if (topWaste === null) {
				return { valid: false, reason: 'empty-waste' };
			}
			if (!canMatchRank(slot.card.rank, topWaste.rank, board.allowWrap)) {
				return { valid: false, reason: 'rank-mismatch' };
			}
			return { valid: true };
		}
	}
}

/**
 * Boolean shorthand for `validateMove(board, move).valid`.
 */
export function isLegalMove(board: TriPeaksBoardState, move: TriPeaksMove): boolean {
	return validateMove(board, move).valid;
}

/**
 * Pure immutable transition applying a validated TriPeaks move to `board`.
 * - `draw-stock`: moves the top stock card face-up onto `waste` and resets `streak` to `0`.
 * - `play-card`: clears the tableau slot onto `waste`, auto-flips any newly uncovered parent cards
 *   face-up, increments `streak` (updating `maxStreak`), and updates `peaksCleared`.
 * Throws if the move is illegal.
 */
export function applyMove(board: TriPeaksBoardState, move: TriPeaksMove): TriPeaksBoardState {
	const check = validateMove(board, move);
	if (!check.valid) {
		throw new Error(`Illegal TriPeaks move (${move.type}): ${check.reason}`);
	}

	switch (move.type) {
		case 'draw-stock': {
			const drawnCard = board.stock[board.stock.length - 1] as FrenchCard;
			return {
				tableau: board.tableau,
				stock: board.stock.slice(0, -1),
				waste: [...board.waste, flipCard(drawnCard, true)],
				streak: 0,
				maxStreak: board.maxStreak,
				peaksCleared: board.peaksCleared,
				allowWrap: board.allowWrap,
			};
		}

		case 'play-card': {
			const targetSlot = board.tableau[move.slotIndex] as TriPeaksTableauSlot;
			const playedCard = targetSlot.card as FrenchCard;

			// First pass: clear the played slot
			const clearedTableau: TriPeaksTableauSlot[] = board.tableau.map((slot, index) =>
				index === move.slotIndex ? { ...slot, card: null } : slot,
			);

			// Second pass: auto-flip any face-down card whose covering children are all cleared
			const nextTableau: TriPeaksTableauSlot[] = clearedTableau.map((slot) => {
				if (slot.card === null || slot.card.faceUp) {
					return slot;
				}
				const allCoversCleared = slot.coveredBy.every(
					(coverIndex) => (clearedTableau[coverIndex] as TriPeaksTableauSlot).card === null,
				);
				if (!allCoversCleared) {
					return slot;
				}
				return {
					...slot,
					card: flipCard(slot.card, true),
				};
			});

			const nextStreak = board.streak + 1;
			return {
				tableau: nextTableau,
				stock: board.stock,
				waste: [...board.waste, flipCard(playedCard, true)],
				streak: nextStreak,
				maxStreak: Math.max(board.maxStreak, nextStreak),
				peaksCleared: countPeaksCleared(nextTableau),
				allowWrap: board.allowWrap,
			};
		}
	}
}

/**
 * Enumerates all legal moves from the current board state.
 * Returns an empty array once the board is won.
 */
export function getLegalMoves(board: TriPeaksBoardState): TriPeaksMove[] {
	if (isWon(board)) {
		return [];
	}

	const moves: TriPeaksMove[] = [];
	const topWaste = getTopWasteCard(board);

	if (topWaste !== null) {
		for (let slotIndex = 0; slotIndex < TABLEAU_SLOT_COUNT; slotIndex += 1) {
			const slot = board.tableau[slotIndex] as TriPeaksTableauSlot;
			if (
				slot.card?.faceUp &&
				isSlotUncovered(board, slotIndex) &&
				canMatchRank(slot.card.rank, topWaste.rank, board.allowWrap)
			) {
				moves.push({ type: 'play-card', slotIndex });
			}
		}
	}

	if (board.stock.length > 0) {
		moves.push({ type: 'draw-stock' });
	}

	return moves;
}

/**
 * Deadlock detection: returns true if at least one legal move exists on `board`.
 * When `false` and `!isWon(board)`, the deal is deadlocked (stock empty and no matching uncovered card).
 */
export function hasAnyLegalMove(board: TriPeaksBoardState): boolean {
	if (isWon(board)) {
		return false;
	}

	if (board.stock.length > 0) {
		return true;
	}

	const topWaste = getTopWasteCard(board);
	if (topWaste === null) {
		return false;
	}

	for (let slotIndex = 0; slotIndex < TABLEAU_SLOT_COUNT; slotIndex += 1) {
		const slot = board.tableau[slotIndex] as TriPeaksTableauSlot;
		if (
			slot.card?.faceUp &&
			isSlotUncovered(board, slotIndex) &&
			canMatchRank(slot.card.rank, topWaste.rank, board.allowWrap)
		) {
			return true;
		}
	}

	return false;
}

/**
 * Counts how many currently covered parent slots will become completely uncovered
 * (and auto-flip face-up) if `slotIndex` is cleared.
 */
export function countUncoveredByRemoving(board: TriPeaksBoardState, slotIndex: number): number {
	let uncoveredCount = 0;
	for (const slot of board.tableau) {
		if (slot.card === null || !slot.coveredBy.includes(slotIndex)) {
			continue;
		}
		const wouldBeUncovered = slot.coveredBy.every(
			(coverIndex) =>
				coverIndex === slotIndex || (board.tableau[coverIndex] as TriPeaksTableauSlot).card === null,
		);
		if (wouldBeUncovered) {
			uncoveredCount += 1;
		}
	}
	return uncoveredCount;
}

function countPartiallyRelievedParents(board: TriPeaksBoardState, slotIndex: number): number {
	let count = 0;
	for (const slot of board.tableau) {
		if (slot.card !== null && slot.coveredBy.includes(slotIndex)) {
			count += 1;
		}
	}
	return count;
}

/**
 * Returns a recommended legal hint move for the current board, or `null` when won or deadlocked.
 * Prefers a playable tableau card that uncovers the most parent cards (breaking ties by
 * clearing higher rows / peak apexes and relieving more parents) before suggesting `draw-stock`.
 */
export function findHintMove(board: TriPeaksBoardState): TriPeaksMove | null {
	const moves = getLegalMoves(board);
	if (moves.length === 0) {
		return null;
	}

	let bestPlayMove: Extract<TriPeaksMove, { readonly type: 'play-card' }> | null = null;
	let bestScore = Number.NEGATIVE_INFINITY;
	let drawMove: Extract<TriPeaksMove, { readonly type: 'draw-stock' }> | null = null;

	for (const move of moves) {
		if (move.type === 'draw-stock') {
			drawMove = move;
			continue;
		}
		const slot = board.tableau[move.slotIndex] as TriPeaksTableauSlot;
		const newlyUncovered = countUncoveredByRemoving(board, move.slotIndex);
		const relievedParents = countPartiallyRelievedParents(board, move.slotIndex);
		// Prioritize cards that uncover the most parents, then higher rows (row 0 peaks > row 1 > row 2 > row 3), then partial reliefs
		const score = newlyUncovered * 100 + (3 - slot.row) * 10 + relievedParents * 2;
		if (score > bestScore) {
			bestScore = score;
			bestPlayMove = move;
		}
	}

	return bestPlayMove ?? drawMove;
}
