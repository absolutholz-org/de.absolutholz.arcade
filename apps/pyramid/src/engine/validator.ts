import { flipCard } from '@arcade/lib-cards/deck';
import type { FrenchCard } from '@arcade/lib-cards/french';
import {
	KING_RANK,
	PYRAMID_CARD_COUNT,
	PYRAMID_ROWS,
	type PyramidBoardState,
	type PyramidCard,
	type PyramidCardLocation,
	type PyramidMove,
	TARGET_PAIR_SUM,
} from './types';

export type MoveValidationResult =
	| { readonly valid: true }
	| {
			readonly valid: false;
			readonly reason:
				| 'empty-stock'
				| 'stock-not-empty'
				| 'empty-waste'
				| 'pass-limit-reached'
				| 'stock-pairing-disabled'
				| 'invalid-pyramid-index'
				| 'card-already-removed'
				| 'card-covered'
				| 'same-card'
				| 'not-a-king'
				| 'pair-sum-not-13';
	  };

const PYRAMID_CARD_POINTS = 10;
const NON_PYRAMID_CLEAR_POINTS = 5;
const ROW_CLEAR_BONUS_STEP = 25;
const WIN_BONUS_POINTS = 500;

/**
 * Returns the Pyramid Solitaire numeric value for a French card:
 * Ace = 1, 2–10 = face value, Jack = 11, Queen = 12, King = 13.
 */
export function getCardValue(card: Pick<FrenchCard, 'rank'>): number {
	return card.rank;
}

/**
 * Returns true when `card` is a King (value 13) and can be removed alone.
 */
export function isKing(card: Pick<FrenchCard, 'rank'>): boolean {
	return getCardValue(card) === KING_RANK;
}

/**
 * Returns true when two cards sum to 13 (Q+A, J+2, 10+3, 9+4, 8+5, 7+6).
 */
export function canPairSumTo13(cardA: Pick<FrenchCard, 'rank'>, cardB: Pick<FrenchCard, 'rank'>): boolean {
	return getCardValue(cardA) + getCardValue(cardB) === TARGET_PAIR_SUM;
}

/**
 * Returns true when the pyramid card at `index` is not removed and both child cards
 * directly covering it (`row + 1, col` and `row + 1, col + 1`) are removed.
 * Bottom row (row 6) cards have `coveredBy === null` and are always exposed while unremoved.
 */
export function isExposed(board: PyramidBoardState, index: number): boolean {
	if (!Number.isInteger(index) || index < 0 || index >= board.pyramid.length) {
		return false;
	}

	const card = board.pyramid[index] as PyramidCard;
	if (card.removed) {
		return false;
	}

	if (card.coveredBy === null) {
		return true;
	}

	const [leftChildIndex, rightChildIndex] = card.coveredBy;
	const leftChild = board.pyramid[leftChildIndex];
	const rightChild = board.pyramid[rightChildIndex];
	return Boolean(leftChild?.removed && rightChild?.removed);
}

/**
 * Returns true when all 28 pyramid cards have been removed.
 */
export function checkWin(board: PyramidBoardState): boolean {
	return board.pyramid.length === PYRAMID_CARD_COUNT && board.pyramid.every((card) => card.removed);
}

/**
 * Returns true when at least one card remains in the stock to draw.
 */
export function canDrawStock(board: PyramidBoardState): boolean {
	return board.stock.length > 0;
}

/**
 * Returns true when the stock is empty, the waste has cards, and stock recycles remain.
 */
export function canRecycleStock(board: PyramidBoardState): boolean {
	if (board.stock.length > 0 || board.waste.length === 0) {
		return false;
	}
	return board.passesRemaining === null || board.passesRemaining > 0;
}

function isSameLocation(first: PyramidCardLocation, second: PyramidCardLocation): boolean {
	if (first.zone !== second.zone) {
		return false;
	}
	if (first.zone === 'pyramid' && second.zone === 'pyramid') {
		return first.index === second.index;
	}
	return true;
}

