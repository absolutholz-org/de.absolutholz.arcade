import {
	FRENCH_SUITS,
	type FrenchCard,
	type FrenchSuit,
	getFrenchSuitColor,
	isAlternatingFrenchColor,
	isRankStep,
	isValidFrenchRun,
} from '@arcade/lib-cards/french';
import { CASCADE_COUNT, type Foundations, type FreeCellBoardState, type FreeCellMove, TOTAL_CARDS } from './types';

export type MoveValidationResult =
	| { readonly valid: true }
	| {
			readonly valid: false;
			readonly reason:
				| 'invalid-source'
				| 'invalid-target'
				| 'same-pile'
				| 'invalid-run'
				| 'card-count-mismatch'
				| 'target-occupied'
				| 'single-card-only'
				| 'invalid-foundation-placement'
				| 'invalid-cascade-placement'
				| 'exceeds-supermove-capacity';
			readonly requiredCapacity?: number;
			readonly availableCapacity?: number;
	  };

/**
 * Counts currently empty free cell slots.
 */
export function countEmptyFreeCells(board: FreeCellBoardState): number {
	let empty = 0;
	for (const cell of board.freeCells) {
		if (cell === null) {
			empty += 1;
		}
	}
	return empty;
}

/**
 * Counts currently occupied free cell slots.
 */
export function countOccupiedFreeCells(board: FreeCellBoardState): number {
	return board.freeCells.length - countEmptyFreeCells(board);
}

/**
 * Counts empty cascades, optionally excluding a specific cascade index
 * (used when calculating supermove capacity toward an empty destination cascade).
 */
export function countEmptyCascades(board: FreeCellBoardState, excludeIndex?: number): number {
	let empty = 0;
	for (let index = 0; index < board.cascades.length; index += 1) {
		if (index === excludeIndex) {
			continue;
		}
		if (board.cascades[index]?.length === 0) {
			empty += 1;
		}
	}
	return empty;
}

/**
 * Calculates the maximum movable substack size:
 * M = (1 + F_empty) * 2^(C_empty*)
 * where C_empty* excludes the destination cascade if that cascade is empty.
 */
