import {
	createGameStorage,
	type GameStorage,
	getLastGameConfig,
	recordGameStats,
	saveLastGameConfig,
} from '@arcade/lib-storage';
import {
	DEFAULT_PYRAMID_SETTINGS,
	type PyramidDifficulty,
	type PyramidSessionSnapshot,
	type PyramidSettings,
} from './types';

const defaultStorage = createGameStorage('pyramid');

const ACTIVE_GAME_KEY = 'activeGame';
const SETTINGS_KEY = 'settings';

export type DealResetAction = 'restart' | 'new-deal';

export interface PyramidRoundStatsParams {
	readonly difficulty: PyramidDifficulty;
	readonly won: boolean;
	readonly playTimeSeconds: number;
	readonly moveCount: number;
	readonly undoCount: number;
	readonly removedCount: number;
	readonly score: number;
	readonly stockRecycles: number;
}

export async function loadActiveGame(storage: GameStorage = defaultStorage): Promise<PyramidSessionSnapshot | null> {
	try {
		return await storage.get<PyramidSessionSnapshot>(ACTIVE_GAME_KEY);
	} catch {
		return null;
	}
}

export async function saveActiveGame(
	snapshot: PyramidSessionSnapshot,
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

export async function loadSettings(storage: GameStorage = defaultStorage): Promise<PyramidSettings> {
	try {
		const saved = await storage.get<Partial<PyramidSettings>>(SETTINGS_KEY);
		return saved ? { ...DEFAULT_PYRAMID_SETTINGS, ...saved } : DEFAULT_PYRAMID_SETTINGS;
	} catch {
		return DEFAULT_PYRAMID_SETTINGS;
	}
}

export async function saveSettings(settings: PyramidSettings, storage: GameStorage = defaultStorage): Promise<void> {
	try {
		await storage.set(SETTINGS_KEY, settings);
	} catch {
		// Ignore storage write errors
	}
}

export async function loadLastConfig(
	storage: GameStorage = defaultStorage,
): Promise<{ difficulty: PyramidDifficulty } | null> {
	try {
		return await getLastGameConfig<{ difficulty: PyramidDifficulty }>('pyramid', storage);
	} catch {
		return null;
	}
}

export async function saveLastConfig(
	config: { difficulty: PyramidDifficulty },
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await saveLastGameConfig('pyramid', config, storage);
	} catch {
		// Ignore storage write errors
	}
}

/**
 * Records a completed (won or abandoned/deadlocked) Pyramid Solitaire deal to `arcade::pyramid::stats`.
 * `isFlawless` is true exclusively when the player won with 0 Undos.
 */
export async function recordPyramidRoundStats(
	params: PyramidRoundStatsParams,
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await recordGameStats(
			{
				gameId: 'pyramid',
				won: params.won,
				bucketKey: params.difficulty,
				playTimeSeconds: params.playTimeSeconds,
				moves: params.moveCount,
				isFlawless: params.won && params.undoCount === 0,
				customMetrics: {
					removedCount: params.removedCount,
					score: params.score,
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
	snapshot: Pick<PyramidSessionSnapshot, 'moveCount' | 'status'>,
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
export function createRestartedSnapshot(snapshot: PyramidSessionSnapshot, now = Date.now()): PyramidSessionSnapshot {
	return {
		...snapshot,
		board: snapshot.initialBoard,
		status: 'playing',
		elapsedSeconds: 0,
		moveCount: 0,
		undoCount: 0,
		removedCount: 0,
		score: 0,
		stockRecycles: 0,
		updatedAt: now,
	};
}

/**
 * Restarts the current deal to move 0 without recording a loss.
 */
export async function restartSameDeal(
	snapshot: PyramidSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly snapshot: PyramidSessionSnapshot; readonly recordedLoss: false }> {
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
	snapshot: PyramidSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly recordedLoss: boolean }> {
	const shouldRecord = shouldRecordAbandonLoss(snapshot, 'new-deal');

	if (shouldRecord) {
		await recordPyramidRoundStats(
			{
				difficulty: snapshot.difficulty,
				won: false,
				playTimeSeconds: snapshot.elapsedSeconds,
				moveCount: snapshot.moveCount,
				undoCount: snapshot.undoCount,
				removedCount: snapshot.removedCount,
				score: snapshot.score,
				stockRecycles: snapshot.stockRecycles,
			},
			storage,
		);
	}

	await clearActiveGame(storage);
	return { recordedLoss: shouldRecord };
}