type ResolvedLocation =
	| { readonly ok: true; readonly card: FrenchCard }
	| {
			readonly ok: false;
			readonly reason:
				| 'empty-stock'
				| 'empty-waste'
				| 'stock-pairing-disabled'
				| 'invalid-pyramid-index'
				| 'card-already-removed'
				| 'card-covered';
	  };

function resolveAccessibleCard(board: PyramidBoardState, location: PyramidCardLocation): ResolvedLocation {
	switch (location.zone) {
		case 'pyramid': {
			if (!Number.isInteger(location.index) || location.index < 0 || location.index >= board.pyramid.length) {
				return { ok: false, reason: 'invalid-pyramid-index' };
			}
			const card = board.pyramid[location.index] as PyramidCard;
			if (card.removed) {
				return { ok: false, reason: 'card-already-removed' };
			}
			if (!isExposed(board, location.index)) {
				return { ok: false, reason: 'card-covered' };
			}
			return { ok: true, card };
		}
		case 'waste': {
			const topWaste = board.waste[board.waste.length - 1];
			if (!topWaste) {
				return { ok: false, reason: 'empty-waste' };
			}
			return { ok: true, card: topWaste };
		}
		case 'stock': {
			if (!board.settings.allowStockPairing) {
				return { ok: false, reason: 'stock-pairing-disabled' };
			}
			const topStock = board.stock[board.stock.length - 1];
			if (!topStock) {
				return { ok: false, reason: 'empty-stock' };
			}
			return { ok: true, card: topStock };
		}
	}
}

/**
 * Validates whether `move` is legal on `board` without mutating state.
 */
export function validateMove(board: PyramidBoardState, move: PyramidMove): MoveValidationResult {
	switch (move.type) {
		case 'draw-stock':
			return board.stock.length > 0 ? { valid: true } : { valid: false, reason: 'empty-stock' };

		case 'recycle-stock':
			if (board.stock.length > 0) {
				return { valid: false, reason: 'stock-not-empty' };
			}
			if (board.waste.length === 0) {
				return { valid: false, reason: 'empty-waste' };
			}
			if (board.passesRemaining !== null && board.passesRemaining <= 0) {
				return { valid: false, reason: 'pass-limit-reached' };
			}
			return { valid: true };

		case 'remove-king': {
			const resolved = resolveAccessibleCard(board, move.source);
			if (!resolved.ok) {
				return { valid: false, reason: resolved.reason };
			}
			return isKing(resolved.card) ? { valid: true } : { valid: false, reason: 'not-a-king' };
		}

		case 'remove-pair': {
			if (isSameLocation(move.first, move.second)) {
				return { valid: false, reason: 'same-card' };
			}
			const firstResolved = resolveAccessibleCard(board, move.first);
			if (!firstResolved.ok) {
				return { valid: false, reason: firstResolved.reason };
			}
			const secondResolved = resolveAccessibleCard(board, move.second);
			if (!secondResolved.ok) {
				return { valid: false, reason: secondResolved.reason };
			}
			return canPairSumTo13(firstResolved.card, secondResolved.card)
				? { valid: true }
				: { valid: false, reason: 'pair-sum-not-13' };
		}
	}
}

/**
 * Returns all legal moves available from `board` (Kings, sum-to-13 pairs, stock draw, and stock recycle).
 * Returns an empty array once the pyramid has been cleared.
 */
