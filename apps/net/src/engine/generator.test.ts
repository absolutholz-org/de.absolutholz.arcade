import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBoardFromSnapshot, generateNetPuzzle } from './generator.ts';
import { countPorts, hasDirection } from './rotator.ts';
import {
	DIFFICULTY_CONFIGS,
	DIR_EAST,
	DIR_NORTH,
	DIR_SOUTH,
	DIR_WEST,
	type Difficulty,
	type GameSnapshot,
} from './types.ts';
import { validateBoard } from './validator.ts';

function createSeededRandom(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 0x100000000;
	};
}

describe('Net Engine: Generator', () => {
	const difficulties: Difficulty[] = ['easy', 'medium', 'hard', 'expert', 'master'];

	for (const diff of difficulties) {
		it(`generates a valid board for ${diff} difficulty`, () => {
			const board = generateNetPuzzle(diff);
			const expected = DIFFICULTY_CONFIGS[diff];

			assert.equal(board.rows, expected.rows);
			assert.equal(board.cols, expected.cols);
			assert.equal(board.rootRow, Math.floor(expected.rows / 2));
			assert.equal(board.rootCol, Math.floor(expected.cols / 2));

			// Check all cells have at least 1 connection in solution
			for (let r = 0; r < board.rows; r++) {
				for (let c = 0; c < board.cols; c++) {
					const cell = board.grid[r][c];
					assert.ok(countPorts(cell.solutionMask) >= 1, `Cell (${r}, ${c}) has no ports in solution`);
				}
			}

			// Root node should be powered
			const rootCell = board.grid[board.rootRow][board.rootCol];
			assert.equal(rootCell.isRoot, true);
			assert.equal(rootCell.isPowered, true);
		});
	}

	it('restores a board from snapshot accurately', () => {
		const board = generateNetPuzzle('easy');
		const snapshot: GameSnapshot = {
			difficulty: 'easy',
			rows: board.rows,
			cols: board.cols,
			rootRow: board.rootRow,
			rootCol: board.rootCol,
			cells: board.grid.flatMap((row) =>
				row.map((cell) => ({
					row: cell.row,
					col: cell.col,
					solutionMask: cell.solutionMask,
					currentMask: cell.currentMask,
					rotation: cell.rotation,
					isLocked: cell.isLocked,
				})),
			),
			movesCount: 5,
			elapsedTimeSeconds: 42,
			isSolved: false,
			timestamp: Date.now(),
		};

		const restored = createBoardFromSnapshot(snapshot);
		assert.equal(restored.rows, board.rows);
		assert.equal(restored.cols, board.cols);
		assert.equal(restored.rootRow, board.rootRow);
		assert.equal(restored.rootCol, board.rootCol);
		assert.equal(restored.grid[0][0].currentMask, board.grid[0][0].currentMask);
		assert.equal(restored.grid[0][0].solutionMask, board.grid[0][0].solutionMask);
	});

	it('solution state is 100% solved and powered when un-shuffled', () => {
		const board = generateNetPuzzle('easy');
		// Force all cells back to solutionMask
		const solvedBoard = {
			...board,
			grid: board.grid.map((row) =>
				row.map((cell) => ({
					...cell,
					currentMask: cell.solutionMask,
					isPowered: true,
				})),
			),
		};

		const validation = validateBoard(solvedBoard);
		assert.equal(validation.isSolved, true);
		assert.equal(validation.poweredCount, board.rows * board.cols);
		assert.equal(validation.leakingPortsCount, 0);
	});

	it('generates and validates a landscape 11x15 master puzzle (165 tiles) when un-shuffled', () => {
		const board = generateNetPuzzle('master', createSeededRandom(1337), false, 'landscape');
		assert.equal(board.rows, 11);
		assert.equal(board.cols, 15);
		assert.equal(board.rootRow, 5);
		assert.equal(board.rootCol, 7);
		assert.equal(board.wrapGrid, false);

		const solvedBoard = {
			...board,
			grid: board.grid.map((row) =>
				row.map((cell) => ({
					...cell,
					currentMask: cell.solutionMask,
				})),
			),
		};

		const validation = validateBoard(solvedBoard);
		assert.equal(validation.isSolved, true);
		assert.equal(validation.poweredCount, 165);
		assert.equal(validation.leakingPortsCount, 0);
	});

	it('generates and validates a portrait 15x11 master puzzle (165 tiles) when un-shuffled', () => {
		const board = generateNetPuzzle('master', createSeededRandom(1337), false, 'portrait');
		assert.equal(board.rows, 15);
		assert.equal(board.cols, 11);
		assert.equal(board.rootRow, 7);
		assert.equal(board.rootCol, 5);
		assert.equal(board.wrapGrid, false);

		const solvedBoard = {
			...board,
			grid: board.grid.map((row) =>
				row.map((cell) => ({
					...cell,
					currentMask: cell.solutionMask,
				})),
			),
		};

		const validation = validateBoard(solvedBoard);
		assert.equal(validation.isSolved, true);
		assert.equal(validation.poweredCount, 165);
		assert.equal(validation.leakingPortsCount, 0);
	});

	it('generates toroidal wrapGrid puzzles with cross-border edges and zero false leaks when solved', () => {
		const board = generateNetPuzzle('medium', createSeededRandom(42), true);
		assert.equal(board.wrapGrid, true);

		// Verify at least one edge wraps across the outer grid boundary in the solution
		let wrappedEdges = 0;
		for (let c = 0; c < board.cols; c++) {
			if (
				hasDirection(board.grid[0][c].solutionMask, DIR_NORTH) &&
				hasDirection(board.grid[board.rows - 1][c].solutionMask, DIR_SOUTH)
			) {
				wrappedEdges++;
			}
		}
		for (let r = 0; r < board.rows; r++) {
			if (
				hasDirection(board.grid[r][0].solutionMask, DIR_WEST) &&
				hasDirection(board.grid[r][board.cols - 1].solutionMask, DIR_EAST)
			) {
				wrappedEdges++;
			}
		}
		assert.ok(wrappedEdges > 0, 'Expected toroidal puzzle to contain at least one cross-border wrapped edge');

		// Un-shuffle and validate
		const solvedBoard = {
			...board,
			grid: board.grid.map((row) =>
				row.map((cell) => ({
					...cell,
					currentMask: cell.solutionMask,
				})),
			),
		};

		const validation = validateBoard(solvedBoard);
		assert.equal(validation.isSolved, true);
		assert.equal(validation.poweredCount, board.rows * board.cols);
		assert.equal(validation.leakingPortsCount, 0);
	});

	it('preserves wrapGrid when restoring from snapshot', () => {
		const board = generateNetPuzzle('easy', createSeededRandom(99), true);
		const snapshot: GameSnapshot = {
			difficulty: 'easy',
			rows: board.rows,
			cols: board.cols,
			rootRow: board.rootRow,
			rootCol: board.rootCol,
			wrapGrid: true,
			cells: board.grid.flatMap((row) =>
				row.map((cell) => ({
					row: cell.row,
					col: cell.col,
					solutionMask: cell.solutionMask,
					currentMask: cell.currentMask,
					rotation: cell.rotation,
					isLocked: cell.isLocked,
				})),
			),
			movesCount: 2,
			elapsedTimeSeconds: 10,
			isSolved: false,
			timestamp: Date.now(),
		};

		const restored = createBoardFromSnapshot(snapshot);
		assert.equal(restored.wrapGrid, true);
	});
});
