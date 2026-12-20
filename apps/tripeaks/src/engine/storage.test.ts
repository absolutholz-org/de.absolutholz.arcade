import { createGameStorage, getGameStats } from '@arcade/lib-storage';
import { MemoryStorageDriver } from '@arcade/lib-storage/drivers/memoryDriver';
import { describe, expect, it } from 'vitest';
import { dealFromSeed } from './generator';
import {
	abandonForNewDeal,
	loadActiveGame,
	loadSettings,
	recordTriPeaksRoundStats,
	restartSameDeal,
	saveActiveGame,
	saveSettings,
	shouldRecordAbandonLoss,
} from './storage';
import { DEFAULT_TRIPEAKS_SETTINGS, type TriPeaksSessionSnapshot } from './types';
import { applyMove } from './validator';

function createTestStorage() {
	const driver = new MemoryStorageDriver();
	return {
		driver,
		storage: createGameStorage('tripeaks', { driver }),
	};
}

function createSnapshot(overrides: Partial<TriPeaksSessionSnapshot> = {}): TriPeaksSessionSnapshot {
	const initialBoard = dealFromSeed(909, 'medium');
	return {
		schemaVersion: 1,
		difficulty: 'medium',
		dealSeed: 909,
		initialBoard,
		board: initialBoard,
		status: 'playing',
		elapsedSeconds: 32,
		moveCount: 0,
		undoCount: 0,
		stockDraws: 0,
		updatedAt: 1_700_000_000_000,
		...overrides,
	};
}

describe('TriPeaks storage & Restart vs. New Deal loss logic', () => {
	it('namespaces keys under arcade::tripeaks::* and round-trips settings and active game', async () => {
		const { driver, storage } = createTestStorage();

		expect(await loadSettings(storage)).toEqual(DEFAULT_TRIPEAKS_SETTINGS);

		await saveSettings({ confirmDealAbandon: false }, storage);
		expect(await loadSettings(storage)).toEqual({ confirmDealAbandon: false });

		const snapshot = createSnapshot();
		await saveActiveGame(snapshot, storage);
		expect(await loadActiveGame(storage)).toEqual(snapshot);

		const rawKeys = await driver.getAllKeys();
		expect(rawKeys).toContain('arcade::tripeaks::settings');
		expect(rawKeys).toContain('arcade::tripeaks::activeGame');
	});

	it('0 moves made: neither Restart nor New Deal records a result', async () => {
		const { storage } = createTestStorage();
		const zeroMoveSnapshot = createSnapshot({ moveCount: 0, elapsedSeconds: 15 });

		expect(shouldRecordAbandonLoss(zeroMoveSnapshot, 'restart')).toBe(false);
		expect(shouldRecordAbandonLoss(zeroMoveSnapshot, 'new-deal')).toBe(false);

		const restartResult = await restartSameDeal(zeroMoveSnapshot, storage);
		expect(restartResult.recordedLoss).toBe(false);

		const abandonResult = await abandonForNewDeal(zeroMoveSnapshot, storage);
		expect(abandonResult.recordedLoss).toBe(false);

		const stats = await getGameStats('tripeaks', storage);
		expect(stats.overall.gamesPlayed).toBe(0);
		expect(stats.overall.gamesLost).toBe(0);
	});

	it('>= 1 move made + Restart Same Deal: resets to move 0 WITHOUT recording a loss', async () => {
		const { storage } = createTestStorage();
		const initialBoard = dealFromSeed(909, 'medium');
		const movedBoard = applyMove(initialBoard, { type: 'draw-stock' });

		const activeSnapshot = createSnapshot({
			initialBoard,
			board: movedBoard,
			moveCount: 3,
			undoCount: 1,
			elapsedSeconds: 50,
			stockDraws: 1,
		});

		expect(shouldRecordAbandonLoss(activeSnapshot, 'restart')).toBe(false);

		const { snapshot: restarted, recordedLoss } = await restartSameDeal(activeSnapshot, storage);
		expect(recordedLoss).toBe(false);
		expect(restarted.board).toEqual(initialBoard);
		expect(restarted.moveCount).toBe(0);
		expect(restarted.undoCount).toBe(0);
		expect(restarted.elapsedSeconds).toBe(0);
		expect(restarted.stockDraws).toBe(0);

		const stats = await getGameStats('tripeaks', storage);
		expect(stats.overall.gamesPlayed).toBe(0);
		expect(stats.overall.gamesLost).toBe(0);
	});

	it('>= 1 move made + New Deal (abandon): records won: false and clears active game', async () => {
		const { storage } = createTestStorage();
		const activeSnapshot = createSnapshot({
			difficulty: 'expert',
			moveCount: 6,
			elapsedSeconds: 42,
			stockDraws: 3,
		});
		await saveActiveGame(activeSnapshot, storage);

		expect(shouldRecordAbandonLoss(activeSnapshot, 'new-deal')).toBe(true);

		const result = await abandonForNewDeal(activeSnapshot, storage);
		expect(result.recordedLoss).toBe(true);
		expect(await loadActiveGame(storage)).toBeNull();

		const stats = await getGameStats('tripeaks', storage);
		expect(stats.overall.gamesPlayed).toBe(1);
		expect(stats.overall.gamesWon).toBe(0);
		expect(stats.overall.gamesLost).toBe(1);
		expect(stats.byBucket.expert?.gamesLost).toBe(1);
	});

	it('tracks isFlawless and customMetrics accurately on victory', async () => {
		const { storage } = createTestStorage();

		await recordTriPeaksRoundStats(
			{
				difficulty: 'hard',
				won: true,
				playTimeSeconds: 95,
				moveCount: 38,
				undoCount: 0,
				maxStreak: 11,
				peaksCleared: 3,
				stockDraws: 10,
			},
			storage,
		);

		await recordTriPeaksRoundStats(
			{
				difficulty: 'hard',
				won: true,
				playTimeSeconds: 120,
				moveCount: 44,
				undoCount: 2,
				maxStreak: 7,
				peaksCleared: 3,
				stockDraws: 16,
			},
			storage,
		);

		const stats = await getGameStats('tripeaks', storage);
		expect(stats.overall.gamesWon).toBe(2);
		expect(stats.overall.flawlessWins).toBe(1);
		expect(stats.byBucket.hard?.bestTimeSeconds).toBe(95);
		expect(stats.byBucket.hard?.bestMoves).toBe(38);
		expect(stats.lifetimeMetrics.peaksCleared).toBe(6);
		expect(stats.lifetimeMetrics.stockDraws).toBe(26);
	});
});
