import type { FrenchCard, FrenchRank, FrenchSuit } from '@arcade/lib-cards/french';
import { describe, expect, it } from 'vitest';
import { DEFAULT_WAR_CONFIG, type WarConfig, type WarState } from './types';
import { getCardRankValue, initGame, resolveFlip } from './warEngine';

function makeCard(rank: FrenchRank, suit: FrenchSuit = 'spades', deckIndex = 0): FrenchCard {
	return {
		id: `${deckIndex}-${suit}-${rank}`,
		kind: 'french',
		suit,
		rank,
		faceUp: false,
		deckIndex,
	};
}

function makeCustomState(
	player1Deck: readonly FrenchCard[],
	player2Deck: readonly FrenchCard[],
	configOverrides: Partial<WarConfig> = {},
	seed = 42,
): WarState {
	const base = initGame(configOverrides, seed);
	return {
		...base,
		player1Deck,
		player2Deck,
	};
}

describe('warEngine', () => {
	describe('initGame', () => {
		it('deals a 52-card French deck evenly (26/26) with all unique cards', () => {
			const state = initGame(undefined, 12345);
			expect(state.player1Deck).toHaveLength(26);
			expect(state.player2Deck).toHaveLength(26);
			expect(state.roundCount).toBe(0);
			expect(state.inWar).toBe(false);
			expect(state.warDepth).toBe(0);
			expect(state.potCards).toHaveLength(0);
			expect(state.matchWinner).toBeNull();

			const ids = new Set([...state.player1Deck, ...state.player2Deck].map((c) => c.id));
			expect(ids.size).toBe(52);
		});

		it('is deterministic for the same seed', () => {
			const first = initGame(undefined, 777);
			const second = initGame(undefined, 777);
			expect(first.player1Deck.map((c) => c.id)).toEqual(second.player1Deck.map((c) => c.id));
			expect(first.player2Deck.map((c) => c.id)).toEqual(second.player2Deck.map((c) => c.id));
		});
	});

	describe('standard flip comparison and Aces high/low', () => {
		it('awards pot to higher rank player', () => {
			const state = makeCustomState(
				[makeCard(10, 'hearts'), makeCard(4, 'clubs')],
				[makeCard(7, 'spades'), makeCard(3, 'diamonds')],
				{ collectionOrder: 'fixed' },
			);

			const next = resolveFlip(state);
			expect(next.lastWinner).toBe('player1');
			expect(next.player1Card?.rank).toBe(10);
			expect(next.player2Card?.rank).toBe(7);
			expect(next.player1Deck).toHaveLength(3);
			expect(next.player2Deck).toHaveLength(1);
			expect(next.roundCount).toBe(1);
			expect(next.inWar).toBe(false);
			expect(next.potCards).toHaveLength(0);
		});

		it('treats Ace as highest when acesHigh is true (default)', () => {
			expect(getCardRankValue(makeCard(1), true)).toBe(14);
			const state = makeCustomState(
				[makeCard(1, 'spades'), makeCard(2, 'clubs')],
				[makeCard(13, 'hearts'), makeCard(3, 'diamonds')],
				{ acesHigh: true, collectionOrder: 'fixed' },
			);

			const next = resolveFlip(state);
			expect(next.lastWinner).toBe('player1');
			expect(next.player1Deck).toHaveLength(3);
		});

		it('treats Ace as lowest when acesHigh is false', () => {
			expect(getCardRankValue(makeCard(1), false)).toBe(1);
			const state = makeCustomState(
				[makeCard(1, 'spades'), makeCard(2, 'clubs')],
				[makeCard(2, 'hearts'), makeCard(3, 'diamonds')],
				{ acesHigh: false, collectionOrder: 'fixed' },
			);

			const next = resolveFlip(state);
			expect(next.lastWinner).toBe('player2');
			expect(next.player2Deck).toHaveLength(3);
		});
	});

	describe('War tiebreaker (1-burn and 3-burn) and chained Wars', () => {
		it('enters War on a tie and resolves a 1-burn War in one step', () => {
			const state = makeCustomState(
				[makeCard(8, 'spades'), makeCard(2, 'clubs'), makeCard(12, 'hearts'), makeCard(5, 'diamonds')],
				[makeCard(8, 'hearts'), makeCard(3, 'spades'), makeCard(6, 'clubs'), makeCard(4, 'diamonds')],
				{ warBurnCount: 1, collectionOrder: 'fixed' },
			);

			const afterTie = resolveFlip(state);
			expect(afterTie.inWar).toBe(true);
			expect(afterTie.warDepth).toBe(1);
			expect(afterTie.potCards).toHaveLength(2);
			expect(afterTie.lastWinner).toBe('tie');

			const afterWar = resolveFlip(afterTie);
			expect(afterWar.inWar).toBe(false);
			expect(afterWar.warDepth).toBe(0);
			expect(afterWar.lastWinner).toBe('player1');
			expect(afterWar.player1BurnCards).toHaveLength(1);
			expect(afterWar.player2BurnCards).toHaveLength(1);
			expect(afterWar.player1Card?.rank).toBe(12);
			expect(afterWar.player2Card?.rank).toBe(6);
			expect(afterWar.lastPotSize).toBe(6);
			expect(afterWar.player1Deck).toHaveLength(7);
			expect(afterWar.player2Deck).toHaveLength(1);
		});

		it('resolves a 3-burn War in one step', () => {
			const state = makeCustomState(
				[
					makeCard(9, 'spades'),
					makeCard(2, 'spades'),
					makeCard(3, 'spades'),
					makeCard(4, 'spades'),
					makeCard(13, 'spades'),
					makeCard(5, 'spades'),
				],
				[
					makeCard(9, 'hearts'),
					makeCard(2, 'hearts'),
					makeCard(3, 'hearts'),
					makeCard(4, 'hearts'),
					makeCard(11, 'hearts'),
					makeCard(5, 'hearts'),
				],
				{ warBurnCount: 3, collectionOrder: 'fixed' },
			);

			const afterTie = resolveFlip(state);
			expect(afterTie.inWar).toBe(true);

			const afterWar = resolveFlip(afterTie);
			expect(afterWar.inWar).toBe(false);
			expect(afterWar.lastWinner).toBe('player1');
			expect(afterWar.player1BurnCards).toHaveLength(3);
			expect(afterWar.player2BurnCards).toHaveLength(3);
			expect(afterWar.lastPotSize).toBe(10);
			expect(afterWar.player1Deck).toHaveLength(11);
			expect(afterWar.player2Deck).toHaveLength(1);
		});

		it('supports chained Wars when deciding cards also tie', () => {
			const state = makeCustomState(
				[
					makeCard(7, 'spades'),
					makeCard(2, 'spades'),
					makeCard(10, 'spades'),
					makeCard(3, 'spades'),
					makeCard(13, 'spades'),
					makeCard(4, 'spades'),
				],
				[
					makeCard(7, 'hearts'),
					makeCard(2, 'hearts'),
					makeCard(10, 'hearts'),
					makeCard(3, 'hearts'),
					makeCard(5, 'hearts'),
					makeCard(4, 'hearts'),
				],
				{ warBurnCount: 1, collectionOrder: 'fixed' },
			);

			const tie1 = resolveFlip(state);
			expect(tie1.inWar).toBe(true);
			expect(tie1.warDepth).toBe(1);

			const tie2 = resolveFlip(tie1);
			expect(tie2.inWar).toBe(true);
			expect(tie2.warDepth).toBe(2);
			expect(tie2.maxWarDepth).toBe(2);
			expect(tie2.potCards).toHaveLength(6);

			const resolved = resolveFlip(tie2);
			expect(resolved.inWar).toBe(false);
			expect(resolved.warDepth).toBe(0);
			expect(resolved.maxWarDepth).toBe(2);
			expect(resolved.lastWinner).toBe('player1');
			expect(resolved.lastPotSize).toBe(10);
			expect(resolved.player1Deck).toHaveLength(11);
			expect(resolved.player2Deck).toHaveLength(1);
		});
	});

	describe('shortDeckRule: all-in vs lose', () => {
		it('plays last card face-up when short under all-in rule', () => {
			const state = makeCustomState(
				[makeCard(6, 'spades'), makeCard(1, 'spades')], // only 1 card left after tie!
				[
					makeCard(6, 'hearts'),
					makeCard(2, 'hearts'),
					makeCard(3, 'hearts'),
					makeCard(4, 'hearts'),
					makeCard(10, 'hearts'),
					makeCard(5, 'hearts'),
				],
				{ warBurnCount: 3, shortDeckRule: 'all-in', acesHigh: true, collectionOrder: 'fixed' },
			);

			const tie = resolveFlip(state);
			expect(tie.inWar).toBe(true);

			const resolved = resolveFlip(tie);
			expect(resolved.inWar).toBe(false);
			expect(resolved.lastWinner).toBe('player1');
			expect(resolved.player1BurnCards).toHaveLength(0);
			expect(resolved.player2BurnCards).toHaveLength(3);
			expect(resolved.player1Card?.rank).toBe(1);
			expect(resolved.matchWinner).toBeNull();
			expect(resolved.player1Deck).toHaveLength(7);
		});

		it('immediately loses the match when short under lose rule', () => {
			const state = makeCustomState(
				[makeCard(6, 'spades'), makeCard(1, 'spades')], // only 1 card left after tie (< 4 needed for 3-burn)
				[
					makeCard(6, 'hearts'),
					makeCard(2, 'hearts'),
					makeCard(3, 'hearts'),
					makeCard(4, 'hearts'),
					makeCard(10, 'hearts'),
					makeCard(5, 'hearts'),
				],
				{ warBurnCount: 3, shortDeckRule: 'lose', collectionOrder: 'fixed' },
			);

			const tie = resolveFlip(state);
			expect(tie.inWar).toBe(true);

			const resolved = resolveFlip(tie);
			expect(resolved.inWar).toBe(false);
			expect(resolved.matchWinner).toBe('player2');
			expect(resolved.player1Deck).toHaveLength(0);
			expect(resolved.player2Deck).toHaveLength(8);
		});
	});

	describe('collectionOrder: shuffled vs fixed', () => {
		it('preserves deterministic fixed order when collectionOrder is fixed', () => {
			const p1Card = makeCard(11, 'spades');
			const p2Card = makeCard(5, 'hearts');
			const state = makeCustomState([p1Card, makeCard(2, 'clubs')], [p2Card, makeCard(3, 'diamonds')], {
				collectionOrder: 'fixed',
			});

			const next = resolveFlip(state);
			expect(next.player1Deck.slice(-2).map((c) => c.id)).toEqual([p1Card.id, p2Card.id]);
			expect(next.player1Deck.every((c) => !c.faceUp)).toBe(true);
		});

		it('shuffles collected cards deterministically when collectionOrder is shuffled', () => {
			const state = makeCustomState(
				[
					makeCard(9, 'spades'),
					makeCard(2, 'spades'),
					makeCard(3, 'spades'),
					makeCard(4, 'spades'),
					makeCard(13, 'spades'),
					makeCard(5, 'spades'),
				],
				[
					makeCard(9, 'hearts'),
					makeCard(2, 'hearts'),
					makeCard(3, 'hearts'),
					makeCard(4, 'hearts'),
					makeCard(10, 'hearts'),
					makeCard(5, 'hearts'),
				],
				{ ...DEFAULT_WAR_CONFIG, warBurnCount: 3, collectionOrder: 'shuffled' },
				99,
			);

			const resolvedA = resolveFlip(resolveFlip(state));
			const resolvedB = resolveFlip(resolveFlip(state));

			expect(resolvedA.player1Deck.map((c) => c.id)).toEqual(resolvedB.player1Deck.map((c) => c.id));
			expect(resolvedA.rngStep).toBe(1);
			// Compare against fixed order to confirm shuffled actually permutes the 10-card pot
			const fixedState = { ...state, config: { ...state.config, collectionOrder: 'fixed' as const } };
			const resolvedFixed = resolveFlip(resolveFlip(fixedState));
			expect(resolvedA.player1Deck.map((c) => c.id)).not.toEqual(resolvedFixed.player1Deck.map((c) => c.id));
		});
	});

	describe('endCondition triggers', () => {
		it('triggers classic victory when opponent runs out of cards', () => {
			const state = makeCustomState([makeCard(12, 'spades')], [makeCard(4, 'hearts')], {
				endCondition: 'classic',
			});

			const next = resolveFlip(state);
			expect(next.matchWinner).toBe('player1');
			expect(next.player1Deck).toHaveLength(2);
			expect(next.player2Deck).toHaveLength(0);
		});

		it('triggers round-limit victory based on deck size', () => {
			const state = makeCustomState(
				[makeCard(10, 'spades'), makeCard(9, 'clubs'), makeCard(8, 'diamonds')],
				[makeCard(3, 'hearts'), makeCard(4, 'spades'), makeCard(5, 'clubs')],
				{ endCondition: 'round-limit', roundLimit: 2 },
			);

			const round1 = resolveFlip(state);
			expect(round1.matchWinner).toBeNull();
			expect(round1.roundCount).toBe(1);

			const round2 = resolveFlip(round1);
			expect(round2.roundCount).toBe(2);
			expect(round2.matchWinner).toBe('player1');
		});

		it('triggers round-limit draw when both players have equal cards at limit', () => {
			const state = makeCustomState(
				[makeCard(10, 'spades'), makeCard(2, 'clubs'), makeCard(8, 'diamonds')],
				[makeCard(3, 'hearts'), makeCard(9, 'spades'), makeCard(5, 'clubs')],
				{ endCondition: 'round-limit', roundLimit: 2 },
			);

			const round2 = resolveFlip(resolveFlip(state));
			expect(round2.roundCount).toBe(2);
			expect(round2.player1Deck).toHaveLength(3);
			expect(round2.player2Deck).toHaveLength(3);
			expect(round2.matchWinner).toBe('draw');
		});

		it('triggers card-target victory when a player reaches target count', () => {
			const base = initGame({ endCondition: 'card-target', cardTarget: 27, collectionOrder: 'fixed' }, 10);
			// Ensure player 1 wins the first flip (26 -> 27)
			const rigged: WarState = {
				...base,
				player1Deck: [makeCard(13, 'spades'), ...base.player1Deck.slice(1)],
				player2Deck: [makeCard(2, 'hearts'), ...base.player2Deck.slice(1)],
			};

			const next = resolveFlip(rigged);
			expect(next.player1Deck).toHaveLength(27);
			expect(next.matchWinner).toBe('player1');
		});
	});
});
