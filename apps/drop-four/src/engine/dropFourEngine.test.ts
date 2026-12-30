import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	COLS,
	createInitialState,
	getCell,
	getDropRow,
	isValidDrop,
	ROWS,
	reduceDropFour,
	TOTAL_CELLS,
} from './dropFourEngine.ts';
import type { DropFourState } from './types.ts';

function playSequence(initial: DropFourState, cols: readonly number[]): DropFourState {
	return cols.reduce((state, col) => reduceDropFour(state, { type: 'DROP_DISC', payload: { col } }), initial);
}

describe('Drop Four Engine', () => {
	it('initializes a 7x6 empty board with red starting by default', () => {
		const state = createInitialState();
		assert.equal(COLS, 7);
		assert.equal(ROWS, 6);
		assert.equal(state.board.length, TOTAL_CELLS);
		assert.ok(state.board.every((cell) => cell === null));
		assert.equal(state.currentTurn, 'red');
		assert.equal(state.startingPlayer, 'red');
		assert.equal(state.winner, null);
		assert.equal(state.winningCells, null);
		assert.equal(state.winAxis, null);
		assert.equal(state.moveCount, 0);
		assert.equal(state.lastMove, null);
		assert.equal(state.isComplete, false);
	});

	it('stacks discs via gravity from bottom row upward and alternates turns', () => {
		let state = createInitialState();
		assert.equal(getDropRow(state.board, 3), 5);

		state = reduceDropFour(state, { type: 'DROP_DISC', payload: { col: 3 } });
		assert.equal(getCell(state.board, 3, 5), 'red');
		assert.deepEqual(state.lastMove, { col: 3, row: 5 });
		assert.equal(state.currentTurn, 'yellow');
		assert.equal(getDropRow(state.board, 3), 4);

		state = reduceDropFour(state, { type: 'DROP_DISC', payload: { col: 3 } });
		assert.equal(getCell(state.board, 3, 4), 'yellow');
		assert.deepEqual(state.lastMove, { col: 3, row: 4 });
		assert.equal(state.currentTurn, 'red');
		assert.equal(state.moveCount, 2);
	});

	it('rejects drops into full columns, out-of-bounds columns, and mismatched senderDisc', () => {
		let state = createInitialState();
		for (let i = 0; i < ROWS; i += 1) {
			state = reduceDropFour(state, { type: 'DROP_DISC', payload: { col: 0 } });
		}
		assert.equal(getDropRow(state.board, 0), -1);
		assert.equal(isValidDrop(state, 0), false);

		const afterFullDrop = reduceDropFour(state, { type: 'DROP_DISC', payload: { col: 0 } });
		assert.equal(afterFullDrop, state);

		const afterOutOfBounds = reduceDropFour(state, { type: 'DROP_DISC', payload: { col: 7 } });
		assert.equal(afterOutOfBounds, state);

		const afterWrongSender = reduceDropFour(state, {
			type: 'DROP_DISC',
			payload: { col: 1, senderDisc: 'yellow' },
		});
		assert.equal(afterWrongSender, state);
	});

	it('detects a horizontal 4-in-a-row win', () => {
		const state = playSequence(createInitialState(), [0, 0, 1, 1, 2, 2, 3]);
		assert.equal(state.isComplete, true);
		assert.equal(state.winner, 'red');
		assert.equal(state.winAxis, 'horizontal');
		assert.deepEqual(state.winningCells, [
			{ col: 0, row: 5 },
			{ col: 1, row: 5 },
			{ col: 2, row: 5 },
			{ col: 3, row: 5 },
		]);
		assert.equal(state.player1Wins, 1);
		assert.equal(state.player2Wins, 0);
	});

	it('detects a vertical 4-in-a-row win', () => {
		const state = playSequence(createInitialState(), [2, 3, 2, 3, 2, 3, 2]);
		assert.equal(state.isComplete, true);
		assert.equal(state.winner, 'red');
		assert.equal(state.winAxis, 'vertical');
		assert.deepEqual(state.winningCells, [
			{ col: 2, row: 2 },
			{ col: 2, row: 3 },
			{ col: 2, row: 4 },
			{ col: 2, row: 5 },
		]);
	});

	it('detects a diagonal-up (bottom-left to top-right) 4-in-a-row win', () => {
		// Red builds (0,5), (1,4), (2,3), (3,2)
		const state = playSequence(createInitialState(), [
			0, // R (0,5)
			1, // Y (1,5)
			1, // R (1,4)
			2, // Y (2,5)
			2, // R (2,4)
			3, // Y (3,5)
			2, // R (2,3)
			3, // Y (3,4)
			3, // R (3,3)
			6, // Y (6,5)
			3, // R (3,2) -> diagonal-up win!
		]);
		assert.equal(state.isComplete, true);
		assert.equal(state.winner, 'red');
		assert.equal(state.winAxis, 'diagonal-up');
		assert.deepEqual(state.winningCells, [
			{ col: 0, row: 5 },
			{ col: 1, row: 4 },
			{ col: 2, row: 3 },
			{ col: 3, row: 2 },
		]);
	});

	it('detects a diagonal-down (top-left to bottom-right) 4-in-a-row win', () => {
		// Red builds (0,2), (1,3), (2,4), (3,5)
		const state = playSequence(createInitialState(), [
			3, // R (3,5)
			2, // Y (2,5)
			2, // R (2,4)
			1, // Y (1,5)
			1, // R (1,4)
			0, // Y (0,5)
			1, // R (1,3)
			0, // Y (0,4)
			0, // R (0,3)
			6, // Y (6,5)
			0, // R (0,2) -> diagonal-down win!
		]);
		assert.equal(state.isComplete, true);
		assert.equal(state.winner, 'red');
		assert.equal(state.winAxis, 'diagonal-down');
		assert.deepEqual(state.winningCells, [
			{ col: 0, row: 2 },
			{ col: 1, row: 3 },
			{ col: 2, row: 4 },
			{ col: 3, row: 5 },
		]);
	});

	it('detects a full-board draw after 42 discs with no four-in-a-row', () => {
		// Columns 0,1,4,5 have R,Y,R,Y,R,Y (bottom-to-top); columns 2,3,6 have Y,R,Y,R,Y,R.
		// Max contiguous run in any horizontal, vertical, or diagonal line is 2.
		const drawSequence: number[] = [];
		const pairs: readonly [number, number][] = [
			[0, 2],
			[1, 3],
			[4, 6],
		];
		for (const [rFirstCol, yFirstCol] of pairs) {
			for (let step = 0; step < ROWS / 2; step += 1) {
				drawSequence.push(rFirstCol, yFirstCol, yFirstCol, rFirstCol);
			}
		}
		for (let row = 0; row < ROWS; row += 1) {
			drawSequence.push(5);
		}

		assert.equal(drawSequence.length, TOTAL_CELLS);
		const state = playSequence(createInitialState(), drawSequence);
		assert.equal(state.moveCount, TOTAL_CELLS);
		assert.equal(state.isComplete, true);
		assert.equal(state.winner, 'draw');
		assert.equal(state.winningCells, null);
		assert.equal(state.winAxis, null);
	});

	it('alternates starting player on RESET_GAME while preserving win tally', () => {
		let state = playSequence(createInitialState('red', 'Alice', 'Bob'), [0, 1, 0, 1, 0, 1, 0]);
		assert.equal(state.winner, 'red');
		assert.equal(state.player1Wins, 1);

		state = reduceDropFour(state, { type: 'RESET_GAME' });
		assert.equal(state.startingPlayer, 'yellow');
		assert.equal(state.currentTurn, 'yellow');
		assert.equal(state.moveCount, 0);
		assert.equal(state.isComplete, false);
		assert.equal(state.winner, null);
		assert.equal(state.winningCells, null);
		assert.equal(state.player1Name, 'Alice');
		assert.equal(state.player2Name, 'Bob');
		assert.equal(state.player1Wins, 1);

		state = reduceDropFour(state, { type: 'RESET_GAME' });
		assert.equal(state.startingPlayer, 'red');
		assert.equal(state.currentTurn, 'red');
	});
});
