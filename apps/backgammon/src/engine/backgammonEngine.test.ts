import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	acceptDouble,
	applyMove,
	BOARD_POINTS,
	calculatePipCount,
	canConfirmTurn,
	canOfferDouble,
	confirmTurn,
	createInitialState,
	declineDouble,
	determineWinType,
	getLegalMoves,
	offerDouble,
	rollDice,
	rollOpeningDice,
	startNextGame,
	startRematch,
	undoMove,
} from './backgammonEngine.ts';
import type { BackgammonState, PointState } from './types.ts';

function emptyPoints(): PointState[] {
	return Array.from({ length: BOARD_POINTS }, () => ({ owner: null, count: 0 }));
}

describe('Backgammon Engine', () => {
	it('initializes standard 24-point board with 15 checkers and 167 pips per player', () => {
		const state = createInitialState();
		const p1Count = state.points.reduce((sum, pt) => sum + (pt.owner === 'player1' ? pt.count : 0), 0);
		const p2Count = state.points.reduce((sum, pt) => sum + (pt.owner === 'player2' ? pt.count : 0), 0);

		assert.equal(state.points.length, 24);
		assert.equal(p1Count, 15);
		assert.equal(p2Count, 15);
		assert.equal(calculatePipCount(state, 'player1'), 167);
		assert.equal(calculatePipCount(state, 'player2'), 167);
		assert.equal(state.cubeValue, 1);
		assert.equal(state.cubeOwner, null);
		assert.equal(state.config.useDoublingCube, false);
		assert.equal(state.config.matchLength, 1);
	});

	it('resolves opening roll without ties and assigns turn to higher roller', () => {
		const state = createInitialState();
		// Sequence: 0.5 -> 4, 0.5 -> 4 (tie), 0.1 -> 1, 0.9 -> 6 (player2 wins)
		const seq = [0.5, 0.5, 0.1, 0.9];
		let idx = 0;
		const next = rollOpeningDice(state, () => seq[idx++] ?? 0.2);

		assert.equal(next.turn, 'player2');
		assert.deepEqual(next.dice, [1, 6]);
		assert.deepEqual(next.remainingMoves, [1, 6]);
		assert.equal(next.phase, 'moving');
	});

	it('enforces bar entry priority before any board checker can move', () => {
		const points = emptyPoints();
		points[5] = { owner: 'player1', count: 14 };
		points[20] = { owner: 'player2', count: 2 }; // blocks die 4 (24 - 4 = 20)
		points[21] = { owner: 'player2', count: 1 }; // blot on 21 (die 3 -> 24 - 3 = 21)

		const state: BackgammonState = {
			...createInitialState({ skipOpeningRoll: true }),
			points,
			bar: { player1: 1, player2: 0 },
			turn: 'player1',
			phase: 'moving',
			dice: [3, 4],
			remainingMoves: [3, 4],
		};

		const legal = getLegalMoves(state);
		assert.ok(legal.length > 0);
		assert.ok(legal.every((m) => m.from === 'bar'));
		assert.equal(legal.length, 1);
		assert.equal(legal[0]?.to, 21);
		assert.equal(legal[0]?.die, 3);
		assert.equal(legal[0]?.isHit, true);
	});

	it('hits opponent blots and sends them to the bar, and supports intra-turn undo', () => {
		const points = emptyPoints();
		points[10] = { owner: 'player1', count: 15 };
		points[7] = { owner: 'player2', count: 1 }; // blot at 7

		const state: BackgammonState = {
			...createInitialState({ skipOpeningRoll: true }),
			points,
			turn: 'player1',
			phase: 'moving',
			dice: [3, 2],
			remainingMoves: [3, 2],
		};

		const legal = getLegalMoves(state);
		const hitMove = legal.find((m) => m.from === 10 && m.to === 7 && m.die === 3);
		assert.ok(hitMove);
		assert.equal(hitMove.isHit, true);

		const afterHit = applyMove(state, hitMove);
		assert.equal(afterHit.bar.player2, 1);
		assert.equal(afterHit.points[7]?.owner, 'player1');
		assert.equal(afterHit.points[7]?.count, 1);
		assert.equal(afterHit.hitsInMatch.player1, 1);
		assert.deepEqual(afterHit.remainingMoves, [2]);
		assert.equal(afterHit.turnHistory.length, 1);

		const undone = undoMove(afterHit);
		assert.equal(undone.bar.player2, 0);
		assert.equal(undone.points[7]?.owner, 'player2');
		assert.equal(undone.points[7]?.count, 1);
		assert.equal(undone.hitsInMatch.player1, 0);
		assert.deepEqual(undone.remainingMoves, [3, 2]);
		assert.equal(undone.turnHistory.length, 0);
	});

	it('enforces mandatory full-die usage when one order blocks the second die', () => {
		const points = emptyPoints();
		// Player 1 has 1 checker on index 10.
		// Die 2 -> index 8 (open), then die 5 -> index 3 (blocked by player2).
		// Die 5 -> index 5 (open), then die 2 -> index 3 (blocked) -> wait, let's block index 8 instead!
		// If index 5 is open and index 8 is open, but index 2 is open and index 3 is blocked:
		// Let's put player1 at index 10 with dice [2, 5]:
		// Move 2 first: 10 -> 8, then 5: 8 -> 3 (BLOCKED by player2!)
		// Move 5 first: 10 -> 5 (open), then 2: 5 -> 3 (also 3! same total).
		// To make order matter, we need 2 checkers OR a single checker where one intermediate is blocked:
		// Single checker at 10, dice [3, 5]:
		// 10 - 3 = 7 (blocked by p2), 10 - 5 = 5 (open), 5 - 3 = 2 (open).
		// Better test for mandatory full-die: checker A at 10, checker B at 6, dice [2, 4]:
		// Block 4 (6-2), block 2 (6-4), block 6 (10-4 is 6, open!), block 8 (10-2 is 8, open).
		// Wait: if we move 10->8 (die 2), then can we move 4? 8->4 blocked, 6->2 blocked! Only 1 die used!
		// If we move 10->6 (die 4), then 6->4 blocked, 8 not occupied... still 1 die.
		// Instead: 1 checker at 10, 1 checker at 12. Dice [2, 5].
		// Block 7 (12-5), block 5 (10-5), block 8 (10-2) is OPEN, block 3 (8-5) is OPEN!
		// Actually simpler: 1 checker at 10. Dice [2, 5].
		// 10 - 2 = 8 (OPEN), 8 - 5 = 3 (OPEN) -> uses BOTH dice (2 moves).
		// 10 - 5 = 5 (OPEN), 5 - 2 = 3 (also OPEN).
		// To have 2 distinct moves where one uses 1 die and the other uses 2 dice:
		// Checker at 10, Checker at 6. Dice [2, 4].
		// Block 4 (6-2), block 2 (6-4), block 8 (10-2) -> 10->6 (4), then 6->4 blocked.
		// What if Checker at 10, Checker at 4. Dice [2, 4].
		// Block 0 (4-4), block 6 (10-4), block 2 (4-2 is OPEN!), block 8 (10-2 is OPEN!), block 4 (8-4 is OPEN!).
		// If player uses die 2 on 4->2, then die 4 has NO move (10->6 blocked, 2->-2 illegal)! Only 1 die used.
		// If player uses die 2 on 10->8, then die 4 can do 8->4! BOTH dice used!
		points[10] = { owner: 'player1', count: 1 };
		points[4] = { owner: 'player1', count: 1 };
		points[0] = { owner: 'player2', count: 2 };
		points[6] = { owner: 'player2', count: 2 };

		const state: BackgammonState = {
			...createInitialState({ skipOpeningRoll: true }),
			points,
			borneOff: { player1: 13, player2: 0 },
			turn: 'player1',
			phase: 'moving',
			dice: [2, 4],
			remainingMoves: [2, 4],
		};

		const legal = getLegalMoves(state);
		// Must NOT allow 4 -> 2 because that leaves die 4 unplayable; must force 10 -> 8!
		assert.equal(legal.length, 1);
		assert.equal(legal[0]?.from, 10);
		assert.equal(legal[0]?.to, 8);
		assert.equal(legal[0]?.die, 2);
	});

	it('enforces mandatory higher-die rule when only one of two distinct dice can be played', () => {
		const points = emptyPoints();
		// Single checker at index 10. Dice [2, 5].
		// 10 - 2 = 8 (OPEN), 8 - 5 = 3 (BLOCKED)
		// 10 - 5 = 5 (OPEN), 5 - 2 = 3 (BLOCKED)
		// So max playable dice = 1, and both 2 and 5 are individually playable -> MUST play 5!
		points[10] = { owner: 'player1', count: 1 };
		points[3] = { owner: 'player2', count: 2 };

		const state: BackgammonState = {
			...createInitialState({ skipOpeningRoll: true }),
			points,
			borneOff: { player1: 14, player2: 0 },
			turn: 'player1',
			phase: 'moving',
			dice: [2, 5],
			remainingMoves: [2, 5],
		};

		const legal = getLegalMoves(state);
		assert.equal(legal.length, 1);
		assert.equal(legal[0]?.die, 5);
		assert.equal(legal[0]?.to, 5);
	});

	it('grants 4 moves on doubles', () => {
		const state = createInitialState({ skipOpeningRoll: true });
		const rolled = rollDice(state, Math.random, [4, 4]);
		assert.deepEqual(rolled.dice, [4, 4]);
		assert.deepEqual(rolled.remainingMoves, [4, 4, 4, 4]);
		assert.equal(rolled.phase, 'moving');
	});

	it('allows bearing off with exact roll and overshoot from furthest home point only', () => {
		const points = emptyPoints();
		// Player 1 has checkers on index 3 (point 4) and index 1 (point 2)
		points[3] = { owner: 'player1', count: 1 };
		points[1] = { owner: 'player1', count: 1 };

		const state: BackgammonState = {
			...createInitialState({ skipOpeningRoll: true }),
			points,
			borneOff: { player1: 13, player2: 0 },
			turn: 'player1',
			phase: 'moving',
			dice: [6, 2],
			remainingMoves: [6, 2],
		};

		const legal = getLegalMoves(state);
		// Die 6 can overshoot-bear-off from index 3 (furthest), NOT index 1
		assert.ok(legal.some((m) => m.from === 3 && m.to === 'off' && m.die === 6));
		assert.ok(!legal.some((m) => m.from === 1 && m.to === 'off' && m.die === 6));
		// Die 2 can exact-bear-off from index 1
		assert.ok(legal.some((m) => m.from === 1 && m.to === 'off' && m.die === 2));

		// Apply both moves and confirm turn to win!
		const m1 = legal.find((m) => m.from === 3 && m.to === 'off' && m.die === 6);
		assert.ok(m1);
		const s1 = applyMove(state, m1);
		const m2 = getLegalMoves(s1).find((m) => m.from === 1 && m.to === 'off' && m.die === 2);
		assert.ok(m2);
		const s2 = applyMove(s1, m2);
		assert.equal(s2.borneOff.player1, 15);
		assert.equal(canConfirmTurn(s2), true);

		const finished = confirmTurn(s2);
		assert.equal(finished.isComplete, true);
		assert.equal(finished.winner, 'player1');
	});

	it('detects standard win, gammon (2x), and backgammon (3x) accurately', () => {
		const base = createInitialState({ config: { matchLength: 7, trackGammons: true }, skipOpeningRoll: true });

		// Standard win: loser has borne off at least 1 checker
		const stdPoints = emptyPoints();
		stdPoints[20] = { owner: 'player2', count: 14 };
		assert.equal(
			determineWinType({ ...base, points: stdPoints, borneOff: { player1: 15, player2: 1 } }, 'player1'),
			'standard',
		);

		// Gammon: loser has 0 borne off, none on bar, none in player1's home board (0..5)
		const gammonPoints = emptyPoints();
		gammonPoints[10] = { owner: 'player2', count: 15 };
		assert.equal(
			determineWinType({ ...base, points: gammonPoints, borneOff: { player1: 15, player2: 0 } }, 'player1'),
			'gammon',
		);

		// Backgammon: loser has 0 borne off and a checker in winner's home board (index 2)
		const bgPoints = emptyPoints();
		bgPoints[2] = { owner: 'player2', count: 1 };
		bgPoints[10] = { owner: 'player2', count: 14 };
		assert.equal(
			determineWinType({ ...base, points: bgPoints, borneOff: { player1: 15, player2: 0 } }, 'player1'),
			'backgammon',
		);

		// Backgammon via bar
		assert.equal(
			determineWinType(
				{
					...base,
					points: gammonPoints,
					bar: { player1: 0, player2: 1 },
					borneOff: { player1: 15, player2: 0 },
				},
				'player1',
			),
			'backgammon',
		);
	});

	it('handles doubling cube offer, accept, decline, and ownership transfer', () => {
		const state = createInitialState({
			config: { useDoublingCube: true, matchLength: 5 },
			skipOpeningRoll: true,
		});

		assert.equal(canOfferDouble(state), true);
		const offered = offerDouble(state);
		assert.equal(offered.phase, 'cube_offered');
		assert.equal(offered.cubeOffered, true);
		assert.equal(offered.cubeOfferedBy, 'player1');

		// Accept branch
		const accepted = acceptDouble(offered);
		assert.equal(accepted.phase, 'rolling');
		assert.equal(accepted.cubeValue, 2);
		assert.equal(accepted.cubeOwner, 'player2');
		assert.equal(accepted.turn, 'player1');
		// Player 1 can no longer double since player2 owns the cube
		assert.equal(canOfferDouble(accepted), false);

		// Decline branch
		const declined = declineDouble(offered);
		assert.equal(declined.phase, 'game_over');
		assert.equal(declined.matchScore.player1, 1);
		assert.equal(declined.lastGameResult?.winType, 'resign_cube');

		// Next game in multi-point match resets cube and preserves score
		const nextGame = startNextGame(declined);
		assert.equal(nextGame.phase, 'rolling');
		assert.equal(nextGame.cubeValue, 1);
		assert.equal(nextGame.cubeOwner, null);
		assert.equal(nextGame.matchScore.player1, 1);
		assert.equal(nextGame.startingPlayer, 'player2');
	});

	it('alternates starting player automatically on rematch', () => {
		const state = createInitialState({ startingPlayer: 'player1', skipOpeningRoll: true });
		const rematch1 = startRematch(state);
		assert.equal(rematch1.startingPlayer, 'player2');
		assert.equal(rematch1.turn, 'player2');

		const rematch2 = startRematch(rematch1);
		assert.equal(rematch2.startingPlayer, 'player1');
		assert.equal(rematch2.turn, 'player1');
	});
});
