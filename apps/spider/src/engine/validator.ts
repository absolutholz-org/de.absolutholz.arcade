import { flipCard } from '@arcade/lib-cards/deck';
import {
	type FrenchCard,
	type FrenchSuit,
	isRankStep,
	isSameFrenchSuit,
	isValidFrenchRun,
} from '@arcade/lib-cards/french';
import {
	DEAL_BATCH_SIZE,
	SET_LENGTH,
	type SpiderBoardState,
	type SpiderMove,
	TABLEAU_COUNT,
	TOTAL_COMPLETED_SETS,
} from './types';

export type MoveValidationResult =
	| { readonly valid: true }
	| {
			readonly valid: false;
			readonly reason:
				| 'empty-stock'
				| 'empty-column-blocks-deal'
				| 'invalid-source'
				| 'invalid-target'
				| 'same-pile'
				| 'card-face-down'
				| 'invalid-run'
				| 'invalid-tableau-placement';
	  };

export interface ValidationOptions {
	/** When true (default), dealing a new row from stock requires all 10 tableau columns to be non-empty. */
	readonly requireNonEmptyToDeal?: boolean;
}

/**
 * Returns true when all 8 same-suit K->A sequences (104 cards) have been cleared.
 */
export function isWon(board: SpiderBoardState): boolean {
	return board.completedSets >= TOTAL_COMPLETED_SETS;
}

/**
 * Returns the number of full 10-card stock deals remaining (0..5).
 */
export function getRemainingDeals(board: SpiderBoardState): number {
	return Math.floor(board.stock.length / DEAL_BATCH_SIZE);
}

/**
 * Returns true when at least one of the 10 tableau columns is currently empty.
 */
export function hasEmptyTableauColumn(board: SpiderBoardState): boolean {
	return board.tableau.some((column) => column.length === 0);
}

/**
 * Returns true when dealing a new row of 10 cards from stock is currently legal.
 */
export function canDealRow(board: SpiderBoardState, options: ValidationOptions = {}): boolean {
	if (board.stock.length === 0) {
		return false;
	}
	const requireNonEmpty = options.requireNonEmptyToDeal ?? true;
	if (requireNonEmpty && hasEmptyTableauColumn(board)) {
		return false;
	}
	return true;
}

/**
 * Checks whether `movingLeadCard` can legally land on `targetColumn`.
 * - Empty tableau columns accept any card or valid same-suit run.
 * - Non-empty columns require a face-up bottom card of `rank + 1`, regardless of suit.
 */
export function canPlaceOnTableau(movingLeadCard: FrenchCard, targetColumn: readonly FrenchCard[]): boolean {
	if (targetColumn.length === 0) {
		return true;
	}
	const targetBottom = targetColumn[targetColumn.length - 1] as FrenchCard;
	if (!targetBottom.faceUp) {
		return false;
	}
	return isRankStep(movingLeadCard.rank, targetBottom.rank, 1, false);
}

/**
 * Checks whether `column[startIndex..]` is a face-up, same-suit descending contiguous suffix.
 */
export function isMovableTableauSuffix(column: readonly FrenchCard[], startIndex: number): boolean {
	if (!Number.isInteger(startIndex) || startIndex < 0 || startIndex >= column.length) {
		return false;
	}
	const slice = column.slice(startIndex);
	for (const card of slice) {
		if (!card.faceUp) {
			return false;
		}
	}
	return isValidFrenchRun(slice, 'same-suit');
}

/**
 * Returns the smallest index `i` such that `column[i..]` is face-up and forms a valid
 * same-suit descending run. Returns `-1` when the column is empty or its bottom card is face-down.
 */
export function getMovableRunStartIndex(column: readonly FrenchCard[]): number {
	if (column.length === 0) {
		return -1;
	}
	const bottom = column[column.length - 1] as FrenchCard;
	if (!bottom.faceUp) {
		return -1;
	}
	let start = column.length - 1;
	while (start > 0) {
		const upper = column[start - 1] as FrenchCard;
		const lower = column[start] as FrenchCard;
		if (!upper.faceUp || !isSameFrenchSuit(upper, lower) || !isRankStep(lower.rank, upper.rank, 1, false)) {
			break;
		}
		start -= 1;
	}
	return start;
}

function isValidTableauCol(index: number): boolean {
	return Number.isInteger(index) && index >= 0 && index < TABLEAU_COUNT;
}

