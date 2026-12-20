import {
	createGameStorage,
	type GameStorage,
	getLastGameConfig,
	recordGameStats,
	saveLastGameConfig,
} from '@arcade/lib-storage';
import {
	DEFAULT_TRIPEAKS_SETTINGS,
	type TriPeaksDifficulty,
	type TriPeaksSessionSnapshot,
	type TriPeaksSettings,
} from './types';

const defaultStorage = createGameStorage('tripeaks');

const ACTIVE_GAME_KEY = 'activeGame';
const SETTINGS_KEY = 'settings';

export type DealResetAction = 'restart' | 'new-deal';

export interface TriPeaksRoundStatsParams {
	readonly difficulty: TriPeaksDifficulty;
	readonly won: boolean;
	readonly playTimeSeconds: number;
	readonly moveCount: number;
	readonly undoCount: number;
	readonly maxStreak: number;
	readonly peaksCleared: number;
	readonly stockDraws: number;
}

export async function loadActiveGame(storage: GameStorage = defaultStorage): Promise<TriPeaksSessionSnapshot | null> {
	try {
		return await storage.get<TriPeaksSessionSnapshot>(ACTIVE_GAME_KEY);
	} catch {
		return null;
	}
}

export async function saveActiveGame(
	snapshot: TriPeaksSessionSnapshot,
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

export async function loadSettings(storage: GameStorage = defaultStorage): Promise<TriPeaksSettings> {
	try {
		const saved = await storage.get<Partial<TriPeaksSettings>>(SETTINGS_KEY);
		return saved ? { ...DEFAULT_TRIPEAKS_SETTINGS, ...saved } : DEFAULT_TRIPEAKS_SETTINGS;
	} catch {
		return DEFAULT_TRIPEAKS_SETTINGS;
	}
}

export async function saveSettings(settings: TriPeaksSettings, storage: GameStorage = defaultStorage): Promise<void> {
	try {
		await storage.set(SETTINGS_KEY, settings);
	} catch {
		// Ignore storage write errors
	}
}

export async function loadLastConfig(
	storage: GameStorage = defaultStorage,
): Promise<{ difficulty: TriPeaksDifficulty } | null> {
	try {
		return await getLastGameConfig<{ difficulty: TriPeaksDifficulty }>('tripeaks', storage);
	} catch {
		return null;
	}
}

export async function saveLastConfig(
	config: { difficulty: TriPeaksDifficulty },
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await saveLastGameConfig('tripeaks', config, storage);
	} catch {
		// Ignore storage write errors
	}
}

/**
 * Records a completed (won or abandoned/deadlocked) TriPeaks deal to `arcade::tripeaks::stats`.
 * `isFlawless` is true exclusively when the player won with 0 Undos.
 */
export async function recordTriPeaksRoundStats(
	params: TriPeaksRoundStatsParams,
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await recordGameStats(
			{
				gameId: 'tripeaks',
				won: params.won,
				bucketKey: params.difficulty,
				playTimeSeconds: params.playTimeSeconds,
				moves: params.moveCount,
				isFlawless: params.won && params.undoCount === 0,
				customMetrics: {
					maxStreak: params.maxStreak,
					peaksCleared: params.peaksCleared,
					stockDraws: params.stockDraws,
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
	snapshot: Pick<TriPeaksSessionSnapshot, 'moveCount' | 'status'>,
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
export function createRestartedSnapshot(snapshot: TriPeaksSessionSnapshot, now = Date.now()): TriPeaksSessionSnapshot {
	return {
		...snapshot,
		board: snapshot.initialBoard,
		status: 'playing',
		elapsedSeconds: 0,
		moveCount: 0,
		undoCount: 0,
		stockDraws: 0,
		updatedAt: now,
	};
}

/**
 * Restarts the current deal to move 0 without recording a loss.
 */
export async function restartSameDeal(
	snapshot: TriPeaksSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly snapshot: TriPeaksSessionSnapshot; readonly recordedLoss: false }> {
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
	snapshot: TriPeaksSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly recordedLoss: boolean }> {
	const shouldRecord = shouldRecordAbandonLoss(snapshot, 'new-deal');

	if (shouldRecord) {
		await recordTriPeaksRoundStats(
			{
				difficulty: snapshot.difficulty,
				won: false,
				playTimeSeconds: snapshot.elapsedSeconds,
				moveCount: snapshot.moveCount,
				undoCount: snapshot.undoCount,
				maxStreak: snapshot.board.maxStreak,
				peaksCleared: snapshot.board.peaksCleared,
				stockDraws: snapshot.stockDraws,
			},
			storage,
		);
	}

	await clearActiveGame(storage);
	return { recordedLoss: shouldRecord };
}
