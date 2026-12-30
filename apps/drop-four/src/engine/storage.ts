import { createGameStorage } from '@arcade/lib-storage';
import { recordGameStats } from '@arcade/lib-storage/stats';
import { DEFAULT_DROP_FOUR_SETTINGS, type DropFourSettings } from '../config/settings.ts';
import type { DropFourState } from './types.ts';

const storage = createGameStorage('drop-four');

const ACTIVE_GAME_KEY = 'activeGame';
const SETTINGS_KEY = 'settings';

export async function loadActiveGame(): Promise<DropFourState | null> {
	try {
		return await storage.get<DropFourState>(ACTIVE_GAME_KEY);
	} catch {
		return null;
	}
}

export async function saveActiveGame(snapshot: DropFourState): Promise<void> {
	try {
		await storage.set(ACTIVE_GAME_KEY, snapshot);
	} catch (error) {
		console.error('Failed to save active Drop Four match:', error);
	}
}

export async function clearActiveGame(): Promise<void> {
	try {
		await storage.remove(ACTIVE_GAME_KEY);
	} catch (error) {
		console.error('Failed to clear active Drop Four match:', error);
	}
}

export async function loadSettings(): Promise<DropFourSettings> {
	try {
		const data = await storage.get<DropFourSettings>(SETTINGS_KEY);
		return { ...DEFAULT_DROP_FOUR_SETTINGS, ...data };
	} catch {
		return DEFAULT_DROP_FOUR_SETTINGS;
	}
}

export async function saveSettings(settings: DropFourSettings): Promise<void> {
	try {
		await storage.set(SETTINGS_KEY, settings);
	} catch (error) {
		console.error('Failed to save Drop Four settings:', error);
	}
}

export async function recordDropFourRoundResult({
	won,
	isDraw,
	isDiagonalWin,
	playTimeSeconds,
	moves,
}: {
	readonly won: boolean;
	readonly isDraw: boolean;
	readonly isDiagonalWin: boolean;
	readonly playTimeSeconds: number;
	readonly moves: number;
}): Promise<void> {
	try {
		await recordGameStats({
			gameId: 'drop-four',
			won,
			playTimeSeconds,
			moves,
			bucketKey: 'standard',
			customMetrics: {
				diagonalWins: won && isDiagonalWin ? 1 : 0,
				quickWins: won && moves <= 12 ? 1 : 0,
				draws: isDraw ? 1 : 0,
			},
		});
	} catch (error) {
		console.error('Failed to record Drop Four stats:', error);
	}
}
