import { createGameStorage, getGameStats } from '@arcade/lib-storage';
import { MemoryStorageDriver } from '@arcade/lib-storage/drivers/memoryDriver';
import { describe, expect, it } from 'vitest';
import { dealFromSeed } from './generator';
import {
	abandonForNewDeal,
	loadActiveGame,
	loadSettings,
	recordPyramidRoundStats,
	restartSameDeal,
	saveActiveGame,
	saveSettings,
	shouldRecordAbandonLoss,
} from './storage';
import { DEFAULT_PYRAMID_SETTINGS, type PyramidSessionSnapshot } from './types';
import { applyMove } from './validator';

function createTestStorage() {
	const driver = new MemoryStorageDriver();
	return {
		driver,
		storage: createGameStorage('pyramid', { driver }),
	};
}

function createSnapshot(overrides: Partial<PyramidSessionSnapshot> = {}): PyramidSessionSnapshot {
	const initialBoard = dealFromSeed(555, 'medium');
	return {
		schemaVersion: 1,
		difficulty: 'medium',
		dealSeed: 555,
		initialBoard,
		board: initialBoard,
		status: 'playing',
		elapsedSeconds: 45,
		moveCount: 0,
		undoCount: 0,
		removedCount: 0,
		score: 0,
		stockRecycles: 0,
		updatedAt: 1_700_000_000_000,
		...overrides,
	};
}

describe('Pyramid storage & Restart vs. New Deal loss logic', () => {
	it('namespaces keys under arcade::pyramid::* and round-trips settings and active game', async () => {
		const { driver, storage } = createTestStorage();

		expect(await loadSettings(storage)).toEqual(DEFAULT_PYRAMID_SETTINGS);

		await saveSettings({ ...DEFAULT_PYRAMID_SETTINGS, allowStockPairing: true }, storage);
		expect(await loadSettings(storage)).toEqual({ ...DEFAULT_PYRAMID_SETTINGS, allowStockPairing: true });

		const snapshot = createSnapshot();
		await saveActiveGame(snapshot, storage);
		expect(await loadActiveGame(storage)).toEqual(snapshot);

		const rawKeys = await driver.getAllKeys();
		expect(rawKeys).toContain('arcade::pyramid::settings');
		expect(rawKeys).toContain('arcade::pyramid::activeGame');
	});

	it('0 moves made: neither Restart nor New Deal records a result', async () => {
		const { storage } = createTestStorage();
		const zeroMoveSnapshot = createSnapshot({ moveCount: 0, elapsedSeconds: 12 });

		expect(shouldRecordAbandonLoss(zeroMoveSnapshot, 'restart')).toBe(false);
		expect(shouldRecordAbandonLoss(zeroMoveSnapshot, 'new-deal')).toBe(false);

		const restartResult = await restartSameDeal(zeroMoveSnapshot, storage);
		expect(restartResult.recordedLoss).toBe(false);

		const abandonResult = await abandonForNewDeal(zeroMoveSnapshot, storage);
		expect(abandonResult.recordedLoss).toBe(false);

		const stats = await getGameStats('pyramid', storage);
		expect(stats.overall.gamesPlayed).toBe(0);
		expect(stats.overall.gamesLost).toBe(0);
	});

	it('>= 1 move made + Restart Same Deal: resets to move 0 WITHOUT recording a loss', async () => {
		const { storage } = createTestStorage();
		const initialBoard = dealFromSeed(555, 'medium');
		const movedBoard = applyMove(initialBoard, { type: 'draw-stock' });

		const activeSnapshot = createSnapshot({
			initialBoard,
			board: movedBoard,
			moveCount: 5,
			undoCount: 1,
			elapsedSeconds: 88,
			removedCount: 4,
			score: 40,
			stockRecycles: 1,
		});

		expect(shouldRecordAbandonLoss(activeSnapshot, 'restart')).toBe(false);

		const { snapshot: restarted, recordedLoss } = await restartSameDeal(activeSnapshot, storage);
		expect(recordedLoss).toBe(false);
		expect(restarted.board).toEqual(initialBoard);
		expect(restarted.moveCount).toBe(0);
		expect(restarted.undoCount).toBe(0);
		expect(restarted.elapsedSeconds).toBe(0);
		expect(restarted.removedCount).toBe(0);
		expect(restarted.score).toBe(0);
		expect(restarted.stockRecycles).toBe(0);

		const stats = await getGameStats('pyramid', storage);
		expect(stats.overall.gamesPlayed).toBe(0);
		expect(stats.overall.gamesLost).toBe(0);
	});

	it('>= 1 move made + New Deal (abandon): records won: false and clears active game', async () => {
		const { storage } = createTestStorage();
		const activeSnapshot = createSnapshot({
			difficulty: 'expert',
			moveCount: 3,
			elapsedSeconds: 60,
			removedCount: 2,
			score: 20,
		});
		await saveActiveGame(activeSnapshot, storage);

		expect(shouldRecordAbandonLoss(activeSnapshot, 'new-deal')).toBe(true);

		const result = await abandonForNewDeal(activeSnapshot, storage);
		expect(result.recordedLoss).toBe(true);
		expect(await loadActiveGame(storage)).toBeNull();

		const stats = await getGameStats('pyramid', storage);
		expect(stats.overall.gamesPlayed).toBe(1);
		expect(stats.overall.gamesWon).toBe(0);
		expect(stats.overall.gamesLost).toBe(1);
		expect(stats.byBucket.expert?.gamesLost).toBe(1);
	});

	it('tracks isFlawless accurately based on undoCount on victory', async () => {
		const { storage } = createTestStorage();

		await recordPyramidRoundStats(
			{
				difficulty: 'hard',
				won: true,
				playTimeSeconds: 95,
				moveCount: 42,
				undoCount: 0,
				removedCount: 28,
				score: 1200,
				stockRecycles: 1,
			},
			storage,
		);

		await recordPyramidRoundStats(
			{
				difficulty: 'hard',
				won: true,
				playTimeSeconds: 130,
				moveCount: 51,
				undoCount: 2,
				removedCount: 28,
				score: 1150,
				stockRecycles: 1,
			},
			storage,
		);

		const stats = await getGameStats('pyramid', storage);
		expect(stats.overall.gamesWon).toBe(2);
		expect(stats.overall.flawlessWins).toBe(1);
		expect(stats.byBucket.hard?.bestTimeSeconds).toBe(95);
		expect(stats.byBucket.hard?.bestMoves).toBe(42);
		expect(stats.lifetimeMetrics.removedCount).toBe(56);
		expect(stats.lifetimeMetrics.score).toBe(2350);
		expect(stats.lifetimeMetrics.stockRecycles).toBe(2);
	});
});
