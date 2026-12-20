import {
	createGameStorage,
	type GameStorage,
	getLastGameConfig,
	recordGameStats,
	saveLastGameConfig,
} from '@arcade/lib-storage';
import {
	DEFAULT_FREECELL_SETTINGS,
	type FreeCellDifficulty,
	type FreeCellSessionSnapshot,
	type FreeCellSettings,
} from './types';

const defaultStorage = createGameStorage('freecell');

const ACTIVE_GAME_KEY = 'activeGame';
const SETTINGS_KEY = 'settings';

export type DealResetAction = 'restart' | 'new-deal';

export interface FreeCellRoundStatsParams {
	readonly difficulty: FreeCellDifficulty;
	readonly won: boolean;
	readonly playTimeSeconds: number;
	readonly moveCount: number;
	readonly undoCount: number;
	readonly cardsToFoundation: number;
	readonly supermovesExecuted: number;
}

export async function loadActiveGame(storage: GameStorage = defaultStorage): Promise<FreeCellSessionSnapshot | null> {
	try {
		return await storage.get<FreeCellSessionSnapshot>(ACTIVE_GAME_KEY);
	} catch {
		return null;
	}
}

export async function saveActiveGame(
	snapshot: FreeCellSessionSnapshot,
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

export async function loadSettings(storage: GameStorage = defaultStorage): Promise<FreeCellSettings> {
	try {
		const saved = await storage.get<Partial<FreeCellSettings>>(SETTINGS_KEY);
		return saved ? { ...DEFAULT_FREECELL_SETTINGS, ...saved } : DEFAULT_FREECELL_SETTINGS;
	} catch {
		return DEFAULT_FREECELL_SETTINGS;
	}
}

export async function saveSettings(settings: FreeCellSettings, storage: GameStorage = defaultStorage): Promise<void> {
	try {
		await storage.set(SETTINGS_KEY, settings);
	} catch {
		// Ignore storage write errors
	}
}

export async function loadLastConfig(
	storage: GameStorage = defaultStorage,
): Promise<{ difficulty: FreeCellDifficulty } | null> {
	try {
		return await getLastGameConfig<{ difficulty: FreeCellDifficulty }>('freecell', storage);
	} catch {
		return null;
	}
}

export async function saveLastConfig(
	config: { difficulty: FreeCellDifficulty },
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await saveLastGameConfig('freecell', config, storage);
	} catch {
		// Ignore storage write errors
	}
}

/**
 * Records a completed (won or abandoned/deadlocked) FreeCell deal to `arcade::freecell::stats`.
 * `isFlawless` is true exclusively when the player won with 0 Undos.
 */
export async function recordFreeCellRoundStats(
	params: FreeCellRoundStatsParams,
	storage: GameStorage = defaultStorage,
): Promise<void> {
	try {
		await recordGameStats(
			{
				gameId: 'freecell',
				won: params.won,
				bucketKey: params.difficulty,
				playTimeSeconds: params.playTimeSeconds,
				moves: params.moveCount,
				isFlawless: params.won && params.undoCount === 0,
				customMetrics: {
					cardsToFoundation: params.cardsToFoundation,
					supermovesExecuted: params.supermovesExecuted,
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
	snapshot: Pick<FreeCellSessionSnapshot, 'moveCount' | 'status'>,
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
export function createRestartedSnapshot(snapshot: FreeCellSessionSnapshot, now = Date.now()): FreeCellSessionSnapshot {
	return {
		...snapshot,
		board: snapshot.initialBoard,
		status: 'playing',
		elapsedSeconds: 0,
		moveCount: 0,
		undoCount: 0,
		cardsToFoundation: 0,
		supermovesExecuted: 0,
		maxFreeCellsUsed: 0,
		updatedAt: now,
	};
}

/**
 * Restarts the current deal to move 0 without recording a loss.
 */
export async function restartSameDeal(
	snapshot: FreeCellSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly snapshot: FreeCellSessionSnapshot; readonly recordedLoss: false }> {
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
	snapshot: FreeCellSessionSnapshot,
	storage: GameStorage = defaultStorage,
): Promise<{ readonly recordedLoss: boolean }> {
	const shouldRecord = shouldRecordAbandonLoss(snapshot, 'new-deal');

	if (shouldRecord) {
		await recordFreeCellRoundStats(
			{
				difficulty: snapshot.difficulty,
				won: false,
				playTimeSeconds: snapshot.elapsedSeconds,
				moveCount: snapshot.moveCount,
				undoCount: snapshot.undoCount,
				cardsToFoundation: snapshot.cardsToFoundation,
				supermovesExecuted: snapshot.supermovesExecuted,
			},
			storage,
		);
	}

	await clearActiveGame(storage);
	return { recordedLoss: shouldRecord };
}
