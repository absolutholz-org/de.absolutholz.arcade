import { FRENCH_RANKS, FRENCH_SUITS, type FrenchDeckCard } from '@arcade/lib-cards/french';
import { createGameStorage } from '@arcade/lib-storage';
import { DECK_PRESETS, isDeckPresetId } from './presets';
import { clampHandSize } from './shoe';
import type { CardDeckSnapshot, CardDeckState, DealFaceMode, HandCard } from './types';

const STORAGE_APP_NAME = 'card-deck';
const SHOE_STATE_KEY = 'shoeState';

const cardDeckStorage = createGameStorage(STORAGE_APP_NAME);

const SUIT_SET: ReadonlySet<string> = new Set(FRENCH_SUITS);
const RANK_SET: ReadonlySet<number> = new Set(FRENCH_RANKS);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidFrenchDeckCard(value: unknown): value is FrenchDeckCard {
	if (!isPlainRecord(value)) return false;
	if (typeof value.id !== 'string' || value.id.length === 0) return false;
	if (typeof value.faceUp !== 'boolean') return false;
	if (typeof value.deckIndex !== 'number' || !Number.isInteger(value.deckIndex) || value.deckIndex < 0) return false;

	if (value.kind === 'french') {
		return (
			typeof value.suit === 'string' &&
			SUIT_SET.has(value.suit) &&
			typeof value.rank === 'number' &&
			RANK_SET.has(value.rank)
		);
	}

	if (value.kind === 'french-joker') {
		return value.isJoker === true && (value.color === 'red' || value.color === 'black');
	}

	return false;
}

function isValidHandCard(value: unknown): value is HandCard {
	if (!isPlainRecord(value)) return false;
	return typeof value.revealed === 'boolean' && isValidFrenchDeckCard(value.card);
}

function isValidDealFaceMode(value: unknown): value is DealFaceMode {
	return value === 'face-up' || value === 'face-down';
}

function isValidCardDeckState(value: unknown): value is CardDeckState {
	if (!isPlainRecord(value)) return false;
	if (!isDeckPresetId(value.presetId)) return false;
	if (typeof value.seed !== 'number' || !Number.isFinite(value.seed)) return false;
	if (!Array.isArray(value.shoe) || !value.shoe.every(isValidFrenchDeckCard)) return false;
	if (!Array.isArray(value.hand) || !value.hand.every(isValidHandCard)) return false;
	if (!Array.isArray(value.discard) || !value.discard.every(isValidFrenchDeckCard)) return false;
	if (typeof value.dealCount !== 'number' || !Number.isFinite(value.dealCount)) return false;
	if (!isValidDealFaceMode(value.dealFaceMode)) return false;
	if (typeof value.fourColor !== 'boolean') return false;
	if (typeof value.drawCount !== 'number' || !Number.isInteger(value.drawCount) || value.drawCount < 0) return false;

	// Verify card count conservation for the preset so corrupted storage never creates phantom/missing cards.
	const expectedTotal = DECK_PRESETS[value.presetId].totalCards;
	return value.shoe.length + value.hand.length + value.discard.length === expectedTotal;
}

/**
 * Loads the persisted shoe state from `arcade::card-deck::shoeState`.
 * Returns `null` when no saved state exists or when stored data fails schema validation.
 */
export async function loadCardDeckState(): Promise<CardDeckState | null> {
	try {
		const snapshot = await cardDeckStorage.get<CardDeckSnapshot>(SHOE_STATE_KEY);
		if (!isPlainRecord(snapshot) || snapshot.schemaVersion !== 1) {
			return null;
		}
		if (!isValidCardDeckState(snapshot.state)) {
			return null;
		}
		return {
			...snapshot.state,
			dealCount: clampHandSize(snapshot.state.dealCount),
		};
	} catch {
		return null;
	}
}

/**
 * Persists the active shoe state and preferences under `arcade::card-deck::shoeState`.
 */
export async function saveCardDeckState(state: CardDeckState): Promise<void> {
	const snapshot: CardDeckSnapshot = {
		schemaVersion: 1,
		state,
		updatedAt: Date.now(),
	};
	await cardDeckStorage.set(SHOE_STATE_KEY, snapshot);
}

/**
 * Clears persisted Card Deck shoe state.
 */
export async function clearCardDeckState(): Promise<void> {
	await cardDeckStorage.remove(SHOE_STATE_KEY);
}
