import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { countRemainingTiles, hasValidMoves, isFrozenTile, isPrismTile, isStoneTile } from './board.ts';
import { generateBoard, verifySolvableSolution } from './generator.ts';
import { DIFFICULTIES, DIFFICULTY_CONFIGS } from './types.ts';

describe('Cascade board generator', () => {
	it('generates a deterministic board matching each difficulty dimensions and color count', () => {
		for (const difficulty of DIFFICULTIES) {
			const config = DIFFICULTY_CONFIGS[difficulty];
			const first = generateBoard(difficulty, 424242);
			const second = generateBoard(difficulty, 424242);

			assert.equal(first.board.length, config.rows);
			assert.equal(first.board[0]?.length, config.cols);
			assert.equal(countRemainingTiles(first.board), config.rows * config.cols);
			assert.equal(hasValidMoves(first.board), true);
			assert.deepEqual(first.board, second.board);

			const maxColor = config.colorCount - 1;
			for (const row of first.board) {
				for (const cell of row) {
					assert.ok(cell !== null);
					assert.ok(cell.color >= 0 && cell.color <= maxColor);
				}
			}
		}
	});

	it('generates 5-color master (15x10) and chaos (20x15) boards using all 5 tile colors', () => {
		const fiveColorTiers = [
			{ difficulty: 'master' as const, cols: 15, rows: 10 },
			{ difficulty: 'chaos' as const, cols: 20, rows: 15 },
		];

		for (const tier of fiveColorTiers) {
			const config = DIFFICULTY_CONFIGS[tier.difficulty];
			assert.equal(config.cols, tier.cols);
			assert.equal(config.rows, tier.rows);
			assert.equal(config.colorCount, 5);

			const generated = generateBoard(tier.difficulty, 1337);
			assert.equal(generated.difficulty, tier.difficulty);
			assert.equal(generated.board.length, tier.rows);
			assert.equal(generated.board[0]?.length, tier.cols);
			assert.equal(countRemainingTiles(generated.board), tier.cols * tier.rows);
			assert.equal(hasValidMoves(generated.board), true);

			const seenColors = new Set<number>();
			for (const row of generated.board) {
				for (const cell of row) {
					assert.ok(cell !== null);
					seenColors.add(cell.color);
				}
			}

			assert.deepEqual(
				[...seenColors].sort((a, b) => a - b),
				[0, 1, 2, 3, 4],
			);
		}
	});

	it('swaps cols and rows in portrait orientation for rectangular difficulties while preserving tile count', () => {
		const portraitCases = [
			{ difficulty: 'beginner' as const, cols: 5, rows: 5, totalTiles: 25 },
			{ difficulty: 'easy' as const, cols: 5, rows: 10, totalTiles: 50 },
			{ difficulty: 'master' as const, cols: 10, rows: 15, totalTiles: 150 },
			{ difficulty: 'chaos' as const, cols: 15, rows: 20, totalTiles: 300 },
			{ difficulty: 'ultra' as const, cols: 15, rows: 20, totalTiles: 300 },
		];

		for (const testCase of portraitCases) {
			const generated = generateBoard(testCase.difficulty, 2026, 'portrait');
			assert.equal(generated.difficulty, testCase.difficulty);
			assert.equal(generated.board.length, testCase.rows);
			assert.equal(generated.board[0]?.length, testCase.cols);
			assert.equal(countRemainingTiles(generated.board), testCase.totalTiles);
			assert.equal(hasValidMoves(generated.board), true);
		}
	});

	it('generates 6-color ultra (20x15) boards using all 6 tile colors', () => {
		const config = DIFFICULTY_CONFIGS.ultra;
		assert.equal(config.cols, 20);
		assert.equal(config.rows, 15);
		assert.equal(config.colorCount, 6);

		const generated = generateBoard('ultra', 9901);
		assert.equal(generated.board.length, 15);
		assert.equal(generated.board[0]?.length, 20);
		assert.equal(countRemainingTiles(generated.board), 300);

		const seenColors = new Set<number>();
		for (const row of generated.board) {
			for (const cell of row) {
				assert.ok(cell !== null);
				seenColors.add(cell.color);
			}
		}
		assert.deepEqual(
			[...seenColors].sort((a, b) => a - b),
			[0, 1, 2, 3, 4, 5],
		);
	});

	it('reverse-builds guaranteed-clearable boards with a verified Perfect Clear solution', () => {
		const tiers = ['beginner', 'easy', 'normal', 'hard', 'master', 'ultra'] as const;
		for (const difficulty of tiers) {
			const generated = generateBoard(difficulty, 7777, 'landscape', { solvable: true });
			assert.ok(generated.solution && generated.solution.length > 0, `expected solution for ${difficulty}`);
			assert.equal(
				verifySolvableSolution(generated.board, generated.solution),
				true,
				`solution must achieve Perfect Clear for ${difficulty}`,
			);
		}

		// Also verify portrait orientation
		const portrait = generateBoard('easy', 7777, 'portrait', { solvable: true });
		assert.equal(portrait.board.length, 10);
		assert.equal(portrait.board[0]?.length, 5);
		assert.ok(portrait.solution && portrait.solution.length > 0);
		assert.equal(verifySolvableSolution(portrait.board, portrait.solution), true);
	});

	it('deterministically applies Stone, Ice, and Prism board twists while guaranteeing a valid move', () => {
		const first = generateBoard('normal', 5150, 'landscape', { stone: true, ice: true, prism: true });
		const second = generateBoard('normal', 5150, 'landscape', { stone: true, ice: true, prism: true });

		assert.deepEqual(first.board, second.board);
		assert.equal(hasValidMoves(first.board), true);

		let stoneCount = 0;
		let iceCount = 0;
		let prismCount = 0;
		for (const row of first.board) {
			for (const cell of row) {
				if (isStoneTile(cell)) stoneCount += 1;
				if (isFrozenTile(cell)) iceCount += 1;
				if (isPrismTile(cell)) prismCount += 1;
			}
		}

		assert.ok(stoneCount >= 1, 'expected at least 1 Stone tile');
		assert.ok(iceCount >= 2, 'expected at least 2 Frozen tiles');
		assert.equal(prismCount, 2, 'expected 2 Prism tiles on 150-tile board');
		assert.equal(countRemainingTiles(first.board), 150 - stoneCount);
	});
});
