import {
	createGameStorage,
	type GameStorage,
	getLastGameConfig,
	recordGameStats,
	saveLastGameConfig,
} from '@arcade/lib-storage';
import { type ClockDifficulty, type ClockSessionSnapshot, type ClockSettings, DEFAULT_CLOCK_SETTINGS } from './types';

const GAME_ID = 'clock-patience';
const defaultStorage = createGameStorage(GAME_ID);

const ACTIVE_GAME_KEY = 'activeGame';
const SETTINGS_KEY = 'settings';

export type DealResetAction = 'restart' | 'new-deal';

export interface ClockRoundStatsParams {
	readonly difficulty: ClockDifficulty;
	readonly won: boolean;
	readonly playTimeSeconds: number;
	readonly moveCount: number;
	readonly mistakes: number;
	readonly revealedKings: number;
	readonly rescueUsed: boolean;
}

export async function loadActiveGame(storage: GameStorage = defaultStorage): Promise<ClockSessionSnapshot | null> {
	try {
		return await storage.get<ClockSessionSnapshot>(ACTIVE_GAME_KEY);
	} catch {
		return null;
	}
}

export async function saveActiveGame(
	snapshot: ClockSessionSnapshot,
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

export async function loadSettings(storage: GameStorage = defaultStorage): Promise<ClockSettings> {
	try {
		const saved = await storage.get<Partial<ClockSettings>>(SETTINGS_KEY);
		return saved ? { ...DEFAULT_CLOCK_SETTINGS, ...saved } : DEFAULT_CLOCK_SETTINGS;
	} catch {
		return DEFAULT_CLOCK_SETTINGS;
	}
}

export async function saveSettings(settings: ClockSettings, storage: GameStorage = defaultStorage): Promise<void> {
	try {
		await storage.set(SETTINGS_KEY, settings);
	} catch {
		// Ignore storage write errors
	}
}

export async function loadLastConfig(
	storage: GameStorage = defaultStorage,
): Promise<{ difficulty: ClockDifficulty } | null> {
	try {
		return await getLastGameConfig<{ difficulty: ClockDifficulty }>(GAME_ID, storage);
	} catch {
		return null;
	}
}

export async function saveLastConfig(
	config: { difficulty: ClockDifficulty },
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await saveLastGameConfig(GAME_ID, config, storage);
	} catch {
		// Ignore storage write errors
	}
}

/**
 * Records a completed (won, lost, or abandoned) Clock Patience deal to `arcade::clock-patience::stats`.
 * `isFlawless` is true exclusively when the player won with 0 mistakes and without using the rescue.
 */
export async function recordClockRoundStats(
	params: ClockRoundStatsParams,
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await recordGameStats(
			{
				gameId: GAME_ID,
				won: params.won,
				bucketKey: params.difficulty,
				playTimeSeconds: params.playTimeSeconds,
				moves: params.moveCount,
				isFlawless: params.won && params.mistakes === 0 && !params.rescueUsed,
				customMetrics: {
					mistakes: params.mistakes,
					revealedKings: params.revealedKings,
					rescueUsed: params.rescueUsed ? 1 : 0,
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
 * - `0` moves made (or `idle`/`won`/`lost` phase): neither Restart nor New Deal records an abandon loss.
 * - `>= 1` move made during `'playing'` + New Deal (abandon): records `won: false`.
 * - `>= 1` move made during `'playing'` + Restart Same Deal: resets current deal to move 0 WITHOUT recording a loss.
 */
export function shouldRecordAbandonLoss(
	snapshot: Pick<ClockSessionSnapshot, 'moveCount' | 'board'>,
	action: DealResetAction,
): boolean {
	if (snapshot.board.phase !== 'playing') {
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
export function createRestartedSnapshot(snapshot: ClockSessionSnapshot, now = Date.now()): ClockSessionSnapshot {
	return {
		...snapshot,
		board: snapshot.initialBoard,
		elapsedSeconds: 0,
		moveCount: 0,
		mistakes: 0,
		rescueUsed: false,
		updatedAt: now,
	};
}

/**
 * Restarts the current deal to move 0 without recording a loss.
 */
export async function restartSameDeal(
	snapshot: ClockSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly snapshot: ClockSessionSnapshot; readonly recordedLoss: false }> {
	const restarted = createRestartedSnapshot(snapshot);
	await saveActiveGame(restarted, storage);
	return {
		snapshot: restarted,
		recordedLoss: false,
	};
}

/**
 * Abandons the current deal to start a new deal.
 * Records `won: false` if and only if at least 1 move has been made on an active `'playing'` deal.
 */
export async function abandonForNewDeal(
	snapshot: ClockSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly recordedLoss: boolean }> {
	const shouldRecord = shouldRecordAbandonLoss(snapshot, 'new-deal');

	if (shouldRecord) {
		await recordClockRoundStats(
			{
				difficulty: snapshot.difficulty,
				won: false,
				playTimeSeconds: snapshot.elapsedSeconds,
				moveCount: snapshot.moveCount,
				mistakes: snapshot.mistakes,
				revealedKings: snapshot.board.revealedKings,
				rescueUsed: snapshot.rescueUsed,
			},
			storage,
		);
	}

	await clearActiveGame(storage);
	return { recordedLoss: shouldRecord };
}
