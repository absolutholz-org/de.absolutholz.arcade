import { flipCard } from '@arcade/lib-cards/deck';
import {
	FRENCH_SUITS,
	type FrenchCard,
	type FrenchSuit,
	getFrenchSuitColor,
	isAlternatingFrenchColor,
	isRankStep,
	isValidFrenchRun,
} from '@arcade/lib-cards/french';
import { type Foundations, type KlondikeBoardState, type KlondikeMove, TABLEAU_COUNT, TOTAL_CARDS } from './types';

export type MoveValidationResult =
	| { readonly valid: true }
	| {
			readonly valid: false;
			readonly reason:
				| 'empty-stock'
				| 'stock-not-empty'
				| 'empty-waste'
				| 'pass-limit-reached'
				| 'invalid-source'
				| 'invalid-target'
				| 'same-pile'
				| 'card-face-down'
				| 'invalid-run'
				| 'king-only-empty-column'
				| 'invalid-tableau-placement'
				| 'invalid-foundation-placement';
	  };

/**
 * Returns the top rank currently on a suit's foundation (0 when empty, 1..13 otherwise).
 */
export function getFoundationTopRank(foundations: Foundations, suit: FrenchSuit): number {
	const pile = foundations[suit];
	return pile.length > 0 ? (pile[pile.length - 1]?.rank ?? 0) : 0;
}

/**
 * Returns total cards placed across all 4 suit foundations.
 */
export function getTotalFoundationCards(foundations: Foundations): number {
	let total = 0;
	for (const suit of FRENCH_SUITS) {
		total += foundations[suit].length;
	}
	return total;
}

/**
 * Returns true when all 52 cards have reached the foundations.
 */
export function isWon(board: KlondikeBoardState): boolean {
	return getTotalFoundationCards(board.foundations) === TOTAL_CARDS;
}

/**
 * Checks whether a single card can legally be placed on a foundation pile.
 */
export function canPlaceOnFoundation(
	card: FrenchCard,
	foundations: Foundations,
	targetSuit: FrenchSuit = card.suit,
): boolean {
	if (card.suit !== targetSuit) {
		return false;
	}
	return card.rank === getFoundationTopRank(foundations, card.suit) + 1;
}

/**
 * Checks whether `movingLeadCard` can legally land on `targetColumn`.
 * Empty tableau columns accept ONLY Kings (`rank === 13`); non-empty columns require
 * a face-up bottom card of opposite color and one rank higher.
 */
export function canPlaceOnTableau(movingLeadCard: FrenchCard, targetColumn: readonly FrenchCard[]): boolean {
	if (targetColumn.length === 0) {
		return movingLeadCard.rank === 13;
	}
	const targetBottom = targetColumn[targetColumn.length - 1] as FrenchCard;
	if (!targetBottom.faceUp) {
		return false;
	}
	return isAlternatingFrenchColor(targetBottom, movingLeadCard) && isRankStep(movingLeadCard.rank, targetBottom.rank);
}

/**
 * Checks whether `column[startIndex..]` is a face-up, alternating-color descending run.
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
	return isValidFrenchRun(slice, 'alternating-color');
}

/**
 * Returns the smallest index `i` such that `column[i..]` is face-up and forms a valid
 * alternating-color descending run. Returns `-1` when the column is empty or its bottom card is face-down.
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
		if (!upper.faceUp || !isAlternatingFrenchColor(upper, lower) || !isRankStep(lower.rank, upper.rank)) {
			break;
		}
		start -= 1;
	}
	return start;
}

/**
 * Returns true when at least one card remains in the stock to draw.
 */
export function canDrawStock(board: KlondikeBoardState): boolean {
	return board.stock.length > 0;
}

/**
 * Returns true when the stock is empty, the waste has cards, and the pass limit has not been exhausted.
 */
export function canRecycleStock(board: KlondikeBoardState): boolean {
	if (board.stock.length > 0 || board.waste.length === 0) {
		return false;
	}
	if (board.maxStockPasses !== null && board.stockPasses >= board.maxStockPasses) {
		return false;
	}
	return true;
}

/**
 * Horne / WKR safe auto-foundation rule:
 * - Aces (1) and Twos (2) are always safe to auto-promote.
 * - Ranks >= 3 are safe only when both opposite-color foundations have reached at least `card.rank - 1`.
 */
