import { createGameStorage, recordGameStats } from '@arcade/lib-storage';
import { DEFAULT_WAR_SETTINGS, type MatchWinner, type WarSessionSnapshot, type WarSettings } from './types';

const storage = createGameStorage('war');
const SETTINGS_KEY = 'settings';
const ACTIVE_GAME_KEY = 'active_game';

export async function loadSettings(): Promise<WarSettings> {
	const saved = await storage.get<Partial<WarSettings>>(SETTINGS_KEY);
	return {
		...DEFAULT_WAR_SETTINGS,
		...saved,
	};
}

export async function saveSettings(settings: WarSettings): Promise<void> {
	await storage.set(SETTINGS_KEY, settings);
}

export async function loadActiveGame(): Promise<WarSessionSnapshot | null> {
	const snapshot = await storage.get<WarSessionSnapshot>(ACTIVE_GAME_KEY);
	if (!snapshot?.state || snapshot.state.matchWinner !== null) {
		return null;
	}
	return snapshot;
}

export async function saveActiveGame(snapshot: WarSessionSnapshot): Promise<void> {
	await storage.set(ACTIVE_GAME_KEY, snapshot);
}

export async function clearActiveGame(): Promise<void> {
	await storage.remove(ACTIVE_GAME_KEY);
}

export async function recordMatchResult(params: {
	readonly winner: Exclude<MatchWinner, null>;
	readonly playTimeSeconds: number;
	readonly roundCount: number;
	readonly warsTriggered: number;
	readonly maxWarDepth: number;
	readonly endCondition: string;
}): Promise<void> {
	await recordGameStats({
		gameId: 'war',
		won: params.winner === 'player1',
		bucketKey: params.endCondition,
		playTimeSeconds: params.playTimeSeconds,
		moves: params.roundCount,
		customMetrics: {
			warsTriggered: params.warsTriggered,
			maxWarDepth: params.maxWarDepth,
		},
	});
}
