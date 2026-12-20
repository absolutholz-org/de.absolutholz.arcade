import type { FrenchCard, FrenchRank, FrenchSuit } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import type { KlondikeBoardState } from './types';
import {
	applyMove,
	applySafeAutoFoundationSweep,
	canPlaceOnFoundation,
	canPlaceOnTableau,
	canRecycleStock,
	findNextAutoCompleteMove,
	getLegalMoves,
	hasAnyLegalMove,
	isAutoCompleteReady,
	isSafeAutoFoundationCard,
	isWon,
	validateMove,
} from './validator';

function makeCard(suit: FrenchSuit, rank: FrenchRank, faceUp = true): FrenchCard {
	return {
		id: `0-${suit}-${rank}`,
		kind: 'french',
		suit,
		rank,
		faceUp,
		deckIndex: 0,
	};
}

function createEmptyBoard(overrides: Partial<KlondikeBoardState> = {}): KlondikeBoardState {
	return {
		stock: [],
		waste: [],
		foundations: {
			spades: [],
			hearts: [],
			diamonds: [],
			clubs: [],
		},
		tableau: [[], [], [], [], [], [], []],
		drawCount: 1,
		stockPasses: 1,
		maxStockPasses: null,
		...overrides,
	};
}

describe('Klondike validator & state transitions', () => {
	it('enforces Draw 1 vs. Draw 3 and preserves exact stock order on recycle', () => {
		const c1 = makeCard('spades', 1, false);
		const c2 = makeCard('hearts', 2, false);
		const c3 = makeCard('clubs', 3, false);
		const c4 = makeCard('diamonds', 4, false);
		// Top of stock is the last element (c1)
		const draw1Board = createEmptyBoard({ stock: [c4, c3, c2, c1], drawCount: 1 });

		const afterOneDraw = applyMove(draw1Board, { type: 'draw-stock' });
		expect(afterOneDraw.stock).toHaveLength(3);
		expect(afterOneDraw.waste.map((c) => c.id)).toEqual([c1.id]);
		expect(afterOneDraw.waste[0]?.faceUp).toBe(true);

		const draw3Board = createEmptyBoard({ stock: [c4, c3, c2, c1], drawCount: 3 });
		const afterThreeDraw = applyMove(draw3Board, { type: 'draw-stock' });
		expect(afterThreeDraw.stock.map((c) => c.id)).toEqual([c4.id]);
		expect(afterThreeDraw.waste.map((c) => c.id)).toEqual([c1.id, c2.id, c3.id]);
		expect(afterThreeDraw.waste.every((c) => c.faceUp)).toBe(true);

		// Partial draw when fewer than 3 cards remain in stock
		const afterPartialDraw = applyMove(afterThreeDraw, { type: 'draw-stock' });
		expect(afterPartialDraw.stock).toHaveLength(0);
		expect(afterPartialDraw.waste.map((c) => c.id)).toEqual([c1.id, c2.id, c3.id, c4.id]);

		// Recycle reverses waste face-down back to stock so c1 is drawn first again
		const recycled = applyMove(afterPartialDraw, { type: 'recycle-stock' });
		expect(recycled.waste).toHaveLength(0);
		expect(recycled.stock.map((c) => c.id)).toEqual([c4.id, c3.id, c2.id, c1.id]);
		expect(recycled.stock.every((c) => !c.faceUp)).toBe(true);
		expect(recycled.stockPasses).toBe(2);
	});

	it('enforces max-3-pass stock recycle limit on expert and allows unlimited passes otherwise', () => {
		const stockCards = [makeCard('clubs', 9, false), makeCard('hearts', 5, false)];
		let expertBoard = createEmptyBoard({
			stock: stockCards,
			drawCount: 3,
			stockPasses: 1,
			maxStockPasses: 3,
		});

		// Pass 1 -> draw all -> recycle to Pass 2
		expertBoard = applyMove(expertBoard, { type: 'draw-stock' });
		expect(canRecycleStock(expertBoard)).toBe(true);
		expertBoard = applyMove(expertBoard, { type: 'recycle-stock' });
		expect(expertBoard.stockPasses).toBe(2);

		// Pass 2 -> draw all -> recycle to Pass 3
		expertBoard = applyMove(expertBoard, { type: 'draw-stock' });
		expect(canRecycleStock(expertBoard)).toBe(true);
		expertBoard = applyMove(expertBoard, { type: 'recycle-stock' });
		expect(expertBoard.stockPasses).toBe(3);

		// Pass 3 -> draw all -> recycle must now be blocked
		expertBoard = applyMove(expertBoard, { type: 'draw-stock' });
		expect(canRecycleStock(expertBoard)).toBe(false);
		expect(validateMove(expertBoard, { type: 'recycle-stock' })).toEqual({
			valid: false,
			reason: 'pass-limit-reached',
		});

		// Unlimited board at pass 3 can still recycle
		const unlimitedBoard: KlondikeBoardState = { ...expertBoard, maxStockPasses: null };
		expect(canRecycleStock(unlimitedBoard)).toBe(true);
		const pass4 = applyMove(unlimitedBoard, { type: 'recycle-stock' });
		expect(pass4.stockPasses).toBe(4);
	});

	it('enforces King-only empty tableau columns and alternating-color descending stacking', () => {
		const kingSpades = makeCard('spades', 13, true);
		const queenHearts = makeCard('hearts', 12, true);
		const queenDiamonds = makeCard('diamonds', 12, true);
		const jackClubs = makeCard('clubs', 11, true);

		expect(canPlaceOnTableau(kingSpades, [])).toBe(true);
		expect(canPlaceOnTableau(queenHearts, [])).toBe(false);
		expect(canPlaceOnTableau(queenHearts, [kingSpades])).toBe(true);
		expect(canPlaceOnTableau(jackClubs, [kingSpades])).toBe(false);
		expect(canPlaceOnTableau(queenDiamonds, [queenHearts])).toBe(false);

		const board = createEmptyBoard({
			waste: [queenHearts],
			tableau: [[kingSpades, queenDiamonds], [], [], [], [], [], []],
		});

		// Non-King from waste to empty column fails with king-only-empty-column
		expect(validateMove(board, { type: 'waste-to-tableau', toCol: 1 })).toEqual({
			valid: false,
			reason: 'king-only-empty-column',
		});

		// Non-King suffix from tableau to empty column fails with king-only-empty-column
		expect(validateMove(board, { type: 'tableau-to-tableau', fromCol: 0, cardIndex: 1, toCol: 1 })).toEqual({
			valid: false,
			reason: 'king-only-empty-column',
		});

		// King-led valid run to empty column succeeds
		const moved = applyMove(board, { type: 'tableau-to-tableau', fromCol: 0, cardIndex: 0, toCol: 1 });
		expect(moved.tableau[0]).toHaveLength(0);
		expect(moved.tableau[1]?.map((c) => c.id)).toEqual([kingSpades.id, queenDiamonds.id]);
	});

	it('automatically flips newly exposed face-down tableau cards after moving a card or run off a column', () => {
		const hiddenCard = makeCard('clubs', 4, false);
		const exposedAce = makeCard('spades', 1, true);
		const hiddenCard2 = makeCard('diamonds', 10, false);
		const exposedQueen = makeCard('hearts', 12, true);
		const targetKing = makeCard('spades', 13, true);

		const board = createEmptyBoard({
			tableau: [[hiddenCard, exposedAce], [hiddenCard2, exposedQueen], [targetKing], [], [], [], []],
		});

		// Rejects moving a face-down card directly
		expect(validateMove(board, { type: 'tableau-to-tableau', fromCol: 0, cardIndex: 0, toCol: 2 })).toEqual({
			valid: false,
			reason: 'card-face-down',
		});

		// Moving exposed Ace to foundation flips hiddenCard face-up
		const afterFoundation = applyMove(board, { type: 'tableau-to-foundation', fromCol: 0, suit: 'spades' });
		expect(afterFoundation.tableau[0]).toHaveLength(1);
		expect(afterFoundation.tableau[0]?.[0]?.faceUp).toBe(true);
		// Original board remains immutable
		expect(board.tableau[0]?.[0]?.faceUp).toBe(false);

		// Moving exposed Queen to King flips hiddenCard2 face-up
		const afterTableau = applyMove(afterFoundation, {
			type: 'tableau-to-tableau',
			fromCol: 1,
			cardIndex: 1,
			toCol: 2,
		});
		expect(afterTableau.tableau[1]).toHaveLength(1);
		expect(afterTableau.tableau[1]?.[0]?.faceUp).toBe(true);
	});

	it('applies Horne safe auto-foundation rules and sweeps chained safe cards', () => {
		const aceSpades = makeCard('spades', 1);
		const twoSpades = makeCard('spades', 2);
		const threeSpades = makeCard('spades', 3);
		const aceHearts = makeCard('hearts', 1);
		const twoHearts = makeCard('hearts', 2);
		const aceDiamonds = makeCard('diamonds', 1);
		const twoDiamonds = makeCard('diamonds', 2);

		const emptyFoundations = createEmptyBoard().foundations;
		expect(canPlaceOnFoundation(aceSpades, emptyFoundations)).toBe(true);
		expect(isSafeAutoFoundationCard(aceSpades, emptyFoundations)).toBe(true);

		const unsafeFoundations = {
			spades: [aceSpades, twoSpades],
			hearts: [aceHearts, twoHearts],
			diamonds: [aceDiamonds], // Only 1 -> blocks safe auto-promotion of 3♠
			clubs: [],
		};
		expect(canPlaceOnFoundation(threeSpades, unsafeFoundations)).toBe(true);
		expect(isSafeAutoFoundationCard(threeSpades, unsafeFoundations)).toBe(false);

		const safeFoundations = {
			...unsafeFoundations,
			diamonds: [aceDiamonds, twoDiamonds],
		};
		expect(isSafeAutoFoundationCard(threeSpades, safeFoundations)).toBe(true);

		// Sweep promotes A♠ from waste, then 2♠ from tableau, flipping hidden A♥ and promoting it too
		const sweepBoard = createEmptyBoard({
			waste: [aceSpades],
			tableau: [[makeCard('hearts', 1, false), twoSpades], [], [], [], [], [], []],
		});
		const { board: sweptBoard, moves } = applySafeAutoFoundationSweep(sweepBoard);
		expect(moves).toHaveLength(3);
		expect(sweptBoard.foundations.spades).toHaveLength(2);
		expect(sweptBoard.foundations.hearts).toHaveLength(1);
		expect(sweptBoard.tableau[0]).toHaveLength(0);
	});

	it('detects auto-complete readiness only when stock & waste are empty and all tableau cards are face-up', () => {
		const readyBoard = createEmptyBoard({
			tableau: [
				[makeCard('spades', 2, true), makeCard('hearts', 1, true)],
				[makeCard('spades', 1, true)],
				[],
				[],
				[],
				[],
				[],
			],
		});
		expect(isAutoCompleteReady(readyBoard)).toBe(true);
		const nextAuto = findNextAutoCompleteMove(readyBoard);
		expect(nextAuto).not.toBeNull();

		// Face-down card prevents auto-complete
		const hiddenBoard = createEmptyBoard({
			tableau: [[makeCard('spades', 2, false), makeCard('hearts', 1, true)], [], [], [], [], [], []],
		});
		expect(isAutoCompleteReady(hiddenBoard)).toBe(false);

		// Non-empty stock or waste prevents auto-complete
		const withStock = createEmptyBoard({
			stock: [makeCard('clubs', 1, false)],
			tableau: [[makeCard('spades', 1, true)], [], [], [], [], [], []],
		});
		expect(isAutoCompleteReady(withStock)).toBe(false);

		const withWaste = createEmptyBoard({
			waste: [makeCard('clubs', 1, true)],
			tableau: [[makeCard('spades', 1, true)], [], [], [], [], [], []],
		});
		expect(isAutoCompleteReady(withWaste)).toBe(false);
	});

	it('detects deadlocks accurately including expert stock pass exhaustion', () => {
		// Expert board at pass 3 with empty stock, unplayable waste, and unplayable tableau
		const deadlockedExpert = createEmptyBoard({
			stock: [],
			waste: [makeCard('spades', 9, true)],
			tableau: [
				[makeCard('hearts', 6, true)],
				[makeCard('diamonds', 6, true)],
				[makeCard('spades', 11, true)],
				[],
				[],
				[],
				[],
			],
			drawCount: 3,
			stockPasses: 3,
			maxStockPasses: 3,
		});

		expect(hasAnyLegalMove(deadlockedExpert)).toBe(false);
		expect(getLegalMoves(deadlockedExpert)).toHaveLength(0);

		// Allowing a recycle unlocks the deadlock
		const recyclable: KlondikeBoardState = { ...deadlockedExpert, maxStockPasses: null };
		expect(hasAnyLegalMove(recyclable)).toBe(true);
		expect(getLegalMoves(recyclable)).toEqual([{ type: 'recycle-stock' }]);

		// Allowing a foundation-to-tableau move also counts as a legal move
		const withFoundationPullback: KlondikeBoardState = {
			...deadlockedExpert,
			foundations: {
				spades: [
					makeCard('spades', 1, true),
					makeCard('spades', 2, true),
					makeCard('spades', 3, true),
					makeCard('spades', 4, true),
					makeCard('spades', 5, true),
				],
				hearts: [],
				diamonds: [],
				clubs: [],
			},
		};
		expect(hasAnyLegalMove(withFoundationPullback)).toBe(true);
		const pullback = applyMove(withFoundationPullback, {
			type: 'foundation-to-tableau',
			suit: 'spades',
			toCol: 0,
		});
		expect(pullback.tableau[0]?.[1]?.rank).toBe(5);
		expect(isWon(pullback)).toBe(false);
	});
});
