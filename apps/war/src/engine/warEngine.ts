import { flipCard, shuffleCards } from '@arcade/lib-cards/deck';
import { createFrenchDeck, type FrenchCard } from '@arcade/lib-cards/french';
import { createSeededRng, generateDealSeed } from '@arcade/lib-cards/rng';
import { DEFAULT_WAR_CONFIG, type MatchWinner, type PlayerId, type WarConfig, type WarState } from './types';

/**
 * Returns the numeric comparison value of a French card under the active Aces rule.
 * When `acesHigh` is true, Ace (rank 1) evaluates to 14; otherwise it evaluates to 1.
 */
export function getCardRankValue(card: Pick<FrenchCard, 'rank'>, acesHigh: boolean): number {
	if (acesHigh && card.rank === 1) {
		return 14;
	}
	return card.rank;
}

/**
 * Normalizes a partial WarConfig with canonical defaults.
 */
export function normalizeWarConfig(config?: Partial<WarConfig>): WarConfig {
	return {
		acesHigh: config?.acesHigh ?? DEFAULT_WAR_CONFIG.acesHigh,
		warBurnCount: config?.warBurnCount === 1 ? 1 : DEFAULT_WAR_CONFIG.warBurnCount,
		shortDeckRule: config?.shortDeckRule === 'lose' ? 'lose' : DEFAULT_WAR_CONFIG.shortDeckRule,
		collectionOrder: config?.collectionOrder === 'fixed' ? 'fixed' : DEFAULT_WAR_CONFIG.collectionOrder,
		endCondition:
			config?.endCondition === 'round-limit' || config?.endCondition === 'card-target'
				? config.endCondition
				: DEFAULT_WAR_CONFIG.endCondition,
		roundLimit:
			typeof config?.roundLimit === 'number' && Number.isFinite(config.roundLimit) && config.roundLimit >= 1
				? Math.floor(config.roundLimit)
				: DEFAULT_WAR_CONFIG.roundLimit,
		cardTarget:
			typeof config?.cardTarget === 'number' && Number.isFinite(config.cardTarget) && config.cardTarget >= 27
				? Math.min(52, Math.floor(config.cardTarget))
				: DEFAULT_WAR_CONFIG.cardTarget,
	};
}

/**
 * Creates a fresh deterministic 2-player War state with a 52-card French deck dealt evenly (26/26).
 */
export function initGame(config?: Partial<WarConfig>, seed?: number): WarState {
	const resolvedConfig = normalizeWarConfig(config);
	const resolvedSeed = seed !== undefined && Number.isFinite(seed) ? Math.floor(seed) : generateDealSeed();
	const rng = createSeededRng(resolvedSeed);
	const deck = shuffleCards(createFrenchDeck({ faceUp: false }), rng);

	const player1Deck: FrenchCard[] = [];
	const player2Deck: FrenchCard[] = [];

	for (let index = 0; index < deck.length; index += 1) {
		const card = deck[index];
		if (!card) continue;
		if (index % 2 === 0) {
			player1Deck.push(card);
		} else {
			player2Deck.push(card);
		}
	}

	return {
		config: resolvedConfig,
		seed: resolvedSeed,
		rngStep: 0,
		player1Deck,
		player2Deck,
		player1Card: null,
		player2Card: null,
		player1BurnCards: [],
		player2BurnCards: [],
		potCards: [],
		lastPotSize: 0,
		inWar: false,
		warDepth: 0,
		maxWarDepth: 0,
		warsTriggered: 0,
		roundCount: 0,
		lastWinner: null,
		matchWinner: null,
	};
}

function prepareCollectedCards(
	cards: readonly FrenchCard[],
	winner: PlayerId,
	config: WarConfig,
	seed: number,
	rngStep: number,
): { readonly collected: readonly FrenchCard[]; readonly nextRngStep: number } {
	const faceDownCards = cards.map((card) => flipCard(card, false));
	if (config.collectionOrder === 'shuffled') {
		const rng = createSeededRng((seed ^ Math.imul(rngStep + 1, 0x9e3779b1)) | 0);
		return {
			collected: shuffleCards(faceDownCards, rng),
			nextRngStep: rngStep + 1,
		};
	}

	// Fixed deterministic order: winner's card(s) first for two-card clashes, preserved order for larger pots.
	if (faceDownCards.length === 2 && winner === 'player2') {
		const first = faceDownCards[0];
		const second = faceDownCards[1];
		if (first && second) {
			return { collected: [second, first], nextRngStep: rngStep };
		}
	}

	return { collected: faceDownCards, nextRngStep: rngStep };
}

