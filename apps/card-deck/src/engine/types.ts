import type { FrenchDeckCard, FrenchDeckOptions } from '@arcade/lib-cards/french';

/**
 * Supported French deck presets for the tabletop Card Deck utility.
 */
export const DECK_PRESET_IDS = ['standard-52', 'jokers-54', 'double-104', 'skat-32', 'euchre-24'] as const;

export type DeckPresetId = (typeof DECK_PRESET_IDS)[number];

/**
 * Minimum and maximum number of cards dealt in a single hand spread.
 */
export const MIN_HAND_SIZE = 2;
export const MAX_HAND_SIZE = 7;
export const DEFAULT_HAND_SIZE = 5;

/**
 * Face-up vs face-down (tap-to-peek) dealing mode for pass-and-play table games.
 */
export type DealFaceMode = 'face-up' | 'face-down';

/**
 * Static preset configuration mapping a preset identifier to its deck options and total card count.
 */
export interface DeckPresetConfig {
	readonly id: DeckPresetId;
	readonly totalCards: number;
	readonly options: FrenchDeckOptions;
}

/**
 * A card currently dealt onto the active stage hand, with an individual peek/reveal flag.
 */
export interface HandCard {
	readonly card: FrenchDeckCard;
	readonly revealed: boolean;
}

/**
 * Pure immutable state of the tabletop Card Deck shoe.
 */
export interface CardDeckState {
	readonly presetId: DeckPresetId;
	readonly seed: number;
	/** Remaining undealt cards in the shoe (index 0 is the top card to draw next). */
	readonly shoe: readonly FrenchDeckCard[];
	/** Cards currently displayed on the active stage (1 card from Draw 1, or N cards from Deal Hand). */
	readonly hand: readonly HandCard[];
	/** Chronological history of previously drawn cards (oldest first, most recently discarded last). */
	readonly discard: readonly FrenchDeckCard[];
	/** Preferred hand size (2–7) for the Deal Hand action. */
	readonly dealCount: number;
	/** Whether dealt hands start face-up or face-down (tap to peek). */
	readonly dealFaceMode: DealFaceMode;
	/** Whether to render cards in accessible four-color suit mode. */
	readonly fourColor: boolean;
	/** Total number of draw/deal operations performed since the last shuffle. */
	readonly drawCount: number;
}

/**
 * Result of a single-card draw operation.
 */
export interface DrawOneResult {
	readonly state: CardDeckState;
	readonly drawn: FrenchDeckCard | null;
}

/**
 * Result of a multi-card hand deal operation.
 */
export interface DealHandResult {
	readonly state: CardDeckState;
	readonly dealt: readonly HandCard[];
}

/**
 * Serializable snapshot persisted in `@arcade/lib-storage` under `arcade::card-deck::shoeState`.
 */
export interface CardDeckSnapshot {
	readonly schemaVersion: 1;
	readonly state: CardDeckState;
	readonly updatedAt: number;
}
