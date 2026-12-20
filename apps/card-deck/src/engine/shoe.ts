import { flipCard, shuffleCards } from '@arcade/lib-cards/deck';
import { createSeededRng, generateDealSeed, type RandomGenerator } from '@arcade/lib-cards/rng';
import { createDeckForPreset } from './presets';
import {
	type CardDeckState,
	DEFAULT_HAND_SIZE,
	type DealFaceMode,
	type DealHandResult,
	type DeckPresetId,
	type DrawOneResult,
	type HandCard,
	MAX_HAND_SIZE,
	MIN_HAND_SIZE,
} from './types';

const UINT32_RANGE = 0x1_0000_0000;

/**
 * Creates a cryptographically strong uniform [0, 1) generator using Web Crypto when available,
 * falling back to `Math.random` in restricted runtimes.
 */
export function createCryptoRandomGenerator(): RandomGenerator {
	if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
		const buffer = new Uint32Array(1);
		return (): number => {
			globalThis.crypto.getRandomValues(buffer);
			return (buffer[0] ?? 0) / UINT32_RANGE;
		};
	}

	return Math.random;
}

/**
 * Clamps a requested hand size into the supported [MIN_HAND_SIZE, MAX_HAND_SIZE] range.
 */
export function clampHandSize(count: number): number {
	if (!Number.isFinite(count)) {
		return DEFAULT_HAND_SIZE;
	}
	return Math.max(MIN_HAND_SIZE, Math.min(MAX_HAND_SIZE, Math.trunc(count)));
}

export interface CreateShoeOptions {
	readonly seed?: number;
	readonly rng?: RandomGenerator;
	readonly dealCount?: number;
	readonly dealFaceMode?: DealFaceMode;
	readonly fourColor?: boolean;
}

/**
 * Creates a freshly shuffled shoe state for the given preset.
 * When `seed` is provided, shuffling is 100% deterministic via Mulberry32.
 * Otherwise a cryptographic seed is generated so the shoe remains reproducible.
 */
export function createInitialState(
	presetId: DeckPresetId = 'standard-52',
	options: CreateShoeOptions = {},
): CardDeckState {
	const entropyRng = options.rng ?? createCryptoRandomGenerator();
	const seed = options.seed ?? generateDealSeed(entropyRng);
	const seededRng = createSeededRng(seed);
	const unshuffled = createDeckForPreset(presetId);
	const shoe = shuffleCards(unshuffled, seededRng);

	return {
		presetId,
		seed,
		shoe,
		hand: [],
		discard: [],
		dealCount: clampHandSize(options.dealCount ?? DEFAULT_HAND_SIZE),
		dealFaceMode: options.dealFaceMode ?? 'face-up',
		fourColor: options.fourColor ?? false,
		drawCount: 0,
	};
}

/**
 * Returns true when at least one card has been drawn or dealt from the current shoe.
 */
export function hasDrawnCards(state: CardDeckState): boolean {
	return state.hand.length > 0 || state.discard.length > 0;
}

/**
 * Returns the total number of cards accounted for across shoe, active hand, and discard history.
 */
export function getTotalCardsInShoe(state: CardDeckState): number {
	return state.shoe.length + state.hand.length + state.discard.length;
}

/**
 * Draws the top card from the remaining shoe without replacement and places it face-up on stage.
 * Previously staged hand cards move into the discard history.
 */
export function drawOneCard(state: CardDeckState): DrawOneResult {
	if (state.shoe.length === 0) {
		return { state, drawn: null };
	}

	const [topCard, ...remainingShoe] = state.shoe;
	if (!topCard) {
		return { state, drawn: null };
	}

	const revealedCard = flipCard(topCard, true);
	const nextDiscard =
		state.hand.length > 0
			? [...state.discard, ...state.hand.map((item) => flipCard(item.card, true))]
			: state.discard;

	const nextState: CardDeckState = {
		...state,
		shoe: remainingShoe,
		hand: [{ card: revealedCard, revealed: true }],
		discard: nextDiscard,
		drawCount: state.drawCount + 1,
	};

	return { state: nextState, drawn: revealedCard };
}