export function getLegalMoves(board: PyramidBoardState): PyramidMove[] {
	if (checkWin(board)) {
		return [];
	}

	const moves: PyramidMove[] = [];
	const exposedIndices: number[] = [];

	for (let index = 0; index < board.pyramid.length; index += 1) {
		if (isExposed(board, index)) {
			exposedIndices.push(index);
		}
	}

	const topWaste = board.waste[board.waste.length - 1];
	const topStock = board.settings.allowStockPairing ? board.stock[board.stock.length - 1] : undefined;

	// 1. Single-card King removals
	for (const index of exposedIndices) {
		const card = board.pyramid[index] as PyramidCard;
		if (isKing(card)) {
			moves.push({ type: 'remove-king', source: { zone: 'pyramid', index } });
		}
	}
	if (topWaste && isKing(topWaste)) {
		moves.push({ type: 'remove-king', source: { zone: 'waste' } });
	}
	if (topStock && isKing(topStock)) {
		moves.push({ type: 'remove-king', source: { zone: 'stock' } });
	}

	// 2. Pyramid + Pyramid pairs
	for (let i = 0; i < exposedIndices.length; i += 1) {
		const firstIndex = exposedIndices[i] as number;
		const firstCard = board.pyramid[firstIndex] as PyramidCard;
		for (let j = i + 1; j < exposedIndices.length; j += 1) {
			const secondIndex = exposedIndices[j] as number;
			const secondCard = board.pyramid[secondIndex] as PyramidCard;
			if (canPairSumTo13(firstCard, secondCard)) {
				moves.push({
					type: 'remove-pair',
					first: { zone: 'pyramid', index: firstIndex },
					second: { zone: 'pyramid', index: secondIndex },
				});
			}
		}
	}

	// 3. Pyramid + Waste pairs
	if (topWaste) {
		for (const index of exposedIndices) {
			const pyramidCard = board.pyramid[index] as PyramidCard;
			if (canPairSumTo13(pyramidCard, topWaste)) {
				moves.push({
					type: 'remove-pair',
					first: { zone: 'pyramid', index },
					second: { zone: 'waste' },
				});
			}
		}
	}

	// 4. Optional top-stock pairs (Pyramid + Stock, Waste + Stock)
	if (topStock) {
		for (const index of exposedIndices) {
			const pyramidCard = board.pyramid[index] as PyramidCard;
			if (canPairSumTo13(pyramidCard, topStock)) {
				moves.push({
					type: 'remove-pair',
					first: { zone: 'pyramid', index },
					second: { zone: 'stock' },
				});
			}
		}
		if (topWaste && canPairSumTo13(topWaste, topStock)) {
			moves.push({
				type: 'remove-pair',
				first: { zone: 'waste' },
				second: { zone: 'stock' },
			});
		}
	}

	// 5. Stock draw or recycle
	if (canDrawStock(board)) {
		moves.push({ type: 'draw-stock' });
	} else if (canRecycleStock(board)) {
		moves.push({ type: 'recycle-stock' });
	}

	return moves;
}

/**
 * Returns true when at least one legal move exists (including drawing or recycling the stock).
 */
export function hasAnyLegalMove(board: PyramidBoardState): boolean {
	return getLegalMoves(board).length > 0;
}

function isRowCleared(pyramid: readonly PyramidCard[], row: number): boolean {
	const rowStart = (row * (row + 1)) / 2;
	const rowEnd = rowStart + row + 1;
	for (let index = rowStart; index < rowEnd; index += 1) {
		if (!pyramid[index]?.removed) {
			return false;
		}
	}
	return true;
}

function calculateRowClearBonus(
	previousPyramid: readonly PyramidCard[],
	nextPyramid: readonly PyramidCard[],
	affectedRows: ReadonlySet<number>,
): number {
	let bonus = 0;
	for (const row of affectedRows) {
		if (!isRowCleared(previousPyramid, row) && isRowCleared(nextPyramid, row)) {
			bonus += (PYRAMID_ROWS - row) * ROW_CLEAR_BONUS_STEP;
		}
	}
	return bonus;
}

/**
 * Applies a validated `PyramidMove` immutably, returning the updated board state
 * with updated `removedCount`, `passesRemaining`, `moveCount`, `score`, and `status`.
 */