function evaluateEndCondition(
	player1Count: number,
	player2Count: number,
	roundCount: number,
	config: WarConfig,
): MatchWinner {
	if (player1Count === 0 && player2Count === 0) {
		return 'draw';
	}
	if (player1Count === 0) {
		return 'player2';
	}
	if (player2Count === 0) {
		return 'player1';
	}

	if (config.endCondition === 'card-target') {
		const target = config.cardTarget;
		const p1Reached = player1Count >= target;
		const p2Reached = player2Count >= target;
		if (p1Reached && p2Reached) {
			if (player1Count > player2Count) return 'player1';
			if (player2Count > player1Count) return 'player2';
			return 'draw';
		}
		if (p1Reached) return 'player1';
		if (p2Reached) return 'player2';
	}

	if (config.endCondition === 'round-limit' && roundCount >= config.roundLimit) {
		if (player1Count > player2Count) return 'player1';
		if (player2Count > player1Count) return 'player2';
		return 'draw';
	}

	return null;
}

/**
 * Advances the War state machine by one simultaneous flip.
 * - During normal play, flips both players' top cards and either awards the pot or enters War on a tie.
 * - During an active War (`inWar: true`), places `warBurnCount` face-down burn cards (respecting `shortDeckRule`)
 *   plus each player's deciding face-up card and resolves the entire pot in one step (supporting chained Wars).
 */
