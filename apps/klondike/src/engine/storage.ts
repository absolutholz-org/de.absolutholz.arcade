import {
	createGameStorage,
	type GameStorage,
	getLastGameConfig,
	recordGameStats,
	saveLastGameConfig,
} from '@arcade/lib-storage';
import {
	DEFAULT_KLONDIKE_SETTINGS,
	type KlondikeDifficulty,
	type KlondikeSessionSnapshot,
	type KlondikeSettings,
} from './types';

const defaultStorage = createGameStorage('klondike');

const ACTIVE_GAME_KEY = 'activeGame';
const SETTINGS_KEY = 'settings';

export type DealResetAction = 'restart' | 'new-deal';

export interface KlondikeRoundStatsParams {
	readonly difficulty: KlondikeDifficulty;
	readonly won: boolean;
	readonly playTimeSeconds: number;
	readonly moveCount: number;
	readonly undoCount: number;
	readonly cardsToFoundation: number;
	readonly stockRecycles: number;
}

export async function loadActiveGame(storage: GameStorage = defaultStorage): Promise<KlondikeSessionSnapshot | null> {
	try {
		return await storage.get<KlondikeSessionSnapshot>(ACTIVE_GAME_KEY);
	} catch {
		return null;
	}
}

export async function saveActiveGame(
	snapshot: KlondikeSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await storage.set(ACTIVE_GAME_KEY, snapshot);
	} catch {
		// Ignore storage write errors
	}
}

export async function clearActiveGame(storage: GameStorage = defaultStorage): Promise<void> {
	try {
		await storage.remove(ACTIVE_GAME_KEY);
	} catch {
		// Ignore storage errors
	}
}

export async function loadSettings(storage: GameStorage = defaultStorage): Promise<KlondikeSettings> {
	try {
		const saved = await storage.get<Partial<KlondikeSettings>>(SETTINGS_KEY);
		return saved ? { ...DEFAULT_KLONDIKE_SETTINGS, ...saved } : DEFAULT_KLONDIKE_SETTINGS;
	} catch {
		return DEFAULT_KLONDIKE_SETTINGS;
	}
}

export async function saveSettings(settings: KlondikeSettings, storage: GameStorage = defaultStorage): Promise<void> {
	try {
		await storage.set(SETTINGS_KEY, settings);
	} catch {
		// Ignore storage write errors
	}
}

export async function loadLastConfig(
	storage: GameStorage = defaultStorage,
): Promise<{ difficulty: KlondikeDifficulty } | null> {
	try {
		return await getLastGameConfig<{ difficulty: KlondikeDifficulty }>('klondike', storage);
	} catch {
		return null;
	}
}

export async function saveLastConfig(
	config: { difficulty: KlondikeDifficulty },
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await saveLastGameConfig('klondike', config, storage);
	} catch {
		// Ignore storage write errors
	}
}

/**
 * Records a completed (won or abandoned/deadlocked) Klondike deal to `arcade::klondike::stats`.
 * `isFlawless` is true exclusively when the player won with 0 Undos.
 */
export async function recordKlondikeRoundStats(
	params: KlondikeRoundStatsParams,
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await recordGameStats(
			{
				gameId: 'klondike',
				won: params.won,
				bucketKey: params.difficulty,
				playTimeSeconds: params.playTimeSeconds,
				moves: params.moveCount,
				isFlawless: params.won && params.undoCount === 0,
				customMetrics: {
					cardsToFoundation: params.cardsToFoundation,
					stockRecycles: params.stockRecycles,
				},
			},
			storage,
		);
	} catch {
		// Ignore storage write errors
	}
}

/**
 * Pure Restart vs. New Deal loss rule:
 * - `0` moves made: neither Restart nor New Deal records a result.
 * - `>= 1` move made + New Deal (abandon): records `won: false`.
 * - `>= 1` move made + Restart Same Deal: resets current deal to move 0 WITHOUT recording a loss.
 */
export function shouldRecordAbandonLoss(
	snapshot: Pick<KlondikeSessionSnapshot, 'moveCount' | 'status'>,
	action: DealResetAction,
): boolean {
	if (snapshot.status !== 'playing' && snapshot.status !== 'deadlock') {
		return false;
	}
	if (snapshot.moveCount < 1) {
		return false;
	}
	return action === 'new-deal';
}

/**
 * Produces a fresh move-0 snapshot for restarting the exact same deal.
 */
export function createRestartedSnapshot(snapshot: KlondikeSessionSnapshot, now = Date.now()): KlondikeSessionSnapshot {
	return {
		...snapshot,
		board: snapshot.initialBoard,
		status: 'playing',
		elapsedSeconds: 0,
		moveCount: 0,
		undoCount: 0,
		cardsToFoundation: 0,
		stockRecycles: 0,
		updatedAt: now,
	};
}

/**
 * Restarts the current deal to move 0 without recording a loss.
 */
export async function restartSameDeal(
	snapshot: KlondikeSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly snapshot: KlondikeSessionSnapshot; readonly recordedLoss: false }> {
	const restarted = createRestartedSnapshot(snapshot);
	await saveActiveGame(restarted, storage);
	return {
		snapshot: restarted,
		recordedLoss: false,
	};
}

/**
 * Abandons the current deal to start a new deal.
 * Records `won: false` if and only if at least 1 move has been made on an active/deadlocked deal.
 */
export async function abandonForNewDeal(
	snapshot: KlondikeSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly recordedLoss: boolean }> {
	const shouldRecord = shouldRecordAbandonLoss(snapshot, 'new-deal');

	if (shouldRecord) {
		await recordKlondikeRoundStats(
			{
				difficulty: snapshot.difficulty,
				won: false,
				playTimeSeconds: snapshot.elapsedSeconds,
				moveCount: snapshot.moveCount,
				undoCount: snapshot.undoCount,
				cardsToFoundation: snapshot.cardsToFoundation,
				stockRecycles: snapshot.stockRecycles,
			},
			storage,
		);
	}

	await clearActiveGame(storage);
	return { recordedLoss: shouldRecord };
}
