import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { describe, it } from 'node:test';
import { generateTentsGrid } from './generator.ts';
import { getPresetById, PRESET_PUZZLES } from './presets/index.ts';
import { solveTents } from './solver.ts';
import type { PuzzleDefinition } from './types.ts';
import { checkBipartiteMatching, createBoardFromPuzzle, evaluateBoard } from './validator.ts';

describe('Tents - Solver Engine', () => {
	it('solves known easy-1 puzzle to exact unique solution', () => {
		const puzzle = getPresetById('easy-1');
		assert.ok(puzzle);

		const result = solveTents(puzzle);
		assert.equal(result.isUnique, true);
		assert.equal(result.solutions.length, 1);

		const expected = puzzle.solution?.sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));
		assert.deepEqual(result.solutions[0], expected);
	});

	it('detects multiple solutions on ambiguous symmetrical puzzle', () => {
		// A 4x4 grid with 2 trees and 2 tents where either diagonal placement is valid
		// Row clues: [1, 0, 1, 0], Col clues: [1, 0, 1, 0]
		// Trees at (0, 1) and (2, 1).
		// Tents can be at (0, 0) and (2, 2) OR (0, 2) and (2, 0).
		const ambiguousPuzzle: PuzzleDefinition = {
			id: 'ambiguous-test',
			difficulty: 'easy',
			size: 4,
			trees: [
				{ row: 0, col: 1 },
				{ row: 2, col: 1 },
			],
			rowClues: [1, 0, 1, 0],
			colClues: [1, 0, 1, 0],
		};

		const result = solveTents(ambiguousPuzzle, 2);
		assert.equal(result.isUnique, false);
		assert.equal(result.solutions.length, 2);
	});

	it('returns zero solutions when line clues sum does not match tree count', () => {
		const invalidCluePuzzle: PuzzleDefinition = {
			id: 'invalid-clues',
			difficulty: 'easy',
			size: 4,
			trees: [{ row: 1, col: 1 }],
			rowClues: [2, 0, 0, 0], // Sum = 2, trees = 1
			colClues: [1, 0, 0, 0], // Sum = 1
		};

		const result = solveTents(invalidCluePuzzle);
		assert.equal(result.isUnique, false);
		assert.equal(result.solutions.length, 0);
	});

	it('returns zero solutions when a tree has zero orthogonal empty space', () => {
		// Tree surrounded by edges or row/col 0 clues
		const impossibleTreePuzzle: PuzzleDefinition = {
			id: 'impossible-tree',
			difficulty: 'easy',
			size: 4,
			trees: [{ row: 0, col: 0 }],
			rowClues: [1, 0, 0, 0],
			colClues: [0, 0, 0, 1], // Col 0 has 0 tents, Row 1 has 0 tents -> tree at (0,0) has no candidate neighbor!
		};

		const result = solveTents(impossibleTreePuzzle);
		assert.equal(result.isUnique, false);
		assert.equal(result.solutions.length, 0);
	});

	it('verifies all 40 curated presets have verified unique solutions', () => {
		assert.equal(PRESET_PUZZLES.length, 40, 'Must have exactly 40 curated presets');
		for (const preset of PRESET_PUZZLES) {
			const result = solveTents(preset, 2);
			assert.equal(
				result.isUnique,
				true,
				`Preset ${preset.id} (${preset.difficulty}) must have a unique solution`,
			);
			assert.equal(result.solutions.length, 1);
		}
	});

	it('returns zero solutions when 1D run packing or bipartite matching makes board unsolvable', () => {
		// Two trees at (0, 1) and (2, 1), row 1 requires 2 tents, but only (1, 1) has adjacent trees.
		const unsolvablePacking: PuzzleDefinition = {
			id: 'unsolvable-packing',
			difficulty: 'easy',
			size: 4,
			trees: [
				{ row: 0, col: 1 },
				{ row: 2, col: 1 },
			],
			rowClues: [0, 2, 0, 0],
			colClues: [0, 1, 1, 0],
		};

		const packResult = solveTents(unsolvablePacking, 2);
		assert.equal(packResult.isUnique, false);
		assert.deepEqual(packResult.solutions, []);

		// Two forced tents at (0, 0) and (0, 2) both only touch the single tree at (0, 1),
		// while tree at (3, 3) cannot be paired -> bipartite matching impossible.
		const unsolvableBipartite: PuzzleDefinition = {
			id: 'unsolvable-bipartite',
			difficulty: 'easy',
			size: 4,
			trees: [
				{ row: 0, col: 1 },
				{ row: 3, col: 3 },
			],
			rowClues: [2, 0, 0, 0],
			colClues: [1, 0, 1, 0],
		};

		const bipResult = solveTents(unsolvableBipartite, 2);
		assert.equal(bipResult.isUnique, false);
		assert.deepEqual(bipResult.solutions, []);
	});

	it('treats maxNodes budget exhaustion conservatively as non-unique', () => {
		// Ambiguous puzzle aborted at 0 nodes must conservatively return isUnique: false
		const ambiguousPuzzle: PuzzleDefinition = {
			id: 'budget-test',
			difficulty: 'easy',
			size: 4,
			trees: [
				{ row: 0, col: 1 },
				{ row: 2, col: 1 },
			],
			rowClues: [1, 0, 1, 0],
			colClues: [1, 0, 1, 0],
		};

		const abortedResult = solveTents(ambiguousPuzzle, 2, 0);
		assert.equal(abortedResult.isUnique, false);
		assert.deepEqual(abortedResult.solutions, []);
	});

	it('solves 14x14 (24 tents) and 16x16 (32 tents) unique puzzles quickly and accurately', () => {
		const cases = [
			{ size: 14, tents: 24, seed: 14024 },
			{ size: 16, tents: 32, seed: 16032 },
		];

		for (const { size, tents, seed } of cases) {
			const puzzle = generateTentsGrid(size, tents, seed);
			const t0 = performance.now();
			const result = solveTents(puzzle, 2);
			const elapsedMs = performance.now() - t0;

			assert.equal(result.isUnique, true, `${size}x${size} puzzle must have a unique solution`);
			assert.equal(result.solutions.length, 1);
			assert.equal(result.solutions[0].length, tents);
			assert.ok(elapsedMs < 1000, `${size}x${size} solve took ${elapsedMs.toFixed(2)}ms (expected < 1000ms)`);

			// Verify full board validity & perfect bipartite matching
			const board = createBoardFromPuzzle(puzzle);
			for (const tent of result.solutions[0]) {
				board.grid[tent.row][tent.col].mark = 'tent';
			}
			const evaluation = evaluateBoard(board);
			assert.equal(evaluation.isSolved, true, `${size}x${size} solution must pass evaluateBoard`);
			assert.equal(evaluation.isBipartitePerfect, true);
			assert.equal(evaluation.touchingTents.size, 0);

			const matching = checkBipartiteMatching(puzzle.trees, result.solutions[0]);
			assert.equal(matching.isPerfect, true);
		}
	});
});
