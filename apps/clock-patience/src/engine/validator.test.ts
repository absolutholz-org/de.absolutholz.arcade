import type { FrenchCard, FrenchRank, FrenchSuit } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import { dealFromSeed } from './generator';
import {
	CLOCK_PILE_COUNT,
	type ClockBoardState,
	type ClockDifficulty,
	type ClockPile,
	type ClockPileIndex,
	type ClockPiles,
	TOTAL_CARDS,
} from './types';
import { applyMove, canUseRescue, getHintPile, isValidPlacement, rankToPile } from './validator';

function makeCard(suit: FrenchSuit, rank: FrenchRank, faceUp = false): FrenchCard {
	return {
		id: `0-${suit}-${rank}`,
		kind: 'french',
		suit,
		rank,
		faceUp,
		deckIndex: 0,
	};
}

function makeCustomBoard(
	pilesFaceDown: readonly (readonly FrenchCard[])[],
	overrides: Partial<ClockBoardState> = {},
): ClockBoardState {
	const piles = Array.from(
		{ length: CLOCK_PILE_COUNT },
		(_, index): ClockPile => ({
			index: index as ClockPileIndex,
			faceDown: pilesFaceDown[index] ?? [],
			faceUp: [],
		}),
	) as unknown as ClockPiles;

	const totalFaceDown = piles.reduce((sum, pile) => sum + pile.faceDown.length, 0);

	return {
		piles,
		inHand: null,
		revealedKings: 0,
		totalFaceDown,
		rescueUsed: false,
		moveCount: 0,
		mistakes: 0,
		phase: 'idle',
		seed: 1,
		difficulty: 'medium',
		...overrides,
	};
}

function collectAllCardIds(board: ClockBoardState): string[] {
	const ids: string[] = [];
	if (board.inHand) {
		ids.push(board.inHand.id);
	}
	for (const pile of board.piles) {
		for (const card of pile.faceDown) {
			ids.push(card.id);
		}
		for (const card of pile.faceUp) {
			ids.push(card.id);
		}
	}
	return ids;
}

/**
 * Constructs a guaranteed-winning 52-card Clock Patience deal by forming a single
 * Hamiltonian cycle through all 52 cards ending with the 4th King as the very last card.
 */
function createGuaranteedWinningBoard(difficulty: ClockDifficulty = 'medium'): ClockBoardState {
	const suits: readonly FrenchSuit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
	// Build a single cycle across ranks 1..12 (4 rounds) then into Kings (rank 13):
	// Round s in 0..3: pile 0 draws Ace -> pile 1 draws 2 -> ... -> pile 12 draws King.
	// Since each pile pops from the END of faceDown, push cards in reverse draw order (bottom -> top).
	const pilesFaceDown: FrenchCard[][] = Array.from({ length: CLOCK_PILE_COUNT }, () => []);

	for (let suitIndex = 3; suitIndex >= 0; suitIndex -= 1) {
		const suit = suits[suitIndex] as FrenchSuit;
		// Pile 0 holds Aces (to start each cycle from center -> 1)
		pilesFaceDown[0]?.push(makeCard(suit, 1, false));
		// Pile r (1..11) holds rank r + 1
		for (let rank = 1; rank <= 11; rank += 1) {
			pilesFaceDown[rank]?.push(makeCard(suit, (rank + 1) as FrenchRank, false));
		}
		// Pile 12 holds Kings (leading back to pile 0; the 4th King is drawn last with 0 faceDown left!)
		pilesFaceDown[12]?.push(makeCard(suit, 13, false));
	}

	return makeCustomBoard(pilesFaceDown, { difficulty });
}

