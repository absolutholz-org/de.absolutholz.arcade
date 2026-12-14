import type { BaseCard } from './deck';

export const FRENCH_SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
export type FrenchSuit = (typeof FRENCH_SUITS)[number];

export const FRENCH_RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;
export type FrenchRank = (typeof FRENCH_RANKS)[number];

export type FrenchColor = 'black' | 'red';

export type FrenchRunRule = 'alternating-color' | 'same-suit' | 'any-suit';

export interface FrenchCard extends BaseCard<'french'> {
	readonly suit: FrenchSuit;
	readonly rank: FrenchRank;
}

export interface FrenchJokerCard extends BaseCard<'french-joker'> {
	readonly color: FrenchColor;
	readonly isJoker: true;
}

export type FrenchDeckCard = FrenchCard | FrenchJokerCard;

export interface FrenchDeckOptions {
	/** Copies of each included suit (default: 1 -> 52 cards; Spider 1-suit uses suits: ['spades'], copiesPerSuit: 8 -> 104 cards) */
	readonly copiesPerSuit?: number;
	/** Subset of suits (default: all 4 French suits) */
	readonly suits?: readonly FrenchSuit[];
	/** Subset of ranks (default: 1..13; e.g., Euchre passes [9, 10, 11, 12, 13, 1] -> 24 cards) */
	readonly ranks?: readonly FrenchRank[];
	/** Optional jokers count for future trick-taking / rummy variants (default: 0) */
	readonly jokers?: number;
	/** Initial faceUp state (default: false) */
	readonly faceUp?: boolean;
}

const RANK_COUNT = FRENCH_RANKS.length;

/**
 * Type guard identifying a joker card within a French deck that includes jokers.
 */
export function isFrenchJoker(card: FrenchDeckCard): card is FrenchJokerCard {
	return card.kind === 'french-joker';
}

/**
 * Builds a French-suited deck supporting standard 52-card decks, multi-decks (e.g. Spider 104),
 * stripped decks (e.g. Skat 32, Euchre 24), and optional jokers (e.g. 54-card deck).
 */
export function createFrenchDeck(
	options?: Omit<FrenchDeckOptions, 'jokers'> & { readonly jokers?: 0 | undefined },
): FrenchCard[];
export function createFrenchDeck(options: FrenchDeckOptions & { readonly jokers: number }): FrenchDeckCard[];
export function createFrenchDeck(options?: FrenchDeckOptions): FrenchDeckCard[];
export function createFrenchDeck(options: FrenchDeckOptions = {}): FrenchDeckCard[] {
	const { copiesPerSuit = 1, suits = FRENCH_SUITS, ranks = FRENCH_RANKS, jokers = 0, faceUp = false } = options;

	if (!Number.isInteger(copiesPerSuit) || copiesPerSuit < 0) {
		throw new RangeError(`copiesPerSuit must be a non-negative integer, received ${copiesPerSuit}.`);
	}

	if (!Number.isInteger(jokers) || jokers < 0) {
		throw new RangeError(`jokers must be a non-negative integer, received ${jokers}.`);
	}

	const deck: FrenchDeckCard[] = [];

	for (let deckIndex = 0; deckIndex < copiesPerSuit; deckIndex += 1) {
		for (const suit of suits) {
			for (const rank of ranks) {
				deck.push({
					id: `${deckIndex}-${suit}-${rank}`,
					kind: 'french',
					suit,
					rank,
					faceUp,
					deckIndex,
				});
			}
		}
	}

	for (let jokerIndex = 0; jokerIndex < jokers; jokerIndex += 1) {
		deck.push({
			id: `joker-${jokerIndex}`,
			kind: 'french-joker',
			color: jokerIndex % 2 === 0 ? 'red' : 'black',
			isJoker: true,
			faceUp,
			deckIndex: Math.floor(jokerIndex / 2),
		});
	}

	return deck;
}

/**
 * Returns the traditional two-color family (`'red'` or `'black'`) for a French suit.
 */
export function getFrenchSuitColor(suit: FrenchSuit): FrenchColor {
	return suit === 'hearts' || suit === 'diamonds' ? 'red' : 'black';
}

/**
 * Returns true when two French cards have opposite traditional suit colors (red vs black).
 */
export function isAlternatingFrenchColor(first: Pick<FrenchCard, 'suit'>, second: Pick<FrenchCard, 'suit'>): boolean {
	return getFrenchSuitColor(first.suit) !== getFrenchSuitColor(second.suit);
}

/**
 * Returns true when two French cards share the same suit.
 */
export function isSameFrenchSuit(first: Pick<FrenchCard, 'suit'>, second: Pick<FrenchCard, 'suit'>): boolean {
	return first.suit === second.suit;
}

/**
 * Returns true when `higher` is exactly `step` ranks above `lower`.
 * When `allowWrap` is true, Ace (1) and King (13) wrap cyclically (e.g. TriPeaks).
 */
export function isRankStep(lower: FrenchRank, higher: FrenchRank, step = 1, allowWrap = false): boolean {
	if (!allowWrap) {
		return higher - lower === step;
	}

	const normalizedDiff = (((higher - lower) % RANK_COUNT) + RANK_COUNT) % RANK_COUNT;
	const normalizedStep = ((step % RANK_COUNT) + RANK_COUNT) % RANK_COUNT;
	return normalizedDiff === normalizedStep;
}

/**
 * Returns true when `cards` is a non-empty descending run (each card 1 rank below the previous)
 * that satisfies the given suit/color matching rule.
 */
export function isValidFrenchRun(cards: readonly Pick<FrenchCard, 'suit' | 'rank'>[], rule: FrenchRunRule): boolean {
	if (cards.length === 0) {
		return false;
	}

	for (let index = 0; index < cards.length - 1; index += 1) {
		const current = cards[index] as Pick<FrenchCard, 'suit' | 'rank'>;
		const next = cards[index + 1] as Pick<FrenchCard, 'suit' | 'rank'>;

		if (!isRankStep(next.rank, current.rank, 1, false)) {
			return false;
		}

		if (rule === 'alternating-color' && !isAlternatingFrenchColor(current, next)) {
			return false;
		}

		if (rule === 'same-suit' && !isSameFrenchSuit(current, next)) {
			return false;
		}
	}

	return true;
}