/**
 * Validates any Spider move against stock availability, empty-column deal blocking,
 * same-suit-only run pickup, and any-suit rank+1 drop rules.
 */
export function validateMove(
	board: SpiderBoardState,
	move: SpiderMove,
	options: ValidationOptions = {},
): MoveValidationResult {
	switch (move.type) {
		case 'deal-row': {
			if (board.stock.length === 0) {
				return { valid: false, reason: 'empty-stock' };
			}
			const requireNonEmpty = options.requireNonEmptyToDeal ?? true;
			if (requireNonEmpty && hasEmptyTableauColumn(board)) {
				return { valid: false, reason: 'empty-column-blocks-deal' };
			}
			return { valid: true };
		}

		case 'tableau-to-tableau': {
			if (!isValidTableauCol(move.fromCol)) {
				return { valid: false, reason: 'invalid-source' };
			}
			if (!isValidTableauCol(move.toCol)) {
				return { valid: false, reason: 'invalid-target' };
			}
			if (move.fromCol === move.toCol) {
				return { valid: false, reason: 'same-pile' };
			}
			const sourceCol = board.tableau[move.fromCol] as readonly FrenchCard[];
			if (!Number.isInteger(move.cardIndex) || move.cardIndex < 0 || move.cardIndex >= sourceCol.length) {
				return { valid: false, reason: 'invalid-source' };
			}
			const movingCards = sourceCol.slice(move.cardIndex);
			for (const card of movingCards) {
				if (!card.faceUp) {
					return { valid: false, reason: 'card-face-down' };
				}
			}
			if (!isValidFrenchRun(movingCards, 'same-suit')) {
				return { valid: false, reason: 'invalid-run' };
			}
			const leadCard = movingCards[0] as FrenchCard;
			const targetCol = board.tableau[move.toCol] as readonly FrenchCard[];
			if (!canPlaceOnTableau(leadCard, targetCol)) {
				return { valid: false, reason: 'invalid-tableau-placement' };
			}
			return { valid: true };
		}
	}
}

/**
 * Boolean shorthand for `validateMove(board, move, options).valid`.
 */
export function isLegalMove(board: SpiderBoardState, move: SpiderMove, options: ValidationOptions = {}): boolean {
	return validateMove(board, move, options).valid;
}

/**
 * Automatically flips the newly exposed bottom card of `column` face-up when it is face-down.
 */
function flipExposedBottomCard(column: FrenchCard[]): void {
	if (column.length === 0) {
		return;
	}
	const lastIndex = column.length - 1;
	const bottomCard = column[lastIndex] as FrenchCard;
	if (!bottomCard.faceUp) {
		column[lastIndex] = flipCard(bottomCard, true);
	}
}

/**
 * Checks whether the bottom 13 cards of `column` form a face-up, same-suit K->A sequence.
 */
function hasCompletedSetAtBottom(column: readonly FrenchCard[]): boolean {
	if (column.length < SET_LENGTH) {
		return false;
	}
	const tail = column.slice(column.length - SET_LENGTH);
	const first = tail[0] as FrenchCard;
	const last = tail[SET_LENGTH - 1] as FrenchCard;
	if (first.rank !== 13 || last.rank !== 1) {
		return false;
	}
	for (const card of tail) {
		if (!card.faceUp) {
			return false;
		}
	}
	return isValidFrenchRun(tail, 'same-suit');
}

/**
 * Extracts any complete same-suit K->A sequences from the bottom of `column`,
 * appends their suits to `extractedSuits`, and flips any newly exposed face-down card beneath.
 */
function extractCompletedSetsFromColumn(column: FrenchCard[], extractedSuits: FrenchSuit[]): void {
	while (hasCompletedSetAtBottom(column)) {
		const kingCard = column[column.length - SET_LENGTH] as FrenchCard;
		column.splice(column.length - SET_LENGTH, SET_LENGTH);
		extractedSuits.push(kingCard.suit);
		flipExposedBottomCard(column);
	}
}

/**
 * Pure immutable transition applying a validated Spider move to `board`.
 * - Automatically extracts completed same-suit K->A (13-card) sequences into `completedSets`.
 * - Automatically flips any newly exposed face-down tableau card face-up.
 * Throws if the move is illegal.
 */