export function resolveFlip(state: WarState): WarState {
	if (state.matchWinner !== null) {
		return state;
	}

	const { config } = state;

	if (!state.inWar) {
		const p1Top = state.player1Deck[0];
		const p2Top = state.player2Deck[0];

		if (!p1Top || !p2Top) {
			const matchWinner: MatchWinner = !p1Top && !p2Top ? 'draw' : !p1Top ? 'player2' : 'player1';
			return {
				...state,
				matchWinner,
			};
		}

		const p1Card = flipCard(p1Top, true);
		const p2Card = flipCard(p2Top, true);
		const remainingP1 = state.player1Deck.slice(1);
		const remainingP2 = state.player2Deck.slice(1);
		const nextRoundCount = state.roundCount + 1;
		const pot: readonly FrenchCard[] = [p1Card, p2Card];

		const p1Value = getCardRankValue(p1Card, config.acesHigh);
		const p2Value = getCardRankValue(p2Card, config.acesHigh);

		if (p1Value !== p2Value) {
			const winner: PlayerId = p1Value > p2Value ? 'player1' : 'player2';
			const { collected, nextRngStep } = prepareCollectedCards(pot, winner, config, state.seed, state.rngStep);
			const nextP1Deck = winner === 'player1' ? [...remainingP1, ...collected] : remainingP1;
			const nextP2Deck = winner === 'player2' ? [...remainingP2, ...collected] : remainingP2;
			const matchWinner = evaluateEndCondition(nextP1Deck.length, nextP2Deck.length, nextRoundCount, config);

			return {
				...state,
				rngStep: nextRngStep,
				player1Deck: nextP1Deck,
				player2Deck: nextP2Deck,
				player1Card: p1Card,
				player2Card: p2Card,
				player1BurnCards: [],
				player2BurnCards: [],
				potCards: [],
				lastPotSize: pot.length,
				inWar: false,
				warDepth: 0,
				roundCount: nextRoundCount,
				lastWinner: winner,
				matchWinner,
			};
		}

		// Tie -> Trigger War
		const nextWarsTriggered = state.warsTriggered + 1;
		const nextMaxWarDepth = Math.max(state.maxWarDepth, 1);

		// If either player has zero cards left to contest the War, resolve immediately.
		if (remainingP1.length === 0 || remainingP2.length === 0) {
			if (remainingP1.length === 0 && remainingP2.length === 0) {
				return {
					...state,
					player1Deck: [],
					player2Deck: [],
					player1Card: p1Card,
					player2Card: p2Card,
					player1BurnCards: [],
					player2BurnCards: [],
					potCards: pot,
					lastPotSize: pot.length,
					inWar: false,
					warDepth: 1,
					maxWarDepth: nextMaxWarDepth,
					warsTriggered: nextWarsTriggered,
					roundCount: nextRoundCount,
					lastWinner: 'tie',
					matchWinner: 'draw',
				};
			}

			const winner: PlayerId = remainingP1.length === 0 ? 'player2' : 'player1';
			const { collected, nextRngStep } = prepareCollectedCards(pot, winner, config, state.seed, state.rngStep);
			const nextP1Deck = winner === 'player1' ? [...remainingP1, ...collected] : remainingP1;
			const nextP2Deck = winner === 'player2' ? [...remainingP2, ...collected] : remainingP2;

			return {
				...state,
				rngStep: nextRngStep,
				player1Deck: nextP1Deck,
				player2Deck: nextP2Deck,
				player1Card: p1Card,
				player2Card: p2Card,
				player1BurnCards: [],
				player2BurnCards: [],
				potCards: [],
				lastPotSize: pot.length,
				inWar: false,
				warDepth: 0,
				maxWarDepth: nextMaxWarDepth,
				warsTriggered: nextWarsTriggered,
				roundCount: nextRoundCount,
				lastWinner: winner,
				matchWinner: winner,
			};
		}

		return {
			...state,
			player1Deck: remainingP1,
			player2Deck: remainingP2,
			player1Card: p1Card,
			player2Card: p2Card,
			player1BurnCards: [],
			player2BurnCards: [],
			potCards: pot,
			lastPotSize: pot.length,
			inWar: true,
			warDepth: 1,
			maxWarDepth: nextMaxWarDepth,
			warsTriggered: nextWarsTriggered,
			roundCount: nextRoundCount,
			lastWinner: 'tie',
			matchWinner: null,
		};
	}

	// Active War resolution
	const requiredForFullWar = config.warBurnCount + 1;
	const p1Count = state.player1Deck.length;
	const p2Count = state.player2Deck.length;

	if (config.shortDeckRule === 'lose') {
		const p1Short = p1Count < requiredForFullWar;
		const p2Short = p2Count < requiredForFullWar;

		if (p1Short || p2Short) {
			if (p1Short && p2Short) {
				if (p1Count === p2Count) {
					return {
						...state,
						inWar: false,
						matchWinner: 'draw',
					};
				}
				const winner: PlayerId = p1Count > p2Count ? 'player1' : 'player2';
				const fullPot = [...state.potCards, ...state.player1Deck, ...state.player2Deck];
				const { collected, nextRngStep } = prepareCollectedCards(
					fullPot,
					winner,
					config,
					state.seed,
					state.rngStep,
				);
				return {
					...state,
					rngStep: nextRngStep,
					player1Deck: winner === 'player1' ? collected : [],
					player2Deck: winner === 'player2' ? collected : [],
					potCards: [],
					lastPotSize: fullPot.length,
					inWar: false,
					warDepth: 0,
					lastWinner: winner,
					matchWinner: winner,
				};
			}

			const winner: PlayerId = p1Short ? 'player2' : 'player1';
			const loserCards = p1Short ? state.player1Deck : state.player2Deck;
			const winnerDeck = p1Short ? state.player2Deck : state.player1Deck;
			const fullPot = [...state.potCards, ...loserCards];
			const { collected, nextRngStep } = prepareCollectedCards(
				fullPot,
				winner,
				config,
				state.seed,
				state.rngStep,
			);

			return {
				...state,
				rngStep: nextRngStep,
				player1Deck: winner === 'player1' ? [...winnerDeck, ...collected] : [],
				player2Deck: winner === 'player2' ? [...winnerDeck, ...collected] : [],
				potCards: [],
				lastPotSize: fullPot.length,
				inWar: false,
				warDepth: 0,
				lastWinner: winner,
				matchWinner: winner,
			};
		}
	}

	// All-in (or both players have enough cards for a full War)
	if (p1Count === 0 || p2Count === 0) {
		const matchWinner: MatchWinner =
			p1Count === 0 && p2Count === 0 ? 'draw' : p1Count === 0 ? 'player2' : 'player1';
		return {
			...state,
			inWar: false,
			matchWinner,
		};
	}

	const p1BurnLength = Math.min(config.warBurnCount, p1Count - 1);
	const p2BurnLength = Math.min(config.warBurnCount, p2Count - 1);

	const p1Burns = state.player1Deck.slice(0, p1BurnLength).map((card) => flipCard(card, false));
	const p2Burns = state.player2Deck.slice(0, p2BurnLength).map((card) => flipCard(card, false));

	const p1DeciderRaw = state.player1Deck[p1BurnLength];
	const p2DeciderRaw = state.player2Deck[p2BurnLength];

	if (!p1DeciderRaw || !p2DeciderRaw) {
		return {
			...state,
			inWar: false,
			matchWinner: 'draw',
		};
	}

	const p1Decider = flipCard(p1DeciderRaw, true);
	const p2Decider = flipCard(p2DeciderRaw, true);
	const remainingP1 = state.player1Deck.slice(p1BurnLength + 1);
	const remainingP2 = state.player2Deck.slice(p2BurnLength + 1);

	const newPot: readonly FrenchCard[] = [...state.potCards, ...p1Burns, ...p2Burns, p1Decider, p2Decider];
	const p1Value = getCardRankValue(p1Decider, config.acesHigh);
	const p2Value = getCardRankValue(p2Decider, config.acesHigh);

	if (p1Value !== p2Value) {
		const winner: PlayerId = p1Value > p2Value ? 'player1' : 'player2';
		const { collected, nextRngStep } = prepareCollectedCards(newPot, winner, config, state.seed, state.rngStep);
		const nextP1Deck = winner === 'player1' ? [...remainingP1, ...collected] : remainingP1;
		const nextP2Deck = winner === 'player2' ? [...remainingP2, ...collected] : remainingP2;
		const matchWinner = evaluateEndCondition(nextP1Deck.length, nextP2Deck.length, state.roundCount, config);

		return {
			...state,
			rngStep: nextRngStep,
			player1Deck: nextP1Deck,
			player2Deck: nextP2Deck,
			player1Card: p1Decider,
			player2Card: p2Decider,
			player1BurnCards: p1Burns,
			player2BurnCards: p2Burns,
			potCards: [],
			lastPotSize: newPot.length,
			inWar: false,
			warDepth: 0,
			lastWinner: winner,
			matchWinner,
		};
	}

	// Chained War!
	const nextWarDepth = state.warDepth + 1;
	const nextMaxWarDepth = Math.max(state.maxWarDepth, nextWarDepth);
	const nextWarsTriggered = state.warsTriggered + 1;

	if (remainingP1.length === 0 || remainingP2.length === 0) {
		if (remainingP1.length === 0 && remainingP2.length === 0) {
			return {
				...state,
				player1Deck: [],
				player2Deck: [],
				player1Card: p1Decider,
				player2Card: p2Decider,
				player1BurnCards: p1Burns,
				player2BurnCards: p2Burns,
				potCards: newPot,
				lastPotSize: newPot.length,
				inWar: false,
				warDepth: nextWarDepth,
				maxWarDepth: nextMaxWarDepth,
				warsTriggered: nextWarsTriggered,
				lastWinner: 'tie',
				matchWinner: 'draw',
			};
		}

		const winner: PlayerId = remainingP1.length === 0 ? 'player2' : 'player1';
		const { collected, nextRngStep } = prepareCollectedCards(newPot, winner, config, state.seed, state.rngStep);
		const nextP1Deck = winner === 'player1' ? [...remainingP1, ...collected] : remainingP1;
		const nextP2Deck = winner === 'player2' ? [...remainingP2, ...collected] : remainingP2;

		return {
			...state,
			rngStep: nextRngStep,
			player1Deck: nextP1Deck,
			player2Deck: nextP2Deck,
			player1Card: p1Decider,
			player2Card: p2Decider,
			player1BurnCards: p1Burns,
			player2BurnCards: p2Burns,
			potCards: [],
			lastPotSize: newPot.length,
			inWar: false,
			warDepth: 0,
			maxWarDepth: nextMaxWarDepth,
			warsTriggered: nextWarsTriggered,
			lastWinner: winner,
			matchWinner: winner,
		};
	}

	return {
		...state,
		player1Deck: remainingP1,
		player2Deck: remainingP2,
		player1Card: p1Decider,
		player2Card: p2Decider,
		player1BurnCards: p1Burns,
		player2BurnCards: p2Burns,
		potCards: newPot,
		lastPotSize: newPot.length,
		inWar: true,
		warDepth: nextWarDepth,
		maxWarDepth: nextMaxWarDepth,
		warsTriggered: nextWarsTriggered,
		lastWinner: 'tie',
		matchWinner: null,
	};
}
