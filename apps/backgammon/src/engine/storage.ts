import { createGameStorage } from '@arcade/lib-storage';
import { recordGameStats } from '@arcade/lib-storage/stats';
import { type BackgammonSettings, DEFAULT_BACKGAMMON_SETTINGS } from '../config/settings.ts';
import type { BackgammonState } from './types.ts';

const storage = createGameStorage('backgammon');

const ACTIVE_GAME_KEY = 'activeGame';
const SETTINGS_KEY = 'settings';

export async function loadActiveGame(): Promise<BackgammonState | null> {
	try {
		return await storage.get<BackgammonState>(ACTIVE_GAME_KEY);
	} catch {
		return null;
	}
}

export async function saveActiveGame(snapshot: BackgammonState): Promise<void> {
	try {
		await storage.set(ACTIVE_GAME_KEY, snapshot);
	} catch (error) {
		console.error('Failed to save active Backgammon match:', error);
	}
}

export async function clearActiveGame(): Promise<void> {
	try {
		await storage.remove(ACTIVE_GAME_KEY);
	} catch (error) {
		console.error('Failed to clear active Backgammon match:', error);
	}
}

export async function loadSettings(): Promise<BackgammonSettings> {
	try {
		const data = await storage.get<BackgammonSettings>(SETTINGS_KEY);
		return { ...DEFAULT_BACKGAMMON_SETTINGS, ...data };
	} catch {
		return DEFAULT_BACKGAMMON_SETTINGS;
	}
}

export async function saveSettings(settings: BackgammonSettings): Promise<void> {
	try {
		await storage.set(SETTINGS_KEY, settings);
	} catch (error) {
		console.error('Failed to save Backgammon settings:', error);
	}
}

export async function recordBackgammonRoundResult({
	won,
	playTimeSeconds,
	moves,
	isGammon,
	isBackgammon,
	hitsInMatch,
}: {
	readonly won: boolean;
	readonly playTimeSeconds: number;
	readonly moves: number;
	readonly isGammon: boolean;
	readonly isBackgammon: boolean;
	readonly hitsInMatch: number;
}): Promise<void> {
	try {
		await recordGameStats({
			gameId: 'backgammon',
			won,
			playTimeSeconds,
			moves,
			bucketKey: 'standard',
			customMetrics: {
				gammons: won && (isGammon || isBackgammon) ? 1 : 0,
				backgammons: won && isBackgammon ? 1 : 0,
				hits: hitsInMatch,
			},
		});
	} catch (error) {
		console.error('Failed to record Backgammon stats:', error);
	}
}