export function applyMove(
	board: SpiderBoardState,
	move: SpiderMove,
	options: ValidationOptions = {},
): SpiderBoardState {
	const check = validateMove(board, move, options);
	if (!check.valid) {
		throw new Error(`Illegal Spider move (${move.type}): ${check.reason}`);
	}

	const nextStock = [...board.stock];
	const nextTableau = board.tableau.map((col) => [...col]);
	const extractedSuits: FrenchSuit[] = [];

	switch (move.type) {
		case 'deal-row': {
			for (let colIndex = 0; colIndex < TABLEAU_COUNT; colIndex += 1) {
				if (nextStock.length === 0) {
					break;
				}
				const dealtCard = nextStock.pop() as FrenchCard;
				const column = nextTableau[colIndex] as FrenchCard[];
				column.push(flipCard(dealtCard, true));
				extractCompletedSetsFromColumn(column, extractedSuits);
			}
			break;
		}

		case 'tableau-to-tableau': {
			const sourceCol = nextTableau[move.fromCol] as FrenchCard[];
			const targetCol = nextTableau[move.toCol] as FrenchCard[];
			const movedCards = sourceCol.splice(move.cardIndex);
			targetCol.push(...movedCards);
			flipExposedBottomCard(sourceCol);
			extractCompletedSetsFromColumn(targetCol, extractedSuits);
			break;
		}
	}

	return {
		stock: nextStock,
		tableau: nextTableau,
		completedSets: board.completedSets + extractedSuits.length,
		completedSuits: extractedSuits.length > 0 ? [...board.completedSuits, ...extractedSuits] : board.completedSuits,
		suitCount: board.suitCount,
	};
}

/**
 * Enumerates all legal moves from the current board state.
 */
export function getLegalMoves(board: SpiderBoardState, options: ValidationOptions = {}): SpiderMove[] {
	if (isWon(board)) {
		return [];
	}

	const moves: SpiderMove[] = [];

	for (let fromCol = 0; fromCol < TABLEAU_COUNT; fromCol += 1) {
		const sourceCol = board.tableau[fromCol] as readonly FrenchCard[];
		const runStart = getMovableRunStartIndex(sourceCol);
		if (runStart === -1) {
			continue;
		}

		for (let toCol = 0; toCol < TABLEAU_COUNT; toCol += 1) {
			if (toCol === fromCol) {
				continue;
			}
			const targetCol = board.tableau[toCol] as readonly FrenchCard[];
			for (let cardIndex = runStart; cardIndex < sourceCol.length; cardIndex += 1) {
				const leadCard = sourceCol[cardIndex] as FrenchCard;
				if (canPlaceOnTableau(leadCard, targetCol)) {
					moves.push({
						type: 'tableau-to-tableau',
						fromCol,
						cardIndex,
						toCol,
					});
				}
			}
		}
	}

	if (canDealRow(board, options)) {
		moves.push({ type: 'deal-row' });
	}

	return moves;
}

/**
 * Deadlock detection: returns true if at least one legal move exists on `board`.
 * Consistent with `getLegalMoves(board, options).length > 0` when `!isWon(board)`.
 */
export function hasAnyLegalMove(board: SpiderBoardState, options: ValidationOptions = {}): boolean {
	if (isWon(board)) {
		return false;
	}

	if (canDealRow(board, options)) {
		return true;
	}

	for (let fromCol = 0; fromCol < TABLEAU_COUNT; fromCol += 1) {
		const sourceCol = board.tableau[fromCol] as readonly FrenchCard[];
		const runStart = getMovableRunStartIndex(sourceCol);
		if (runStart === -1) {
			continue;
		}

		for (let toCol = 0; toCol < TABLEAU_COUNT; toCol += 1) {
			if (toCol === fromCol) {
				continue;
			}
			const targetCol = board.tableau[toCol] as readonly FrenchCard[];
			for (let cardIndex = runStart; cardIndex < sourceCol.length; cardIndex += 1) {
				if (canPlaceOnTableau(sourceCol[cardIndex] as FrenchCard, targetCol)) {
					return true;
				}
			}
		}
	}

	return false;
}

/**
 * Scores a legal tableau-to-tableau move for hint selection and deal grading.
 * Higher scores represent more constructive Spider plays (completing sets, building same-suit runs,
 * revealing face-down cards, opening empty columns) while penalizing pointless shuffles.
 */