describe('Clock Patience validator', () => {
	it('maps all 13 French ranks to their exact clock pile indices', () => {
		expect(rankToPile(1)).toBe(1); // Ace -> 1
		expect(rankToPile(2)).toBe(2);
		expect(rankToPile(3)).toBe(3);
		expect(rankToPile(4)).toBe(4);
		expect(rankToPile(5)).toBe(5);
		expect(rankToPile(6)).toBe(6);
		expect(rankToPile(7)).toBe(7);
		expect(rankToPile(8)).toBe(8);
		expect(rankToPile(9)).toBe(9);
		expect(rankToPile(10)).toBe(10);
		expect(rankToPile(11)).toBe(11); // Jack -> 11
		expect(rankToPile(12)).toBe(12); // Queen -> 12
		expect(rankToPile(13)).toBe(0); // King -> 0 (center)
	});

	it('starts the game with draw-center and provides accurate hints', () => {
		const initial = dealFromSeed(101, 'medium');
		expect(getHintPile(initial)).toBe(0);

		const topCenterCard = initial.piles[0].faceDown[3] as FrenchCard;
		const started = applyMove(initial, { type: 'draw-center' });

		expect(started.phase).toBe('playing');
		expect(started.inHand).toEqual({ ...topCenterCard, faceUp: true });
		expect(started.piles[0].faceDown).toHaveLength(3);
		expect(started.totalFaceDown).toBe(51);
		expect(started.moveCount).toBe(1);
		expect(getHintPile(started)).toBe(rankToPile(topCenterCard.rank));

		// Subsequent draw-center while already playing is a no-op
		expect(applyMove(started, { type: 'draw-center' })).toBe(started);
	});

	it('rejects invalid place-card targets and increments mistakes only in expert mode', () => {
		const mediumStart = applyMove(dealFromSeed(202, 'medium'), { type: 'draw-center' });
		const mediumCard = mediumStart.inHand as FrenchCard;
		const wrongMediumPile = ((rankToPile(mediumCard.rank) + 1) % CLOCK_PILE_COUNT) as ClockPileIndex;

		expect(isValidPlacement(mediumStart, rankToPile(mediumCard.rank))).toBe(true);
		expect(isValidPlacement(mediumStart, wrongMediumPile)).toBe(false);

		const afterWrongMedium = applyMove(mediumStart, { type: 'place-card', targetPile: wrongMediumPile });
		expect(afterWrongMedium).toBe(mediumStart);
		expect(afterWrongMedium.mistakes).toBe(0);

		const expertStart = applyMove(dealFromSeed(202, 'expert'), { type: 'draw-center' });
		const expertCard = expertStart.inHand as FrenchCard;
		const wrongExpertPile = ((rankToPile(expertCard.rank) + 1) % CLOCK_PILE_COUNT) as ClockPileIndex;

		const afterWrongExpert = applyMove(expertStart, { type: 'place-card', targetPile: wrongExpertPile });
		expect(afterWrongExpert).not.toBe(expertStart);
		expect(afterWrongExpert.mistakes).toBe(1);
		expect(afterWrongExpert.moveCount).toBe(expertStart.moveCount);
		expect(afterWrongExpert.inHand).toEqual(expertStart.inHand);
	});

	it('terminates with phase lost when the 4th King is placed while outer face-down cards remain', () => {
		// Place all 4 Kings in pile 0 so they are drawn immediately one after another
		const pilesFaceDown: FrenchCard[][] = Array.from({ length: CLOCK_PILE_COUNT }, () => []);
		pilesFaceDown[0] = [
			makeCard('clubs', 13),
			makeCard('diamonds', 13),
			makeCard('hearts', 13),
			makeCard('spades', 13),
		];
		pilesFaceDown[1] = [makeCard('spades', 1)];

		let board = makeCustomBoard(pilesFaceDown, { difficulty: 'medium' });
		board = applyMove(board, { type: 'draw-center' }); // draws spades K
		board = applyMove(board, { type: 'place-card', targetPile: 0 }); // K #1, draws hearts K
		board = applyMove(board, { type: 'place-card', targetPile: 0 }); // K #2, draws diamonds K
		board = applyMove(board, { type: 'place-card', targetPile: 0 }); // K #3, draws clubs K

		expect(board.phase).toBe('playing');
		expect(board.revealedKings).toBe(3);
		expect(board.inHand?.rank).toBe(13);
		expect(board.totalFaceDown).toBe(1);

		// Placing the 4th King with 1 face-down card remaining ends in loss
		board = applyMove(board, { type: 'place-card', targetPile: 0 });
		expect(board.phase).toBe('lost');
		expect(board.revealedKings).toBe(4);
		expect(board.totalFaceDown).toBe(1);
		expect(board.inHand).toBeNull();
		expect(getHintPile(board)).toBeNull();
	});

	it('terminates with phase won when the 4th King is the very last card revealed (totalFaceDown === 0)', () => {
		let board = createGuaranteedWinningBoard('hard');
		expect(collectAllCardIds(board)).toHaveLength(TOTAL_CARDS);

		board = applyMove(board, { type: 'draw-center' });

		let safety = 0;
		while (board.phase === 'playing' && safety < 100) {
			const target = getHintPile(board);
			expect(target).not.toBeNull();
			board = applyMove(board, { type: 'place-card', targetPile: target as ClockPileIndex });
			safety += 1;
		}

		expect(board.phase).toBe('won');
		expect(board.revealedKings).toBe(4);
		expect(board.totalFaceDown).toBe(0);
		expect(board.inHand).toBeNull();
		expect(board.moveCount).toBe(53); // 1 draw-center + 52 placements
		expect(getHintPile(board)).toBeNull();
		expect(new Set(collectAllCardIds(board)).size).toBe(TOTAL_CARDS);
	});

	it('supports single-use 4th-King rescue exclusively in easy mode while preserving all cards', () => {
		const pilesFaceDown: FrenchCard[][] = Array.from({ length: CLOCK_PILE_COUNT }, () => []);
		pilesFaceDown[0] = [
			makeCard('clubs', 13),
			makeCard('diamonds', 13),
			makeCard('hearts', 13),
			makeCard('spades', 13),
		];
		pilesFaceDown[1] = [makeCard('hearts', 1), makeCard('spades', 1)];

		let easyBoard = makeCustomBoard(pilesFaceDown, { difficulty: 'easy' });
		easyBoard = applyMove(easyBoard, { type: 'draw-center' });
		expect(canUseRescue(easyBoard)).toBe(false); // 1st King, not 4th

		easyBoard = applyMove(easyBoard, { type: 'place-card', targetPile: 0 }); // K #1
		easyBoard = applyMove(easyBoard, { type: 'place-card', targetPile: 0 }); // K #2
		easyBoard = applyMove(easyBoard, { type: 'place-card', targetPile: 0 }); // K #3 -> 4th King in hand

		expect(canUseRescue(easyBoard)).toBe(true);
		const fourthKing = easyBoard.inHand as FrenchCard;
		const cardIdsBefore = new Set(collectAllCardIds(easyBoard));

		// Trigger rescue
		const rescued = applyMove(easyBoard, { type: 'use-rescue' });
		expect(rescued.rescueUsed).toBe(true);
		expect(rescued.phase).toBe('playing');
		expect(rescued.revealedKings).toBe(3);
		expect(rescued.totalFaceDown).toBe(easyBoard.totalFaceDown);
		expect(rescued.inHand?.rank).toBe(1); // flipped top card from pile 1
		expect(rescued.piles[1].faceDown[0]).toEqual({ ...fourthKing, faceUp: false }); // tucked at bottom
		expect(new Set(collectAllCardIds(rescued))).toEqual(cardIdsBefore);

		// Rescue cannot be used a second time
		expect(canUseRescue(rescued)).toBe(false);
		expect(applyMove(rescued, { type: 'use-rescue' })).toBe(rescued);

		// Finish playing out pile 1: placing both Aces eventually draws the rescued 4th King back out as last card -> win!
		let finishBoard = applyMove(rescued, { type: 'place-card', targetPile: 1 }); // places spades A, draws hearts A
		finishBoard = applyMove(finishBoard, { type: 'place-card', targetPile: 1 }); // places hearts A, draws rescued clubs K
		expect(finishBoard.inHand?.id).toBe(fourthKing.id);
		expect(finishBoard.totalFaceDown).toBe(0);
		expect(canUseRescue(finishBoard)).toBe(false); // already used AND totalFaceDown === 0

		finishBoard = applyMove(finishBoard, { type: 'place-card', targetPile: 0 });
		expect(finishBoard.phase).toBe('won');

		// Verify rescue is rejected in non-easy modes
		const mediumAtFourthKing = { ...easyBoard, difficulty: 'medium' as const };
		expect(canUseRescue(mediumAtFourthKing)).toBe(false);
		expect(applyMove(mediumAtFourthKing, { type: 'use-rescue' })).toBe(mediumAtFourthKing);
	});
});
