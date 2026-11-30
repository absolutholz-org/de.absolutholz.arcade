import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateTracksPuzzle } from './generator.ts';
import { createBoardFromPuzzle } from './puzzles.ts';
import { hasUniqueSolution } from './solver.ts';
import { DIFFICULTY_GRID_SIZES, DIFFICULTY_LEVELS } from './types.ts';
import { checkVictory } from './validator.ts';

describe('Tracks Generator', () => {
	it('generates uniquely solvable puzzles for all difficulty levels with deterministic seeds', () => {
		for (const diff of DIFFICULTY_LEVELS) {
			const { width } = DIFFICULTY_GRID_SIZES[diff];
			const puzzle = generateTracksPuzzle(width, diff, `test-${diff}`, 101);

			assert.equal(puzzle.id, `test-${diff}`);
			assert.equal(puzzle.difficulty, diff);
			assert.equal(puzzle.size, width);
			assert.equal(puzzle.rowClues.length, width);
			assert.equal(puzzle.colClues.length, width);
			assert.equal(hasUniqueSolution(puzzle), true);

			const board = createBoardFromPuzzle(puzzle);
			for (const step of puzzle.solution) {
				board.grid[step.row][step.col] = step.track;
			}
			assert.equal(checkVictory(board), true);
		}
	});

	it('generates a valid uniquely solvable 12x12 puzzle rapidly', () => {
		const t0 = performance.now();
		const puzzle = generateTracksPuzzle(12, 'expert', 'test-12x12', 2026);
		const elapsedMs = performance.now() - t0;

		assert.equal(puzzle.id, 'test-12x12');
		assert.equal(puzzle.difficulty, 'expert');
		assert.equal(puzzle.size, 12);
		assert.equal(puzzle.rowClues.length, 12);
		assert.equal(puzzle.colClues.length, 12);
		assert.equal(hasUniqueSolution(puzzle), true);
		assert.ok(elapsedMs < 3000, `Expected 12x12 generation under 3000ms, got ${elapsedMs.toFixed(1)}ms`);

		const board = createBoardFromPuzzle(puzzle);
		for (const step of puzzle.solution) {
			board.grid[step.row][step.col] = step.track;
		}
		assert.equal(checkVictory(board), true);
	});
});