export function scoreTableauMove(
	board: SpiderBoardState,
	move: Extract<SpiderMove, { readonly type: 'tableau-to-tableau' }>,
): number {
	const sourceCol = board.tableau[move.fromCol] as readonly FrenchCard[];
	const targetCol = board.tableau[move.toCol] as readonly FrenchCard[];
	const leadCard = sourceCol[move.cardIndex] as FrenchCard;
	const movedCount = sourceCol.length - move.cardIndex;
	const parentCard = move.cardIndex > 0 ? (sourceCol[move.cardIndex - 1] as FrenchCard) : null;

	const splitsSameSuitRun =
		Boolean(parentCard?.faceUp) &&
		parentCard !== null &&
		isSameFrenchSuit(parentCard, leadCard) &&
		isRankStep(leadCard.rank, parentCard.rank, 1, false);

	const leavesSameSuitParent = splitsSameSuitRun;
	const revealsFaceDown = parentCard !== null && !parentCard.faceUp;
	const emptiesColumn = move.cardIndex === 0;

	// Moving an entire column onto an empty column is a pure no-op
	if (emptiesColumn && targetCol.length === 0) {
		return -1_000;
	}

	// Check whether this move completes a K->A sequence
	const targetBottom = targetCol.length > 0 ? (targetCol[targetCol.length - 1] as FrenchCard) : null;
	const isSameSuitBuild = targetBottom !== null && isSameFrenchSuit(targetBottom, leadCard);

	// Check if moving onto an identical-suit/rank relationship (moving off a same-suit parent onto an off-suit target)
	if (leavesSameSuitParent && !isSameSuitBuild) {
		return -200;
	}

	// Compute projected run length on target to detect K->A completion
	let score = 0;
	if (isSameSuitBuild) {
		const targetRunStart = getMovableRunStartIndex(targetCol);
		const targetRunLength = targetRunStart === -1 ? 0 : targetCol.length - targetRunStart;
		const combinedLength = targetRunLength + movedCount;
		if (combinedLength >= SET_LENGTH && (sourceCol[sourceCol.length - 1] as FrenchCard).rank === 1) {
			score += 10_000;
		}
		score += 120 + movedCount * 6;
		// Bonus for merging into a longer same-suit run when currently sitting on an off-suit parent
		if (parentCard === null || !parentCard.faceUp || !isSameFrenchSuit(parentCard, leadCard)) {
			score += 40;
		}
	} else if (targetCol.length === 0) {
		// Moving a partial column into an empty slot is useful when it reveals a face-down card or frees a buried run
		score += revealsFaceDown ? 90 : 25;
		if (leadCard.rank === 13) {
			score += 20;
		}
	} else {
		// Off-suit rank+1 build
		score += 15;
		// Avoid shuffling a card from one off-suit parent to another unless it exposes a face-down card or empties a column
		if (parentCard?.faceUp && isRankStep(leadCard.rank, parentCard.rank, 1, false) && !revealsFaceDown) {
			score -= 60;
		}
	}

	if (revealsFaceDown) {
		score += 80;
	}
	if (emptiesColumn && targetCol.length > 0) {
		score += 70;
	}
	if (splitsSameSuitRun) {
		score -= 100;
	}

	return score;
}

/**
 * Returns a recommended legal hint move for the current board, or `null` when won or deadlocked.
 * Prefers constructive tableau moves (completing K->A sets, same-suit builds, revealing face-down cards)
 * before suggesting `deal-row`, and falls back to any legal move if only low-value moves exist.
 */
export function findHintMove(board: SpiderBoardState, options: ValidationOptions = {}): SpiderMove | null {
	const moves = getLegalMoves(board, options);
	if (moves.length === 0) {
		return null;
	}

	let bestTableauMove: SpiderMove | null = null;
	let bestScore = Number.NEGATIVE_INFINITY;
	let dealMove: SpiderMove | null = null;

	for (const move of moves) {
		if (move.type === 'deal-row') {
			dealMove = move;
			continue;
		}
		const score = scoreTableauMove(board, move);
		if (score > bestScore) {
			bestScore = score;
			bestTableauMove = move;
		}
	}

	// If we have a constructive tableau move, suggest it
	if (bestTableauMove && bestScore > 0) {
		return bestTableauMove;
	}

	// Otherwise, deal a new row if legal before falling back to low-value shuffles
	if (dealMove) {
		return dealMove;
	}

	return bestTableauMove;
}