export function applyMove(board: PyramidBoardState, move: PyramidMove): PyramidBoardState {
	const validation = validateMove(board, move);
	if (!validation.valid) {
		throw new Error(`Invalid Pyramid move (${move.type}): ${validation.reason}`);
	}

	let nextPyramid = board.pyramid;
	let nextStock = board.stock;
	let nextWaste = board.waste;
	let nextRemovedCount = board.removedCount;
	let nextPassesRemaining = board.passesRemaining;
	let pointsDelta = 0;

	switch (move.type) {
		case 'draw-stock': {
			const drawnCard = flipCard(board.stock[board.stock.length - 1] as FrenchCard, true);
			nextStock = board.stock.slice(0, -1);
			nextWaste = [...board.waste, drawnCard];
			break;
		}

		case 'recycle-stock': {
			// Reverse waste back into stock face-down so the original draw order is preserved on the next pass.
			nextStock = [...board.waste].reverse().map((card) => flipCard(card, false));
			nextWaste = [];
			nextPassesRemaining = board.passesRemaining === null ? null : board.passesRemaining - 1;
			break;
		}

		case 'remove-king': {
			const affectedRows = new Set<number>();
			if (move.source.zone === 'pyramid') {
				const targetIndex = move.source.index;
				const mutablePyramid = [...board.pyramid];
				const targetCard = mutablePyramid[targetIndex] as PyramidCard;
				mutablePyramid[targetIndex] = { ...targetCard, removed: true };
				nextPyramid = mutablePyramid;
				nextRemovedCount += 1;
				pointsDelta += PYRAMID_CARD_POINTS;
				affectedRows.add(targetCard.row);
			} else if (move.source.zone === 'waste') {
				nextWaste = board.waste.slice(0, -1);
				pointsDelta += NON_PYRAMID_CLEAR_POINTS;
			} else {
				nextStock = board.stock.slice(0, -1);
				pointsDelta += NON_PYRAMID_CLEAR_POINTS;
			}

			pointsDelta += calculateRowClearBonus(board.pyramid, nextPyramid, affectedRows);
			break;
		}

		case 'remove-pair': {
			const locations = [move.first, move.second] as const;
			const mutablePyramid = [...board.pyramid];
			const affectedRows = new Set<number>();
			let pyramidMutated = false;
			let pyramidCardsRemoved = 0;

			for (const location of locations) {
				if (location.zone === 'pyramid') {
					const targetCard = mutablePyramid[location.index] as PyramidCard;
					mutablePyramid[location.index] = { ...targetCard, removed: true };
					pyramidMutated = true;
					pyramidCardsRemoved += 1;
					affectedRows.add(targetCard.row);
				} else if (location.zone === 'waste') {
					nextWaste = nextWaste.slice(0, -1);
				} else {
					nextStock = nextStock.slice(0, -1);
				}
			}

			if (pyramidMutated) {
				nextPyramid = mutablePyramid;
				nextRemovedCount += pyramidCardsRemoved;
				pointsDelta += pyramidCardsRemoved * PYRAMID_CARD_POINTS;
				pointsDelta += calculateRowClearBonus(board.pyramid, nextPyramid, affectedRows);
			} else {
				pointsDelta += NON_PYRAMID_CLEAR_POINTS;
			}
			break;
		}
	}

	const candidateBoard: PyramidBoardState = {
		pyramid: nextPyramid,
		stock: nextStock,
		waste: nextWaste,
		removedCount: nextRemovedCount,
		passesRemaining: nextPassesRemaining,
		moveCount: board.moveCount + 1,
		score: board.score + pointsDelta,
		status: 'playing',
		settings: board.settings,
	};

	const won = checkWin(candidateBoard);
	if (won) {
		return {
			...candidateBoard,
			score: candidateBoard.score + WIN_BONUS_POINTS,
			status: 'won',
		};
	}

	return {
		...candidateBoard,
		status: hasAnyLegalMove(candidateBoard) ? 'playing' : 'deadlock',
	};
}
