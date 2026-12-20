import {
	createGameStorage,
	type GameStorage,
	getLastGameConfig,
	recordGameStats,
	saveLastGameConfig,
} from '@arcade/lib-storage';
import {
	DEFAULT_SPIDER_SETTINGS,
	type SpiderDifficulty,
	type SpiderSessionSnapshot,
	type SpiderSettings,
} from './types';

const defaultStorage = createGameStorage('spider');

const ACTIVE_GAME_KEY = 'activeGame';
const SETTINGS_KEY = 'settings';

export type DealResetAction = 'restart' | 'new-deal';

export interface SpiderRoundStatsParams {
	readonly difficulty: SpiderDifficulty;
	readonly won: boolean;
	readonly playTimeSeconds: number;
	readonly moveCount: number;
	readonly undoCount: number;
	readonly completedSets: number;
	readonly dealsUsed: number;
}

export async function loadActiveGame(storage: GameStorage = defaultStorage): Promise<SpiderSessionSnapshot | null> {
	try {
		return await storage.get<SpiderSessionSnapshot>(ACTIVE_GAME_KEY);
	} catch {
		return null;
	}
}

export async function saveActiveGame(
	snapshot: SpiderSessionSnapshot,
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

export async function loadSettings(storage: GameStorage = defaultStorage): Promise<SpiderSettings> {
	try {
		const saved = await storage.get<Partial<SpiderSettings>>(SETTINGS_KEY);
		return saved ? { ...DEFAULT_SPIDER_SETTINGS, ...saved } : DEFAULT_SPIDER_SETTINGS;
	} catch {
		return DEFAULT_SPIDER_SETTINGS;
	}
}

export async function saveSettings(settings: SpiderSettings, storage: GameStorage = defaultStorage): Promise<void> {
	try {
		await storage.set(SETTINGS_KEY, settings);
	} catch {
		// Ignore storage write errors
	}
}

export async function loadLastConfig(
	storage: GameStorage = defaultStorage,
): Promise<{ difficulty: SpiderDifficulty } | null> {
	try {
		return await getLastGameConfig<{ difficulty: SpiderDifficulty }>('spider', storage);
	} catch {
		return null;
	}
}

export async function saveLastConfig(
	config: { difficulty: SpiderDifficulty },
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await saveLastGameConfig('spider', config, storage);
	} catch {
		// Ignore storage write errors
	}
}

/**
 * Records a completed (won or abandoned/deadlocked) Spider deal to `arcade::spider::stats`.
 * `isFlawless` is true exclusively when the player won with 0 Undos.
 */
export async function recordSpiderRoundStats(
	params: SpiderRoundStatsParams,
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await recordGameStats(
			{
				gameId: 'spider',
				won: params.won,
				bucketKey: params.difficulty,
				playTimeSeconds: params.playTimeSeconds,
				moves: params.moveCount,
				isFlawless: params.won && params.undoCount === 0,
				customMetrics: {
					completedSets: params.completedSets,
					dealsUsed: params.dealsUsed,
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
	snapshot: Pick<SpiderSessionSnapshot, 'moveCount' | 'status'>,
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
export function createRestartedSnapshot(snapshot: SpiderSessionSnapshot, now = Date.now()): SpiderSessionSnapshot {
	return {
		...snapshot,
		board: snapshot.initialBoard,
		status: 'playing',
		elapsedSeconds: 0,
		moveCount: 0,
		undoCount: 0,
		dealsUsed: 0,
		updatedAt: now,
	};
}

/**
 * Restarts the current deal to move 0 without recording a loss.
 */
export async function restartSameDeal(
	snapshot: SpiderSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly snapshot: SpiderSessionSnapshot; readonly recordedLoss: false }> {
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
	snapshot: SpiderSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly recordedLoss: boolean }> {
	const shouldRecord = shouldRecordAbandonLoss(snapshot, 'new-deal');

	if (shouldRecord) {
		await recordSpiderRoundStats(
			{
				difficulty: snapshot.difficulty,
				won: false,
				playTimeSeconds: snapshot.elapsedSeconds,
				moveCount: snapshot.moveCount,
				undoCount: snapshot.undoCount,
				completedSets: snapshot.board.completedSets,
				dealsUsed: snapshot.dealsUsed,
			},
			storage,
		);
	}

	await clearActiveGame(storage);
	return { recordedLoss: shouldRecord };
}
