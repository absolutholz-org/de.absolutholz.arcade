import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateTracksPuzzle } from './generator.ts';
import { createBoardFromPuzzle, STATIC_PUZZLES } from './puzzles.ts';
import { countTracksSolutions, hasUniqueSolution, solveTracksPuzzle } from './solver.ts';
import { DIFFICULTY_LEVELS } from './types.ts';
import { checkVictory } from './validator.ts';

describe('Tracks Solver', () => {
	it('uniquely solves all static puzzles across easy, medium, hard, and expert', () => {
		for (const diff of DIFFICULTY_LEVELS) {
			for (const puzzle of STATIC_PUZZLES[diff]) {
				assert.equal(hasUniqueSolution(puzzle), true, `Expected ${puzzle.id} to have a unique solution`);
				assert.equal(countTracksSolutions(puzzle, 2), 1);

				const solvedPath = solveTracksPuzzle(puzzle);
				assert.ok(solvedPath, `Expected solver to find a solution for ${puzzle.id}`);
				assert.equal(solvedPath.length, puzzle.solution.length);

				const board = createBoardFromPuzzle(puzzle);
				for (const step of solvedPath) {
					board.grid[step.row][step.col] = step.track;
				}
				assert.equal(checkVictory(board), true);
			}
		}
	});

	it('returns null and 0 solutions for impossible puzzles', () => {
		const base = STATIC_PUZZLES.easy[0];
		const badClues = {
			...base,
			rowClues: [0, 0, 0, 0, 0, 0],
		};
		assert.equal(solveTracksPuzzle(badClues), null);
		assert.equal(countTracksSolutions(badClues), 0);
		assert.equal(hasUniqueSolution(badClues), false);

		const conflictingFixed = {
			size: 3,
			rowClues: [2, 3, 2],
			colClues: [2, 3, 2],
			start: { row: 1, col: 0, side: 'W' as const },
			end: { row: 1, col: 2, side: 'E' as const },
			fixedCells: [{ row: 0, col: 0, track: 'straight-v' as const }],
		};
		assert.equal(solveTracksPuzzle(conflictingFixed), null);
		assert.equal(countTracksSolutions(conflictingFixed), 0);
		assert.equal(hasUniqueSolution(conflictingFixed), false);
	});

	it('detects ambiguous puzzles with multiple valid solutions', () => {
		const ambiguous = {
			size: 3,
			rowClues: [2, 3, 2],
			colClues: [2, 3, 2],
			start: { row: 1, col: 0, side: 'W' as const },
			end: { row: 1, col: 2, side: 'E' as const },
			fixedCells: [],
		};

		assert.equal(hasUniqueSolution(ambiguous), false);
		assert.equal(countTracksSolutions(ambiguous, 3), 2);

		const oneSolution = solveTracksPuzzle(ambiguous);
		assert.ok(oneSolution);
		assert.equal(oneSolution.length, 7);
	});

	it('rapidly solves and proves uniqueness on a 12x12 board', () => {
		const puzzle = generateTracksPuzzle(12, 'expert', 'test-12x12-solver', 42);
		const t0 = performance.now();
		assert.equal(hasUniqueSolution(puzzle), true);
		const solvedPath = solveTracksPuzzle(puzzle);
		const elapsedMs = performance.now() - t0;

		assert.ok(solvedPath, 'Expected solver to solve 12x12 puzzle');
		assert.equal(solvedPath.length, puzzle.solution.length);
		assert.ok(
			elapsedMs < 2000,
			`Expected 12x12 solve + uniqueness proof under 2000ms, got ${elapsedMs.toFixed(1)}ms`,
		);

		const board = createBoardFromPuzzle(puzzle);
		for (const step of solvedPath) {
			board.grid[step.row][step.col] = step.track;
		}
		assert.equal(checkVictory(board), true);
	});
});