/**
 * Deals up to `count` cards (clamped to 2–7) from the remaining shoe without replacement.
 * Previously staged hand cards move into the discard history.
 */
export function dealHand(state: CardDeckState, count?: number, faceMode?: DealFaceMode): DealHandResult {
	if (state.shoe.length === 0) {
		return { state, dealt: [] };
	}

	const targetCount = clampHandSize(count ?? state.dealCount);
	const actualCount = Math.min(targetCount, state.shoe.length);
	const effectiveFaceMode = faceMode ?? state.dealFaceMode;
	const startRevealed = effectiveFaceMode === 'face-up';

	const drawnSlice = state.shoe.slice(0, actualCount);
	const remainingShoe = state.shoe.slice(actualCount);

	const dealt: HandCard[] = drawnSlice.map((card) => ({
		card: flipCard(card, startRevealed),
		revealed: startRevealed,
	}));

	const nextDiscard =
		state.hand.length > 0
			? [...state.discard, ...state.hand.map((item) => flipCard(item.card, true))]
			: state.discard;

	const nextState: CardDeckState = {
		...state,
		shoe: remainingShoe,
		hand: dealt,
		discard: nextDiscard,
		dealCount: targetCount,
		dealFaceMode: effectiveFaceMode,
		drawCount: state.drawCount + 1,
	};

	return { state: nextState, dealt };
}

/**
 * Toggles the revealed/peek state of a single card in the active hand (for pass-and-play peeking).
 */
export function toggleHandCardPeek(state: CardDeckState, cardId: string): CardDeckState {
	let changed = false;
	const nextHand = state.hand.map((item) => {
		if (item.card.id !== cardId) {
			return item;
		}
		changed = true;
		const nextRevealed = !item.revealed;
		return {
			card: flipCard(item.card, nextRevealed),
			revealed: nextRevealed,
		};
	});

	if (!changed) {
		return state;
	}

	return {
		...state,
		hand: nextHand,
	};
}

/**
 * Sets all cards in the active hand to revealed (face-up) or hidden (face-down).
 */
export function setAllHandCardsRevealed(state: CardDeckState, revealed: boolean): CardDeckState {
	if (state.hand.length === 0) {
		return state;
	}

	const alreadyMatches = state.hand.every((item) => item.revealed === revealed);
	if (alreadyMatches) {
		return state;
	}

	return {
		...state,
		hand: state.hand.map((item) => ({
			card: flipCard(item.card, revealed),
			revealed,
		})),
	};
}

/**
 * Resets and re-shuffles all cards for the active preset back into a fresh shoe,
 * preserving user preferences (`dealCount`, `dealFaceMode`, `fourColor`).
 */
export function shuffleShoe(
	state: CardDeckState,
	options: Pick<CreateShoeOptions, 'seed' | 'rng'> = {},
): CardDeckState {
	return createInitialState(state.presetId, {
		seed: options.seed,
		rng: options.rng,
		dealCount: state.dealCount,
		dealFaceMode: state.dealFaceMode,
		fourColor: state.fourColor,
	});
}

/**
 * Switches the active deck preset and deals a fresh shuffled shoe,
 * preserving user preferences (`dealCount`, `dealFaceMode`, `fourColor`).
 */
export function switchPreset(
	state: CardDeckState,
	presetId: DeckPresetId,
	options: Pick<CreateShoeOptions, 'seed' | 'rng'> = {},
): CardDeckState {
	return createInitialState(presetId, {
		seed: options.seed,
		rng: options.rng,
		dealCount: state.dealCount,
		dealFaceMode: state.dealFaceMode,
		fourColor: state.fourColor,
	});
}
