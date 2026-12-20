import type { RandomGenerator } from './rng';

export interface BaseCard<TKind extends string = string> {
	readonly id: string;
	readonly kind: TKind;
	readonly faceUp: boolean;
	readonly deckIndex: number;
}

/**
 * Returns a new array shuffled with an unbiased Fisher-Yates (Durstenfeld) algorithm.
 * Does not mutate the input array.
 */
export function shuffleCards<T>(cards: readonly T[], rng: RandomGenerator): T[] {
	const result = [...cards];

	for (let index = result.length - 1; index > 0; index -= 1) {
		const sample = rng();
		if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
			throw new RangeError(`RNG must return a finite float in [0, 1), received ${sample}.`);
		}

		const swapIndex = Math.floor(sample * (index + 1));
		const current = result[index] as T;
		result[index] = result[swapIndex] as T;
		result[swapIndex] = current;
	}

	return result;
}

/**
 * Returns a new deck containing only cards that satisfy `predicate`.
 */
export function filterDeck<T>(cards: readonly T[], predicate: (card: T) => boolean): T[] {
	return cards.filter(predicate);
}

/**
 * Returns a card with its `faceUp` state set to `faceUp` (or toggled when omitted).
 * Preserves reference equality when the resulting state is unchanged.
 */
export function flipCard<T extends BaseCard>(card: T, faceUp?: boolean): T {
	const nextFaceUp = faceUp ?? !card.faceUp;
	if (nextFaceUp === card.faceUp) {
		return card;
	}

	return {
		...card,
		faceUp: nextFaceUp,
	};
}