export function isSafeAutoFoundationCard(card: FrenchCard, foundations: Foundations): boolean {
	if (!canPlaceOnFoundation(card, foundations)) {
		return false;
	}
	if (card.rank <= 2) {
		return true;
	}

	const requiredOppositeRank = card.rank - 1;
	const cardColor = getFrenchSuitColor(card.suit);

	if (cardColor === 'red') {
		return (
			getFoundationTopRank(foundations, 'spades') >= requiredOppositeRank &&
			getFoundationTopRank(foundations, 'clubs') >= requiredOppositeRank
		);
	}

	return (
		getFoundationTopRank(foundations, 'hearts') >= requiredOppositeRank &&
		getFoundationTopRank(foundations, 'diamonds') >= requiredOppositeRank
	);
}

/**
 * Finds the next exposed card (waste top or face-up tableau bottom) eligible for Horne safe auto-foundation.
 */
export function findNextSafeAutoFoundationMove(board: KlondikeBoardState): KlondikeMove | null {
	if (board.waste.length > 0) {
		const wasteTop = board.waste[board.waste.length - 1] as FrenchCard;
		if (wasteTop.faceUp && isSafeAutoFoundationCard(wasteTop, board.foundations)) {
			return {
				type: 'waste-to-foundation',
				suit: wasteTop.suit,
				isAutoFoundation: true,
			};
		}
	}

	for (let colIndex = 0; colIndex < board.tableau.length; colIndex += 1) {
		const column = board.tableau[colIndex];
		if (!column || column.length === 0) {
			continue;
		}
		const bottomCard = column[column.length - 1] as FrenchCard;
		if (bottomCard.faceUp && isSafeAutoFoundationCard(bottomCard, board.foundations)) {
			return {
				type: 'tableau-to-foundation',
				fromCol: colIndex,
				suit: bottomCard.suit,
				isAutoFoundation: true,
			};
		}
	}

	return null;
}

/**
 * Repeatedly applies Horne safe auto-foundation moves until no safe promotions remain.
 */
export function applySafeAutoFoundationSweep(board: KlondikeBoardState): {
	readonly board: KlondikeBoardState;
	readonly moves: readonly KlondikeMove[];
} {
	let current = board;
	const appliedMoves: KlondikeMove[] = [];

	while (true) {
		const safeMove = findNextSafeAutoFoundationMove(current);
		if (!safeMove) {
			break;
		}
		current = applyMove(current, safeMove);
		appliedMoves.push(safeMove);
	}

	return { board: current, moves: appliedMoves };
}

/**
 * Auto-complete readiness check:
 * Returns true when the game is not yet won, stock & waste are both empty,
 * and every card remaining on the tableau is face-up.
 */
export function isAutoCompleteReady(board: KlondikeBoardState): boolean {
	if (isWon(board)) {
		return false;
	}
	if (board.stock.length > 0 || board.waste.length > 0) {
		return false;
	}
	for (const column of board.tableau) {
		for (const card of column) {
			if (!card.faceUp) {
				return false;
			}
		}
	}
	return true;
}

/**
 * Picks the next exposed card (lowest rank first) that can be promoted directly to its foundation.
 * Used during rapid auto-complete sweeps.
 */
export function findNextAutoCompleteMove(board: KlondikeBoardState): KlondikeMove | null {
	let bestMove: KlondikeMove | null = null;
	let bestRank = Number.POSITIVE_INFINITY;

	if (board.waste.length > 0) {
		const wasteTop = board.waste[board.waste.length - 1] as FrenchCard;
		if (wasteTop.faceUp && canPlaceOnFoundation(wasteTop, board.foundations) && wasteTop.rank < bestRank) {
			bestRank = wasteTop.rank;
			bestMove = {
				type: 'waste-to-foundation',
				suit: wasteTop.suit,
				isAutoFoundation: true,
			};
		}
	}

	for (let colIndex = 0; colIndex < board.tableau.length; colIndex += 1) {
		const column = board.tableau[colIndex];
		if (!column || column.length === 0) {
			continue;
		}
		const bottomCard = column[column.length - 1] as FrenchCard;
		if (bottomCard.faceUp && canPlaceOnFoundation(bottomCard, board.foundations) && bottomCard.rank < bestRank) {
			bestRank = bottomCard.rank;
			bestMove = {
				type: 'tableau-to-foundation',
				fromCol: colIndex,
				suit: bottomCard.suit,
				isAutoFoundation: true,
			};
		}
	}

	return bestMove;
}

