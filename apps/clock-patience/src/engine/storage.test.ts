import { createGameStorage, getGameStats } from '@arcade/lib-storage';
import { MemoryStorageDriver } from '@arcade/lib-storage/drivers/memoryDriver';
import { describe, expect, it } from 'vitest';
import { dealFromSeed } from './generator';
import {
	abandonForNewDeal,
	loadActiveGame,
	loadLastConfig,
	loadSettings,
	recordClockRoundStats,
	restartSameDeal,
	saveActiveGame,
	saveLastConfig,
	saveSettings,
	shouldRecordAbandonLoss,
} from './storage';
import { type ClockSessionSnapshot, DEFAULT_CLOCK_SETTINGS } from './types';
import { applyMove } from './validator';

function createTestStorage() {
	const driver = new MemoryStorageDriver();
	return {
		driver,
		storage: createGameStorage('clock-patience', { driver }),
	};
}

function createSnapshot(overrides: Partial<ClockSessionSnapshot> = {}): ClockSessionSnapshot {
	const initialBoard = dealFromSeed(555, 'medium');
	return {
		schemaVersion: 1,
		difficulty: 'medium',
		dealSeed: 555,
		initialBoard,
		board: initialBoard,
		elapsedSeconds: 45,
		moveCount: 0,
		mistakes: 0,
		rescueUsed: false,
		updatedAt: 1_700_000_000_000,
		...overrides,
	};
}

describe('Clock Patience storage & Restart vs. New Deal loss logic', () => {
	it('namespaces keys under arcade::clock-patience::* and round-trips settings, config, and active game', async () => {
		const { driver, storage } = createTestStorage();

		expect(await loadSettings(storage)).toEqual(DEFAULT_CLOCK_SETTINGS);

		await saveSettings({ ...DEFAULT_CLOCK_SETTINGS, autoPlace: true }, storage);
		expect(await loadSettings(storage)).toEqual({ ...DEFAULT_CLOCK_SETTINGS, autoPlace: true });

		await saveLastConfig({ difficulty: 'hard' }, storage);
		expect(await loadLastConfig(storage)).toEqual({ difficulty: 'hard' });

		const snapshot = createSnapshot();
		await saveActiveGame(snapshot, storage);
		expect(await loadActiveGame(storage)).toEqual(snapshot);

		const rawKeys = await driver.getAllKeys();
		expect(rawKeys).toContain('arcade::clock-patience::settings');
		expect(rawKeys).toContain('arcade::clock-patience::activeGame');
	});

	it('0 moves made (idle): neither Restart nor New Deal records a loss', async () => {
		const { storage } = createTestStorage();
		const zeroMoveSnapshot = createSnapshot({ moveCount: 0, elapsedSeconds: 12 });

		expect(shouldRecordAbandonLoss(zeroMoveSnapshot, 'restart')).toBe(false);
		expect(shouldRecordAbandonLoss(zeroMoveSnapshot, 'new-deal')).toBe(false);

		const restartResult = await restartSameDeal(zeroMoveSnapshot, storage);
		expect(restartResult.recordedLoss).toBe(false);

		const abandonResult = await abandonForNewDeal(zeroMoveSnapshot, storage);
		expect(abandonResult.recordedLoss).toBe(false);

		const stats = await getGameStats('clock-patience', storage);
		expect(stats.overall.gamesPlayed).toBe(0);
		expect(stats.overall.gamesLost).toBe(0);
	});

	it('>= 1 move made + Restart Same Deal: resets to move 0 WITHOUT recording a loss', async () => {
		const { storage } = createTestStorage();
		const initialBoard = dealFromSeed(555, 'medium');
		const movedBoard = applyMove(initialBoard, { type: 'draw-center' });

		const activeSnapshot = createSnapshot({
			initialBoard,
			board: movedBoard,
			moveCount: 5,
			mistakes: 2,
			rescueUsed: true,
			elapsedSeconds: 88,
		});

		expect(shouldRecordAbandonLoss(activeSnapshot, 'restart')).toBe(false);

		const { snapshot: restarted, recordedLoss } = await restartSameDeal(activeSnapshot, storage);
		expect(recordedLoss).toBe(false);
		expect(restarted.board).toEqual(initialBoard);
		expect(restarted.moveCount).toBe(0);
		expect(restarted.mistakes).toBe(0);
		expect(restarted.rescueUsed).toBe(false);
		expect(restarted.elapsedSeconds).toBe(0);

		const stats = await getGameStats('clock-patience', storage);
		expect(stats.overall.gamesPlayed).toBe(0);
		expect(stats.overall.gamesLost).toBe(0);
	});

	it('>= 1 move made + New Deal (abandon): records won: false and clears active game', async () => {
		const { storage } = createTestStorage();
		const initialBoard = dealFromSeed(555, 'expert');
		const movedBoard = applyMove(initialBoard, { type: 'draw-center' });

		const activeSnapshot = createSnapshot({
			difficulty: 'expert',
			initialBoard,
			board: movedBoard,
			moveCount: 3,
			mistakes: 1,
			elapsedSeconds: 60,
		});
		await saveActiveGame(activeSnapshot, storage);

		expect(shouldRecordAbandonLoss(activeSnapshot, 'new-deal')).toBe(true);

		const result = await abandonForNewDeal(activeSnapshot, storage);
		expect(result.recordedLoss).toBe(true);
		expect(await loadActiveGame(storage)).toBeNull();

		const stats = await getGameStats('clock-patience', storage);
		expect(stats.overall.gamesPlayed).toBe(1);
		expect(stats.overall.gamesWon).toBe(0);
		expect(stats.overall.gamesLost).toBe(1);
		expect(stats.byBucket.expert?.gamesLost).toBe(1);
	});

	it('does not record an abandon loss for an already won or lost deal', () => {
		const baseBoard = dealFromSeed(555, 'medium');
		const wonSnapshot = createSnapshot({
			board: { ...baseBoard, phase: 'won' },
			moveCount: 53,
		});
		const lostSnapshot = createSnapshot({
			board: { ...baseBoard, phase: 'lost' },
			moveCount: 20,
		});

		expect(shouldRecordAbandonLoss(wonSnapshot, 'new-deal')).toBe(false);
		expect(shouldRecordAbandonLoss(lostSnapshot, 'new-deal')).toBe(false);
	});

	it('tracks isFlawless accurately based on mistakes and rescueUsed on victory', async () => {
		const { storage } = createTestStorage();

		await recordClockRoundStats(
			{
				difficulty: 'hard',
				won: true,
				playTimeSeconds: 75,
				moveCount: 53,
				mistakes: 0,
				revealedKings: 4,
				rescueUsed: false,
			},
			storage,
		);

		await recordClockRoundStats(
			{
				difficulty: 'easy',
				won: true,
				playTimeSeconds: 90,
				moveCount: 54,
				mistakes: 0,
				revealedKings: 4,
				rescueUsed: true,
			},
			storage,
		);

		const stats = await getGameStats('clock-patience', storage);
		expect(stats.overall.gamesWon).toBe(2);
		expect(stats.overall.flawlessWins).toBe(1);
		expect(stats.byBucket.hard?.bestTimeSeconds).toBe(75);
		expect(stats.byBucket.hard?.bestMoves).toBe(53);
		expect(stats.lifetimeMetrics.revealedKings).toBe(8);
		expect(stats.lifetimeMetrics.rescueUsed).toBe(1);
	});
});
