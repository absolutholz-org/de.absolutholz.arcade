import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { type Board, DIR_EAST, DIR_NORTH, DIR_SOUTH, DIR_WEST } from './types.ts';
import { updateBoardPoweredState, validateBoard } from './validator.ts';

describe('Net Engine: Validator', () => {
	it('validates a simple 2x2 fully connected network', () => {
		// (0,0) [E|S: 6] -- (0,1) [W|S: 12]
		//   |                 |
		// (1,0) [N|E: 3] -- (1,1) [N|W: 9]
		// Root at (0,0)
		const board: Board = {
			rows: 2,
			cols: 2,
			rootRow: 0,
			rootCol: 0,
			grid: [
				[
					{
						id: '0-0',
						row: 0,
						col: 0,
						isRoot: true,
						solutionMask: DIR_EAST | DIR_SOUTH,
						currentMask: DIR_EAST | DIR_SOUTH,
						rotation: 0,
						isPowered: true,
						isLocked: false,
					},
					{
						id: '0-1',
						row: 0,
						col: 1,
						isRoot: false,
						solutionMask: DIR_WEST | DIR_SOUTH,
						currentMask: DIR_WEST | DIR_SOUTH,
						rotation: 0,
						isPowered: true,
						isLocked: false,
					},
				],
				[
					{
						id: '1-0',
						row: 1,
						col: 0,
						isRoot: false,
						solutionMask: DIR_NORTH | DIR_EAST,
						currentMask: DIR_NORTH | DIR_EAST,
						rotation: 0,
						isPowered: true,
						isLocked: false,
					},
					{
						id: '1-1',
						row: 1,
						col: 1,
						isRoot: false,
						solutionMask: DIR_NORTH | DIR_WEST,
						currentMask: DIR_NORTH | DIR_WEST,
						rotation: 0,
						isPowered: true,
						isLocked: false,
					},
				],
			],
		};

		const result = validateBoard(board);
		assert.equal(result.isSolved, true);
		assert.equal(result.poweredCount, 4);
		assert.equal(result.leakingPortsCount, 0);
	});

	it('detects unpowered nodes and leaking ports when a tile is misaligned', () => {
		// Same 2x2 board but cell (1,1) rotated so its ports point off-grid (S|E: 6 instead of N|W: 9)
		const board: Board = {
			rows: 2,
			cols: 2,
			rootRow: 0,
			rootCol: 0,
			grid: [
				[
					{
						id: '0-0',
						row: 0,
						col: 0,
						isRoot: true,
						solutionMask: DIR_EAST | DIR_SOUTH,
						currentMask: DIR_EAST | DIR_SOUTH,
						rotation: 0,
						isPowered: true,
						isLocked: false,
					},
					{
						id: '0-1',
						row: 0,
						col: 1,
						isRoot: false,
						solutionMask: DIR_WEST | DIR_SOUTH,
						currentMask: DIR_WEST | DIR_SOUTH,
						rotation: 0,
						isPowered: true,
						isLocked: false,
					},
				],
				[
					{
						id: '1-0',
						row: 1,
						col: 0,
						isRoot: false,
						solutionMask: DIR_NORTH | DIR_EAST,
						currentMask: DIR_NORTH | DIR_EAST,
						rotation: 0,
						isPowered: true,
						isLocked: false,
					},
					{
						id: '1-1',
						row: 1,
						col: 1,
						isRoot: false,
						solutionMask: DIR_NORTH | DIR_WEST,
						currentMask: DIR_SOUTH | DIR_EAST, // rotated away!
						rotation: 180,
						isPowered: false,
						isLocked: false,
					},
				],
			],
		};

		const result = validateBoard(board);
		assert.equal(result.isSolved, false);
		assert.equal(result.poweredCount, 3); // (1,1) is not reached
		assert.ok(result.leakingPortsCount > 0);

		const updatedBoard = updateBoardPoweredState(board);
		assert.equal(updatedBoard.grid[1][1].isPowered, false);
		assert.equal(updatedBoard.grid[0][0].isPowered, true);
	});

	it('powers nodes across outer borders with zero leaks when wrapGrid is true', () => {
		// 2x2 toroidal network where ALL connections cross outer borders:
		// (0,0) [N|W] wraps North to (1,0) [S] and West to (0,1) [E|N]
		// (0,1) [E|N] wraps East to (0,0) [W] and North to (1,1) [S]
		// (1,0) [S] wraps South to (0,0) [N]
		// (1,1) [S] wraps South to (0,1) [N]
		const createToroidalBoard = (wrapGrid: boolean): Board => ({
			rows: 2,
			cols: 2,
			rootRow: 0,
			rootCol: 0,
			wrapGrid,
			grid: [
				[
					{
						id: '0-0',
						row: 0,
						col: 0,
						isRoot: true,
						solutionMask: DIR_NORTH | DIR_WEST,
						currentMask: DIR_NORTH | DIR_WEST,
						rotation: 0,
						isPowered: true,
						isLocked: false,
					},
					{
						id: '0-1',
						row: 0,
						col: 1,
						isRoot: false,
						solutionMask: DIR_EAST | DIR_NORTH,
						currentMask: DIR_EAST | DIR_NORTH,
						rotation: 0,
						isPowered: false,
						isLocked: false,
					},
				],
				[
					{
						id: '1-0',
						row: 1,
						col: 0,
						isRoot: false,
						solutionMask: DIR_SOUTH,
						currentMask: DIR_SOUTH,
						rotation: 0,
						isPowered: false,
						isLocked: false,
					},
					{
						id: '1-1',
						row: 1,
						col: 1,
						isRoot: false,
						solutionMask: DIR_SOUTH,
						currentMask: DIR_SOUTH,
						rotation: 0,
						isPowered: false,
						isLocked: false,
					},
				],
			],
		});

		const wrappedResult = validateBoard(createToroidalBoard(true));
		assert.equal(wrappedResult.isSolved, true);
		assert.equal(wrappedResult.poweredCount, 4);
		assert.equal(wrappedResult.leakingPortsCount, 0);

		// Without wrapGrid, all outer-facing ports leak and only root is powered
		const nonWrappedResult = validateBoard(createToroidalBoard(false));
		assert.equal(nonWrappedResult.isSolved, false);
		assert.equal(nonWrappedResult.poweredCount, 1);
		assert.ok(nonWrappedResult.leakingPortsCount > 0);
	});

	it('detects leaking ports in wrapGrid mode when opposite edge port does not match', () => {
		// Same 2x2 toroidal board, but (1,1) points WEST instead of SOUTH (breaking N-S wrap with (0,1))
		const board: Board = {
			rows: 2,
			cols: 2,
			rootRow: 0,
			rootCol: 0,
			wrapGrid: true,
			grid: [
				[
					{
						id: '0-0',
						row: 0,
						col: 0,
						isRoot: true,
						solutionMask: DIR_NORTH | DIR_WEST,
						currentMask: DIR_NORTH | DIR_WEST,
						rotation: 0,
						isPowered: true,
						isLocked: false,
					},
					{
						id: '0-1',
						row: 0,
						col: 1,
						isRoot: false,
						solutionMask: DIR_EAST | DIR_NORTH,
						currentMask: DIR_EAST | DIR_NORTH,
						rotation: 0,
						isPowered: false,
						isLocked: false,
					},
				],
				[
					{
						id: '1-0',
						row: 1,
						col: 0,
						isRoot: false,
						solutionMask: DIR_SOUTH,
						currentMask: DIR_SOUTH,
						rotation: 0,
						isPowered: false,
						isLocked: false,
					},
					{
						id: '1-1',
						row: 1,
						col: 1,
						isRoot: false,
						solutionMask: DIR_SOUTH,
						currentMask: DIR_WEST, // Mismatched! Points into (1,0) which has no EAST port
						rotation: 90,
						isPowered: false,
						isLocked: false,
					},
				],
			],
		};

		const result = validateBoard(board);
		assert.equal(result.isSolved, false);
		assert.equal(result.poweredCount, 3);
		assert.equal(result.leakingPortsCount, 2); // (0,1) North + (1,1) West
	});
});
