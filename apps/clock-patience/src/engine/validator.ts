import { flipCard } from '@arcade/lib-cards/deck';
import type { FrenchCard, FrenchRank } from '@arcade/lib-cards/french';
import {
	type ClockBoardState,
	type ClockMove,
	type ClockPhase,
	type ClockPile,
	type ClockPileIndex,
	type ClockPiles,
	KING_RANK,
	TOTAL_KINGS,
} from './types';

/**
 * Maps a French card rank (`1..13`) to its target Clock Patience pile index (`0..12`):
 * - `1` (Ace) -> `1`
 * - `2..10` -> `2..10`
 * - `11` (Jack) -> `11`
 * - `12` (Queen) -> `12`
 * - `13` (King) -> `0` (center pile)
 */
export function rankToPile(rank: FrenchRank): ClockPileIndex {
	return (rank === KING_RANK ? 0 : rank) as ClockPileIndex;
}

/**
 * Returns `true` when `inHand` can legally be tucked onto `targetPile`.
 */
export function isValidPlacement(board: ClockBoardState, targetPile: ClockPileIndex): boolean {
	return board.phase === 'playing' && board.inHand !== null && rankToPile(board.inHand.rank) === targetPile;
}

/**
 * Returns `true` when the single-use `easy` mode 4th-King rescue can be triggered.
 */
export function canUseRescue(board: ClockBoardState): boolean {
	return (
		board.difficulty === 'easy' &&
		board.phase === 'playing' &&
		!board.rescueUsed &&
		board.inHand !== null &&
		board.inHand.rank === KING_RANK &&
		board.revealedKings === TOTAL_KINGS - 1 &&
		board.totalFaceDown > 0
	);
}

/**
 * Returns the recommended next pile index to interact with:
 * - `0` when `phase === 'idle'` (draw the first card from center pile `0`)
 * - `rankToPile(board.inHand.rank)` while playing with a card in hand
 * - `null` once the game has ended (`'won'` or `'lost'`)
 */
export function getHintPile(board: ClockBoardState): ClockPileIndex | null {
	if (board.phase === 'idle') {
		return 0;
	}
	if (board.phase === 'playing' && board.inHand !== null) {
		return rankToPile(board.inHand.rank);
	}
	return null;
}

function replacePile(piles: ClockPiles, updatedPile: ClockPile): ClockPiles {
	return piles.map((pile) => (pile.index === updatedPile.index ? updatedPile : pile)) as unknown as ClockPiles;
}

function applyDrawCenter(board: ClockBoardState): ClockBoardState {
	if (board.phase !== 'idle' || board.inHand !== null) {
		return board;
	}

	const centerPile = board.piles[0];
	if (centerPile.faceDown.length === 0) {
		return board;
	}

	const drawnCard = flipCard(centerPile.faceDown[centerPile.faceDown.length - 1] as FrenchCard, true);
	const nextCenterPile: ClockPile = {
		...centerPile,
		faceDown: centerPile.faceDown.slice(0, -1),
	};

	return {
		...board,
		piles: replacePile(board.piles, nextCenterPile),
		inHand: drawnCard,
		totalFaceDown: board.totalFaceDown - 1,
		moveCount: board.moveCount + 1,
		phase: 'playing',
	};
}

function applyPlaceCard(board: ClockBoardState, targetPileIndex: ClockPileIndex): ClockBoardState {
	if (board.phase !== 'playing' || board.inHand === null) {
		return board;
	}

	if (!isValidPlacement(board, targetPileIndex)) {
		if (board.difficulty === 'expert') {
			return {
				...board,
				mistakes: board.mistakes + 1,
			};
		}
		return board;
	}

	const placedCard = flipCard(board.inHand, true);
	const targetPile = board.piles[targetPileIndex];
	const nextRevealedKings = placedCard.rank === KING_RANK ? board.revealedKings + 1 : board.revealedKings;

	let nextFaceDown = targetPile.faceDown;
	let nextInHand: FrenchCard | null = null;
	let nextTotalFaceDown = board.totalFaceDown;

	if (targetPile.faceDown.length > 0) {
		nextInHand = flipCard(targetPile.faceDown[targetPile.faceDown.length - 1] as FrenchCard, true);
		nextFaceDown = targetPile.faceDown.slice(0, -1);
		nextTotalFaceDown -= 1;
	}

	const nextTargetPile: ClockPile = {
		...targetPile,
		faceDown: nextFaceDown,
		faceUp: [...targetPile.faceUp, placedCard],
	};

	let nextPhase: ClockPhase = 'playing';
	if (nextRevealedKings === TOTAL_KINGS) {
		nextPhase = nextTotalFaceDown === 0 ? 'won' : 'lost';
	}

	return {
		...board,
		piles: replacePile(board.piles, nextTargetPile),
		inHand: nextPhase === 'playing' ? nextInHand : null,
		revealedKings: nextRevealedKings,
		totalFaceDown: nextTotalFaceDown,
		moveCount: board.moveCount + 1,
		phase: nextPhase,
	};
}

function applyUseRescue(board: ClockBoardState): ClockBoardState {
	if (!canUseRescue(board) || board.inHand === null) {
		return board;
	}

	// Swap the 4th King face-down to the bottom of a pile that still has face-down cards
	// and flip that pile's top face-down card into hand, preserving all 52-card invariants.
	const donorPile = board.piles.find((pile) => pile.faceDown.length > 0);
	if (!donorPile) {
		return board;
	}

	const nextInHand = flipCard(donorPile.faceDown[donorPile.faceDown.length - 1] as FrenchCard, true);
	const tuckedKing = flipCard(board.inHand, false);
	const nextDonorPile: ClockPile = {
		...donorPile,
		faceDown: [tuckedKing, ...donorPile.faceDown.slice(0, -1)],
	};

	return {
		...board,
		piles: replacePile(board.piles, nextDonorPile),
		inHand: nextInHand,
		rescueUsed: true,
		moveCount: board.moveCount + 1,
	};
}

/**
 * Pure immutable state transition function for Clock Patience.
 * Invalid moves are rejected without mutating the input board (incrementing `mistakes` on wrong targets in `expert` mode).
 */
export function applyMove(board: ClockBoardState, move: ClockMove): ClockBoardState {
	switch (move.type) {
		case 'draw-center':
			return applyDrawCenter(board);
		case 'place-card':
			return applyPlaceCard(board, move.targetPile);
		case 'use-rescue':
			return applyUseRescue(board);
	}
}
