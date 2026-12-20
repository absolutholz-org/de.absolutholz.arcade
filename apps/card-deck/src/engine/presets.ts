import { createFrenchDeck, type FrenchDeckCard } from '@arcade/lib-cards/french';
import { DECK_PRESET_IDS, type DeckPresetConfig, type DeckPresetId } from './types';

/**
 * Canonical deck presets supported by the Card Deck utility.
 */
export const DECK_PRESETS: Readonly<Record<DeckPresetId, DeckPresetConfig>> = {
	'standard-52': {
		id: 'standard-52',
		totalCards: 52,
		options: {},
	},
	'jokers-54': {
		id: 'jokers-54',
		totalCards: 54,
		options: {
			jokers: 2,
		},
	},
	'double-104': {
		id: 'double-104',
		totalCards: 104,
		options: {
			copiesPerSuit: 2,
		},
	},
	'skat-32': {
		id: 'skat-32',
		totalCards: 32,
		options: {
			ranks: [7, 8, 9, 10, 11, 12, 13, 1],
		},
	},
	'euchre-24': {
		id: 'euchre-24',
		totalCards: 24,
		options: {
			ranks: [9, 10, 11, 12, 13, 1],
		},
	},
};

const PRESET_ID_SET: ReadonlySet<string> = new Set(DECK_PRESET_IDS);

/**
 * Type guard verifying whether a string is a valid `DeckPresetId`.
 */
export function isDeckPresetId(value: unknown): value is DeckPresetId {
	return typeof value === 'string' && PRESET_ID_SET.has(value);
}

/**
 * Builds an unshuffled French deck matching the requested preset.
 */
export function createDeckForPreset(presetId: DeckPresetId): FrenchDeckCard[] {
	const config = DECK_PRESETS[presetId];
	return createFrenchDeck(config.options);
}