export function calculateSupermoveCapacity(board: FreeCellBoardState, targetCascadeIndex?: number): number {
	const emptyFreeCells = countEmptyFreeCells(board);
	const excludeIndex =
		targetCascadeIndex !== undefined && board.cascades[targetCascadeIndex]?.length === 0
			? targetCascadeIndex
			: undefined;
	const usableEmptyCascades = countEmptyCascades(board, excludeIndex);
	return (1 + emptyFreeCells) * 2 ** usableEmptyCascades;
}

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
export function isWon(board: FreeCellBoardState): boolean {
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
 * Checks whether `movingLeadCard` can legally land on `targetCascade`.
 * Empty cascades accept any card/substack; non-empty cascades require alternating color and rank - 1.
 */
export function canPlaceOnCascade(movingLeadCard: FrenchCard, targetCascade: readonly FrenchCard[]): boolean {
	if (targetCascade.length === 0) {
		return true;
	}
	const targetBottom = targetCascade[targetCascade.length - 1] as FrenchCard;
	return isAlternatingFrenchColor(targetBottom, movingLeadCard) && isRankStep(movingLeadCard.rank, targetBottom.rank);
}

/**
 * Checks whether `cascade[startIndex..]` forms a valid alternating-color descending run.
 */
export function isMovableCascadeSuffix(cascade: readonly FrenchCard[], startIndex: number): boolean {
	if (!Number.isInteger(startIndex) || startIndex < 0 || startIndex >= cascade.length) {
		return false;
	}
	return isValidFrenchRun(cascade.slice(startIndex), 'alternating-color');
}

/**
 * Returns the smallest index `i` such that `cascade[i..]` is a valid alternating-color descending run.
 * Returns -1 when the cascade is empty.
 */
export function getMovableRunStartIndex(cascade: readonly FrenchCard[]): number {
	if (cascade.length === 0) {
		return -1;
	}
	let start = cascade.length - 1;
	while (start > 0) {
		const upper = cascade[start - 1] as FrenchCard;
		const lower = cascade[start] as FrenchCard;
		if (!isAlternatingFrenchColor(upper, lower) || !isRankStep(lower.rank, upper.rank)) {
			break;
		}
		start -= 1;
	}
	return start;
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
 * Finds the next exposed card (in free cells or cascade bottoms) eligible for Horne safe auto-foundation.
 */
export function findNextSafeAutoFoundationMove(board: FreeCellBoardState): FreeCellMove | null {
	for (let cellIndex = 0; cellIndex < board.freeCells.length; cellIndex += 1) {
		const card = board.freeCells[cellIndex];
		if (card && isSafeAutoFoundationCard(card, board.foundations)) {
			return {
				from: { zone: 'freecell', index: cellIndex },
				to: { zone: 'foundation', suit: card.suit },
				cardCount: 1,
				isAutoFoundation: true,
			};
		}
	}

	for (let colIndex = 0; colIndex < board.cascades.length; colIndex += 1) {
		const cascade = board.cascades[colIndex];
		if (!cascade || cascade.length === 0) {
			continue;
		}
		const bottomCard = cascade[cascade.length - 1] as FrenchCard;
		if (isSafeAutoFoundationCard(bottomCard, board.foundations)) {
			return {
				from: { zone: 'cascade', index: colIndex, cardIndex: cascade.length - 1 },
				to: { zone: 'foundation', suit: bottomCard.suit },
				cardCount: 1,
				isAutoFoundation: true,
			};
		}
	}

	return null;
}

/**
 * Repeatedly applies Horne safe auto-foundation moves until no safe promotions remain.
 */
export function applySafeAutoFoundationSweep(board: FreeCellBoardState): {
	readonly board: FreeCellBoardState;
	readonly moves: readonly FreeCellMove[];
} {
	let current = board;
	const appliedMoves: FreeCellMove[] = [];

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
 * Returns true when the game is not yet won and every cascade is strictly non-increasing
 * in rank from top to bottom (no lower-ranked card trapped beneath a higher-ranked card).
 */
export function isAutoCompleteReady(board: FreeCellBoardState): boolean {
	if (isWon(board)) {
		return false;
	}

	for (const cascade of board.cascades) {
		for (let i = 0; i < cascade.length - 1; i += 1) {
			const upper = cascade[i] as FrenchCard;
			const lower = cascade[i + 1] as FrenchCard;
			if (upper.rank < lower.rank) {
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
export function findNextAutoCompleteMove(board: FreeCellBoardState): FreeCellMove | null {
	let bestMove: FreeCellMove | null = null;
	let bestRank = Number.POSITIVE_INFINITY;

	for (let cellIndex = 0; cellIndex < board.freeCells.length; cellIndex += 1) {
		const card = board.freeCells[cellIndex];
		if (card && canPlaceOnFoundation(card, board.foundations) && card.rank < bestRank) {
			bestRank = card.rank;
			bestMove = {
				from: { zone: 'freecell', index: cellIndex },
				to: { zone: 'foundation', suit: card.suit },
				cardCount: 1,
				isAutoFoundation: true,
			};
		}
	}

	for (let colIndex = 0; colIndex < board.cascades.length; colIndex += 1) {
		const cascade = board.cascades[colIndex];
		if (!cascade || cascade.length === 0) {
			continue;
		}
		const bottomCard = cascade[cascade.length - 1] as FrenchCard;
		if (canPlaceOnFoundation(bottomCard, board.foundations) && bottomCard.rank < bestRank) {
			bestRank = bottomCard.rank;
			bestMove = {
				from: { zone: 'cascade', index: colIndex, cardIndex: cascade.length - 1 },
				to: { zone: 'foundation', suit: bottomCard.suit },
				cardCount: 1,
				isAutoFoundation: true,
			};
		}
	}

	return bestMove;
}

/**
 * Validates a FreeCell move against all single-card, supermove capacity, and suit/rank rules.
 */
export function validateMove(board: FreeCellBoardState, move: FreeCellMove): MoveValidationResult {
	let movingCards: readonly FrenchCard[];

	if (move.from.zone === 'freecell') {
		const { index } = move.from;
		if (!Number.isInteger(index) || index < 0 || index >= board.freeCells.length) {
			return { valid: false, reason: 'invalid-source' };
		}
		const card = board.freeCells[index];
		if (!card) {
			return { valid: false, reason: 'invalid-source' };
		}
		movingCards = [card];
	} else {
		const { index, cardIndex } = move.from;
		if (!Number.isInteger(index) || index < 0 || index >= CASCADE_COUNT) {
			return { valid: false, reason: 'invalid-source' };
		}
		const sourceCascade = board.cascades[index];
		if (!sourceCascade || !Number.isInteger(cardIndex) || cardIndex < 0 || cardIndex >= sourceCascade.length) {
			return { valid: false, reason: 'invalid-source' };
		}
		movingCards = sourceCascade.slice(cardIndex);
		if (!isValidFrenchRun(movingCards, 'alternating-color')) {
			return { valid: false, reason: 'invalid-run' };
		}
	}

	if (move.cardCount !== movingCards.length) {
		return { valid: false, reason: 'card-count-mismatch' };
	}

	const leadCard = movingCards[0] as FrenchCard;

	if (move.to.zone === 'freecell') {
		const { index } = move.to;
		if (!Number.isInteger(index) || index < 0 || index >= board.freeCells.length) {
			return { valid: false, reason: 'invalid-target' };
		}
		if (move.from.zone === 'freecell' && move.from.index === index) {
			return { valid: false, reason: 'same-pile' };
		}
		if (movingCards.length !== 1) {
			return { valid: false, reason: 'single-card-only' };
		}
		if (board.freeCells[index] !== null) {
			return { valid: false, reason: 'target-occupied' };
		}
		return { valid: true };
	}

	if (move.to.zone === 'foundation') {
		if (movingCards.length !== 1) {
			return { valid: false, reason: 'single-card-only' };
		}
		if (!canPlaceOnFoundation(leadCard, board.foundations, move.to.suit)) {
			return { valid: false, reason: 'invalid-foundation-placement' };
		}
		return { valid: true };
	}

	// Target is a cascade
	const targetIndex = move.to.index;
	if (!Number.isInteger(targetIndex) || targetIndex < 0 || targetIndex >= CASCADE_COUNT) {
		return { valid: false, reason: 'invalid-target' };
	}
	if (move.from.zone === 'cascade' && move.from.index === targetIndex) {
		return { valid: false, reason: 'same-pile' };
	}

	const targetCascade = board.cascades[targetIndex] as readonly FrenchCard[];
	if (!canPlaceOnCascade(leadCard, targetCascade)) {
		return { valid: false, reason: 'invalid-cascade-placement' };
	}

	if (movingCards.length > 1) {
		const capacity = calculateSupermoveCapacity(board, targetIndex);
		if (movingCards.length > capacity) {
			return {
				valid: false,
				reason: 'exceeds-supermove-capacity',
				requiredCapacity: movingCards.length,
				availableCapacity: capacity,
			};
		}
	}

	return { valid: true };
}

/**
 * Boolean shorthand for `validateMove(board, move).valid`.
 */
export function isLegalMove(board: FreeCellBoardState, move: FreeCellMove): boolean {
	return validateMove(board, move).valid;
}

/**
 * Pure immutable transition applying a validated move to `board`.
 * Throws if the move is illegal.
 */
export function applyMove(board: FreeCellBoardState, move: FreeCellMove): FreeCellBoardState {
	const check = validateMove(board, move);
	if (!check.valid) {
		throw new Error(`Illegal FreeCell move: ${check.reason}`);
	}

	const nextCascades = board.cascades.map((col) => [...col]);
	const nextFreeCells = [...board.freeCells];
	const nextFoundations: Record<FrenchSuit, FrenchCard[]> = {
		spades: [...board.foundations.spades],
		hearts: [...board.foundations.hearts],
		diamonds: [...board.foundations.diamonds],
		clubs: [...board.foundations.clubs],
	};

	let movedCards: FrenchCard[];
	if (move.from.zone === 'freecell') {
		const card = nextFreeCells[move.from.index] as FrenchCard;
		nextFreeCells[move.from.index] = null;
		movedCards = [card];
	} else {
		const sourceCol = nextCascades[move.from.index] as FrenchCard[];
		movedCards = sourceCol.splice(move.from.cardIndex);
	}

	if (move.to.zone === 'freecell') {
		nextFreeCells[move.to.index] = movedCards[0] as FrenchCard;
	} else if (move.to.zone === 'foundation') {
		nextFoundations[move.to.suit].push(movedCards[0] as FrenchCard);
	} else {
		const targetCol = nextCascades[move.to.index] as FrenchCard[];
		targetCol.push(...movedCards);
	}

	return {
		cascades: nextCascades,
		freeCells: nextFreeCells,
		foundations: nextFoundations,
	};
}

/**
 * Enumerates all legal moves from the current board state.
 */
export function getLegalMoves(board: FreeCellBoardState): FreeCellMove[] {
	const moves: FreeCellMove[] = [];
	const emptyFreeCellIndex = board.freeCells.indexOf(null);

	// 1. Moves from free cells
	for (let cellIndex = 0; cellIndex < board.freeCells.length; cellIndex += 1) {
		const card = board.freeCells[cellIndex];
		if (!card) {
			continue;
		}

		if (canPlaceOnFoundation(card, board.foundations)) {
			moves.push({
				from: { zone: 'freecell', index: cellIndex },
				to: { zone: 'foundation', suit: card.suit },
				cardCount: 1,
			});
		}

		for (let targetCol = 0; targetCol < board.cascades.length; targetCol += 1) {
			const cascade = board.cascades[targetCol] as readonly FrenchCard[];
			if (canPlaceOnCascade(card, cascade)) {
				moves.push({
					from: { zone: 'freecell', index: cellIndex },
					to: { zone: 'cascade', index: targetCol },
					cardCount: 1,
				});
			}
		}

		for (let targetCell = 0; targetCell < board.freeCells.length; targetCell += 1) {
			if (targetCell !== cellIndex && board.freeCells[targetCell] === null) {
				moves.push({
					from: { zone: 'freecell', index: cellIndex },
					to: { zone: 'freecell', index: targetCell },
					cardCount: 1,
				});
			}
		}
	}

	// 2. Moves from cascades
	for (let colIndex = 0; colIndex < board.cascades.length; colIndex += 1) {
		const cascade = board.cascades[colIndex] as readonly FrenchCard[];
		if (cascade.length === 0) {
			continue;
		}

		const bottomIndex = cascade.length - 1;
		const bottomCard = cascade[bottomIndex] as FrenchCard;

		// To foundation
		if (canPlaceOnFoundation(bottomCard, board.foundations)) {
			moves.push({
				from: { zone: 'cascade', index: colIndex, cardIndex: bottomIndex },
				to: { zone: 'foundation', suit: bottomCard.suit },
				cardCount: 1,
			});
		}

		// To empty free cells
		if (emptyFreeCellIndex !== -1) {
			for (let targetCell = 0; targetCell < board.freeCells.length; targetCell += 1) {
				if (board.freeCells[targetCell] === null) {
					moves.push({
						from: { zone: 'cascade', index: colIndex, cardIndex: bottomIndex },
						to: { zone: 'freecell', index: targetCell },
						cardCount: 1,
					});
				}
			}
		}

		// To other cascades (single card and valid supermove suffixes)
		const runStart = getMovableRunStartIndex(cascade);
		for (let targetCol = 0; targetCol < board.cascades.length; targetCol += 1) {
			if (targetCol === colIndex) {
				continue;
			}
			const targetCascade = board.cascades[targetCol] as readonly FrenchCard[];
			const capacity = calculateSupermoveCapacity(board, targetCol);
			const earliestIndex = Math.max(runStart, cascade.length - capacity);

			for (let startIdx = earliestIndex; startIdx < cascade.length; startIdx += 1) {
				const leadCard = cascade[startIdx] as FrenchCard;
				if (canPlaceOnCascade(leadCard, targetCascade)) {
					moves.push({
						from: { zone: 'cascade', index: colIndex, cardIndex: startIdx },
						to: { zone: 'cascade', index: targetCol },
						cardCount: cascade.length - startIdx,
					});
				}
			}
		}
	}

	return moves;
}

/**
 * Fast deadlock check: returns true if at least one legal move exists on `board`.
 * Note: An empty free cell or empty cascade guarantees a legal move whenever any card remains in cascades/freeCells.
 */
export function hasAnyLegalMove(board: FreeCellBoardState): boolean {
	if (isWon(board)) {
		return false;
	}

	// If any free cell is empty and any cascade has a card, we can move a card into the free cell.
	const hasEmptyFreeCell = countEmptyFreeCells(board) > 0;
	if (hasEmptyFreeCell) {
		for (const cascade of board.cascades) {
			if (cascade.length > 0) {
				return true;
			}
		}
	}

	// If any cascade is empty and any other cascade or free cell has a card, a move exists.
	const hasEmptyCascade = countEmptyCascades(board) > 0;
	if (hasEmptyCascade) {
		for (const cell of board.freeCells) {
			if (cell !== null) {
				return true;
			}
		}
		for (const cascade of board.cascades) {
			if (cascade.length > 0) {
				return true;
			}
		}
	}

	// All free cells and cascades are non-empty (or all cascades empty with occupied free cells).
	// Check free cell -> foundation or free cell -> cascade.
	for (const card of board.freeCells) {
		if (!card) {
			continue;
		}
		if (canPlaceOnFoundation(card, board.foundations)) {
			return true;
		}
		for (const targetCascade of board.cascades) {
			if (canPlaceOnCascade(card, targetCascade)) {
				return true;
			}
		}
	}

	// Check cascade bottom -> foundation or cascade suffix -> cascade.
	for (let colIndex = 0; colIndex < board.cascades.length; colIndex += 1) {
		const cascade = board.cascades[colIndex] as readonly FrenchCard[];
		if (cascade.length === 0) {
			continue;
		}
		const bottomCard = cascade[cascade.length - 1] as FrenchCard;
		if (canPlaceOnFoundation(bottomCard, board.foundations)) {
			return true;
		}

		// With 0 empty free cells and 0 empty cascades, supermove capacity is 1,
		// so only the bottom card can move to another cascade.
		for (let targetCol = 0; targetCol < board.cascades.length; targetCol += 1) {
			if (targetCol === colIndex) {
				continue;
			}
			const targetCascade = board.cascades[targetCol] as readonly FrenchCard[];
			if (canPlaceOnCascade(bottomCard, targetCascade)) {
				return true;
			}
		}
	}

	return false;
}