function isValidTableauCol(index: number): boolean {
	return Number.isInteger(index) && index >= 0 && index < TABLEAU_COUNT;
}

function validateTableauDestination(leadCard: FrenchCard, targetColumn: readonly FrenchCard[]): MoveValidationResult {
	if (targetColumn.length === 0) {
		return leadCard.rank === 13 ? { valid: true } : { valid: false, reason: 'king-only-empty-column' };
	}
	return canPlaceOnTableau(leadCard, targetColumn)
		? { valid: true }
		: { valid: false, reason: 'invalid-tableau-placement' };
}

/**
 * Validates any Klondike move against stock/recycle limits, King-only empty columns,
 * face-up run requirements, and suit/rank building rules.
 */
export function validateMove(board: KlondikeBoardState, move: KlondikeMove): MoveValidationResult {
	switch (move.type) {
		case 'draw-stock': {
			if (board.stock.length === 0) {
				return { valid: false, reason: 'empty-stock' };
			}
			return { valid: true };
		}

		case 'recycle-stock': {
			if (board.stock.length > 0) {
				return { valid: false, reason: 'stock-not-empty' };
			}
			if (board.waste.length === 0) {
				return { valid: false, reason: 'empty-waste' };
			}
			if (board.maxStockPasses !== null && board.stockPasses >= board.maxStockPasses) {
				return { valid: false, reason: 'pass-limit-reached' };
			}
			return { valid: true };
		}

		case 'waste-to-tableau': {
			if (board.waste.length === 0) {
				return { valid: false, reason: 'empty-waste' };
			}
			if (!isValidTableauCol(move.toCol)) {
				return { valid: false, reason: 'invalid-target' };
			}
			const wasteTop = board.waste[board.waste.length - 1] as FrenchCard;
			const targetCol = board.tableau[move.toCol] as readonly FrenchCard[];
			return validateTableauDestination(wasteTop, targetCol);
		}

		case 'waste-to-foundation': {
			if (board.waste.length === 0) {
				return { valid: false, reason: 'empty-waste' };
			}
			const wasteTop = board.waste[board.waste.length - 1] as FrenchCard;
			if (!canPlaceOnFoundation(wasteTop, board.foundations, move.suit)) {
				return { valid: false, reason: 'invalid-foundation-placement' };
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
			if (!isValidFrenchRun(movingCards, 'alternating-color')) {
				return { valid: false, reason: 'invalid-run' };
			}
			const leadCard = movingCards[0] as FrenchCard;
			const targetCol = board.tableau[move.toCol] as readonly FrenchCard[];
			return validateTableauDestination(leadCard, targetCol);
		}

		case 'tableau-to-foundation': {
			if (!isValidTableauCol(move.fromCol)) {
				return { valid: false, reason: 'invalid-source' };
			}
			const sourceCol = board.tableau[move.fromCol] as readonly FrenchCard[];
			if (sourceCol.length === 0) {
				return { valid: false, reason: 'invalid-source' };
			}
			const bottomCard = sourceCol[sourceCol.length - 1] as FrenchCard;
			if (!bottomCard.faceUp) {
				return { valid: false, reason: 'card-face-down' };
			}
			if (!canPlaceOnFoundation(bottomCard, board.foundations, move.suit)) {
				return { valid: false, reason: 'invalid-foundation-placement' };
			}
			return { valid: true };
		}

		case 'foundation-to-tableau': {
			if (!isValidTableauCol(move.toCol)) {
				return { valid: false, reason: 'invalid-target' };
			}
			const foundationPile = board.foundations[move.suit];
			if (!foundationPile || foundationPile.length === 0) {
				return { valid: false, reason: 'invalid-source' };
			}
			const topCard = foundationPile[foundationPile.length - 1] as FrenchCard;
			const targetCol = board.tableau[move.toCol] as readonly FrenchCard[];
			return validateTableauDestination(topCard, targetCol);
		}
	}
}

/**
 * Boolean shorthand for `validateMove(board, move).valid`.
 */
export function isLegalMove(board: KlondikeBoardState, move: KlondikeMove): boolean {
	return validateMove(board, move).valid;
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
 * Pure immutable transition applying a validated Klondike move to `board`.
 * Automatically flips newly exposed face-down tableau cards face-up.
 * Throws if the move is illegal.
 */
export function applyMove(board: KlondikeBoardState, move: KlondikeMove): KlondikeBoardState {
	const check = validateMove(board, move);
	if (!check.valid) {
		throw new Error(`Illegal Klondike move (${move.type}): ${check.reason}`);
	}

	const nextStock = [...board.stock];
	const nextWaste = [...board.waste];
	const nextTableau = board.tableau.map((col) => [...col]);
	const nextFoundations: Record<FrenchSuit, FrenchCard[]> = {
		spades: [...board.foundations.spades],
		hearts: [...board.foundations.hearts],
		diamonds: [...board.foundations.diamonds],
		clubs: [...board.foundations.clubs],
	};
	let nextStockPasses = board.stockPasses;

	switch (move.type) {
		case 'draw-stock': {
			const count = Math.min(board.drawCount, nextStock.length);
			for (let i = 0; i < count; i += 1) {
				const drawn = nextStock.pop() as FrenchCard;
				nextWaste.push(flipCard(drawn, true));
			}
			break;
		}

		case 'recycle-stock': {
			// Turning the waste pile face-down reverses it so the earliest drawn card returns to the top of stock
			for (let i = nextWaste.length - 1; i >= 0; i -= 1) {
				nextStock.push(flipCard(nextWaste[i] as FrenchCard, false));
			}
			nextWaste.length = 0;
			nextStockPasses += 1;
			break;
		}

		case 'waste-to-tableau': {
			const card = nextWaste.pop() as FrenchCard;
			(nextTableau[move.toCol] as FrenchCard[]).push(card);
			break;
		}

		case 'waste-to-foundation': {
			const card = nextWaste.pop() as FrenchCard;
			nextFoundations[move.suit].push(card);
			break;
		}

		case 'tableau-to-tableau': {
			const sourceCol = nextTableau[move.fromCol] as FrenchCard[];
			const targetCol = nextTableau[move.toCol] as FrenchCard[];
			const movedCards = sourceCol.splice(move.cardIndex);
			targetCol.push(...movedCards);
			flipExposedBottomCard(sourceCol);
			break;
		}

		case 'tableau-to-foundation': {
			const sourceCol = nextTableau[move.fromCol] as FrenchCard[];
			const card = sourceCol.pop() as FrenchCard;
			nextFoundations[move.suit].push(card);
			flipExposedBottomCard(sourceCol);
			break;
		}

		case 'foundation-to-tableau': {
			const card = nextFoundations[move.suit].pop() as FrenchCard;
			(nextTableau[move.toCol] as FrenchCard[]).push(card);
			break;
		}
	}

	return {
		stock: nextStock,
		waste: nextWaste,
		foundations: nextFoundations,
		tableau: nextTableau,
		drawCount: board.drawCount,
		stockPasses: nextStockPasses,
		maxStockPasses: board.maxStockPasses,
	};
}

/**
 * Enumerates all legal moves from the current board state.
 */
export function getLegalMoves(board: KlondikeBoardState): KlondikeMove[] {
	const moves: KlondikeMove[] = [];

	// 1. Stock draw or recycle
	if (canDrawStock(board)) {
		moves.push({ type: 'draw-stock' });
	} else if (canRecycleStock(board)) {
		moves.push({ type: 'recycle-stock' });
	}

	// 2. Moves from waste
	if (board.waste.length > 0) {
		const wasteTop = board.waste[board.waste.length - 1] as FrenchCard;
		if (canPlaceOnFoundation(wasteTop, board.foundations)) {
			moves.push({ type: 'waste-to-foundation', suit: wasteTop.suit });
		}
		for (let toCol = 0; toCol < TABLEAU_COUNT; toCol += 1) {
			const targetCol = board.tableau[toCol] as readonly FrenchCard[];
			if (canPlaceOnTableau(wasteTop, targetCol)) {
				moves.push({ type: 'waste-to-tableau', toCol });
			}
		}
	}

	// 3. Moves from tableau
	for (let fromCol = 0; fromCol < TABLEAU_COUNT; fromCol += 1) {
		const column = board.tableau[fromCol] as readonly FrenchCard[];
		if (column.length === 0) {
			continue;
		}

		const bottomCard = column[column.length - 1] as FrenchCard;
		if (bottomCard.faceUp && canPlaceOnFoundation(bottomCard, board.foundations)) {
			moves.push({
				type: 'tableau-to-foundation',
				fromCol,
				suit: bottomCard.suit,
			});
		}

		const runStart = getMovableRunStartIndex(column);
		if (runStart === -1) {
			continue;
		}

		for (let toCol = 0; toCol < TABLEAU_COUNT; toCol += 1) {
			if (toCol === fromCol) {
				continue;
			}
			const targetCol = board.tableau[toCol] as readonly FrenchCard[];
			for (let cardIndex = runStart; cardIndex < column.length; cardIndex += 1) {
				const leadCard = column[cardIndex] as FrenchCard;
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

	// 4. Moves from foundations back to tableau
	for (const suit of FRENCH_SUITS) {
		const pile = board.foundations[suit];
		if (pile.length === 0) {
			continue;
		}
		const topCard = pile[pile.length - 1] as FrenchCard;
		for (let toCol = 0; toCol < TABLEAU_COUNT; toCol += 1) {
			const targetCol = board.tableau[toCol] as readonly FrenchCard[];
			if (canPlaceOnTableau(topCard, targetCol)) {
				moves.push({
					type: 'foundation-to-tableau',
					suit,
					toCol,
				});
			}
		}
	}

	return moves;
}

/**
 * Deadlock detection: returns true if at least one legal move exists on `board`.
 * Consistent with `getLegalMoves(board).length > 0` when `!isWon(board)`.
 */
export function hasAnyLegalMove(board: KlondikeBoardState): boolean {
	if (isWon(board)) {
		return false;
	}

	if (canDrawStock(board) || canRecycleStock(board)) {
		return true;
	}

	// Waste -> foundation or tableau
	if (board.waste.length > 0) {
		const wasteTop = board.waste[board.waste.length - 1] as FrenchCard;
		if (canPlaceOnFoundation(wasteTop, board.foundations)) {
			return true;
		}
		for (let toCol = 0; toCol < TABLEAU_COUNT; toCol += 1) {
			if (canPlaceOnTableau(wasteTop, board.tableau[toCol] as readonly FrenchCard[])) {
				return true;
			}
		}
	}

	// Tableau -> foundation or tableau
	for (let fromCol = 0; fromCol < TABLEAU_COUNT; fromCol += 1) {
		const column = board.tableau[fromCol] as readonly FrenchCard[];
		if (column.length === 0) {
			continue;
		}
		const bottomCard = column[column.length - 1] as FrenchCard;
		if (bottomCard.faceUp && canPlaceOnFoundation(bottomCard, board.foundations)) {
			return true;
		}
		const runStart = getMovableRunStartIndex(column);
		if (runStart === -1) {
			continue;
		}
		for (let toCol = 0; toCol < TABLEAU_COUNT; toCol += 1) {
			if (toCol === fromCol) {
				continue;
			}
			const targetCol = board.tableau[toCol] as readonly FrenchCard[];
			for (let cardIndex = runStart; cardIndex < column.length; cardIndex += 1) {
				if (canPlaceOnTableau(column[cardIndex] as FrenchCard, targetCol)) {
					return true;
				}
			}
		}
	}

	// Foundation -> tableau
	for (const suit of FRENCH_SUITS) {
		const pile = board.foundations[suit];
		if (pile.length === 0) {
			continue;
		}
		const topCard = pile[pile.length - 1] as FrenchCard;
		for (let toCol = 0; toCol < TABLEAU_COUNT; toCol += 1) {
			if (canPlaceOnTableau(topCard, board.tableau[toCol] as readonly FrenchCard[])) {
				return true;
			}
		}
	}

	return false;
}
