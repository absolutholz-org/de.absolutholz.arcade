import { createGameStorage, getGameStats } from '@arcade/lib-storage';
import { MemoryStorageDriver } from '@arcade/lib-storage/drivers/memoryDriver';
import { describe, expect, it } from 'vitest';
import { dealFromSeed } from './generator';
import {
	abandonForNewDeal,
	loadActiveGame,
	loadSettings,
	recordFreeCellRoundStats,
	restartSameDeal,
	saveActiveGame,
	saveSettings,
	shouldRecordAbandonLoss,
} from './storage';
import { DEFAULT_FREECELL_SETTINGS, type FreeCellSessionSnapshot } from './types';
import { applyMove } from './validator';

function createTestStorage() {
	const driver = new MemoryStorageDriver();
	return {
		driver,
		storage: createGameStorage('freecell', { driver }),
	};
}

function createSnapshot(overrides: Partial<FreeCellSessionSnapshot> = {}): FreeCellSessionSnapshot {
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
		cardsToFoundation: 0,
		supermovesExecuted: 0,
		maxFreeCellsUsed: 0,
		updatedAt: 1_700_000_000_000,
		...overrides,
	};
}

describe('FreeCell storage & Restart vs. New Deal loss logic', () => {
	it('namespaces keys under arcade::freecell::* and round-trips settings and active game', async () => {
		const { driver, storage } = createTestStorage();

		expect(await loadSettings(storage)).toEqual(DEFAULT_FREECELL_SETTINGS);

		await saveSettings({ ...DEFAULT_FREECELL_SETTINGS, tapToAutoMove: true }, storage);
		expect(await loadSettings(storage)).toEqual({ ...DEFAULT_FREECELL_SETTINGS, tapToAutoMove: true });

		const snapshot = createSnapshot();
		await saveActiveGame(snapshot, storage);
		expect(await loadActiveGame(storage)).toEqual(snapshot);

		const rawKeys = await driver.getAllKeys();
		expect(rawKeys).toContain('arcade::freecell::settings');
		expect(rawKeys).toContain('arcade::freecell::activeGame');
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

		const stats = await getGameStats('freecell', storage);
		expect(stats.overall.gamesPlayed).toBe(0);
		expect(stats.overall.gamesLost).toBe(0);
	});

	it('>= 1 move made + Restart Same Deal: resets to move 0 WITHOUT recording a loss', async () => {
		const { storage } = createTestStorage();
		const initialBoard = dealFromSeed(555, 'medium');
		const movedBoard = applyMove(initialBoard, {
			from: { zone: 'cascade', index: 0, cardIndex: 6 },
			to: { zone: 'freecell', index: 0 },
			cardCount: 1,
		});

		const activeSnapshot = createSnapshot({
			initialBoard,
			board: movedBoard,
			moveCount: 5,
			undoCount: 1,
			elapsedSeconds: 88,
			cardsToFoundation: 2,
			supermovesExecuted: 1,
			maxFreeCellsUsed: 2,
		});

		expect(shouldRecordAbandonLoss(activeSnapshot, 'restart')).toBe(false);

		const { snapshot: restarted, recordedLoss } = await restartSameDeal(activeSnapshot, storage);
		expect(recordedLoss).toBe(false);
		expect(restarted.board).toEqual(initialBoard);
		expect(restarted.moveCount).toBe(0);
		expect(restarted.undoCount).toBe(0);
		expect(restarted.elapsedSeconds).toBe(0);
		expect(restarted.cardsToFoundation).toBe(0);
		expect(restarted.supermovesExecuted).toBe(0);
		expect(restarted.maxFreeCellsUsed).toBe(0);

		const stats = await getGameStats('freecell', storage);
		expect(stats.overall.gamesPlayed).toBe(0);
		expect(stats.overall.gamesLost).toBe(0);
	});

	it('>= 1 move made + New Deal (abandon): records won: false and clears active game', async () => {
		const { storage } = createTestStorage();
		const activeSnapshot = createSnapshot({
			difficulty: 'hard',
			moveCount: 3,
			elapsedSeconds: 60,
			cardsToFoundation: 1,
		});
		await saveActiveGame(activeSnapshot, storage);

		expect(shouldRecordAbandonLoss(activeSnapshot, 'new-deal')).toBe(true);

		const result = await abandonForNewDeal(activeSnapshot, storage);
		expect(result.recordedLoss).toBe(true);
		expect(await loadActiveGame(storage)).toBeNull();

		const stats = await getGameStats('freecell', storage);
		expect(stats.overall.gamesPlayed).toBe(1);
		expect(stats.overall.gamesWon).toBe(0);
		expect(stats.overall.gamesLost).toBe(1);
		expect(stats.byBucket.hard?.gamesLost).toBe(1);
	});

	it('tracks isFlawless accurately based on undoCount on victory', async () => {
		const { storage } = createTestStorage();

		await recordFreeCellRoundStats(
			{
				difficulty: 'expert',
				won: true,
				playTimeSeconds: 110,
				moveCount: 84,
				undoCount: 0,
				cardsToFoundation: 52,
				supermovesExecuted: 6,
			},
			storage,
		);

		await recordFreeCellRoundStats(
			{
				difficulty: 'expert',
				won: true,
				playTimeSeconds: 140,
				moveCount: 92,
				undoCount: 2,
				cardsToFoundation: 52,
				supermovesExecuted: 4,
			},
			storage,
		);

		const stats = await getGameStats('freecell', storage);
		expect(stats.overall.gamesWon).toBe(2);
		expect(stats.overall.flawlessWins).toBe(1);
		expect(stats.byBucket.expert?.bestTimeSeconds).toBe(110);
		expect(stats.byBucket.expert?.bestMoves).toBe(84);
		expect(stats.lifetimeMetrics.cardsToFoundation).toBe(104);
		expect(stats.lifetimeMetrics.supermovesExecuted).toBe(10);
	});
});
