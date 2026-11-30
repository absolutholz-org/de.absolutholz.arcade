import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generatePuzzle } from './generator.ts';
import { STATIC_PUZZLES } from './puzzles.ts';
import { hasUniqueSolution, solveBridges } from './solver.ts';
import type { BoardState, DifficultyLevel, Island } from './types.ts';
import { bridgesIntersect, checkVictory } from './validator.ts';

const DIFFICULTIES: DifficultyLevel[] = ['beginner', 'easy', 'medium', 'hard', 'expert'];

function canonicalizeSolution(bridges: BoardState['bridges']): string {
	return bridges
		.map((b) => `${b.fromId}:${b.toId}:${b.count}`)
		.sort()
		.join('|');
}

describe('Hashiwokakero Solver Engine', () => {
	describe('1. Unique boards', () => {
		it('solves a unique 4-island square of target 2 (rejecting disconnected double-bridge splits)', () => {
			// Each island has target 2. Double horizontal bridges would satisfy counts but disconnect the graph,
			// so the only valid connected solution is a single-bridge 4-cycle.
			const islands: Island[] = [
				{ id: 'a', x: 0, y: 0, target: 2 },
				{ id: 'b', x: 3, y: 0, target: 2 },
				{ id: 'c', x: 0, y: 3, target: 2 },
				{ id: 'd', x: 3, y: 3, target: 2 },
			];

			const result = solveBridges({ width: 6, height: 6, islands });

			assert.equal(result.aborted, false);
			assert.equal(result.isUnique, true);
			assert.equal(result.solutions.length, 1);
			assert.equal(hasUniqueSolution({ width: 6, height: 6, islands }), true);

			const solvedBoard: BoardState = {
				width: 6,
				height: 6,
				difficulty: 'beginner',
				islands,
				bridges: result.solutions[0],
			};
			assert.equal(checkVictory(solvedBoard), true);
			assert.equal(result.solutions[0].length, 4);
			for (const bridge of result.solutions[0]) {
				assert.equal(bridge.count, 1);
			}
		});

		it('solves a tree with pigeonhole forcing (island of 3 with 2 neighbors)', () => {
			const islands: Island[] = [
				{ id: 'a', x: 0, y: 0, target: 3 },
				{ id: 'b', x: 3, y: 0, target: 2 },
				{ id: 'c', x: 0, y: 3, target: 1 },
			];

			const result = solveBridges({ width: 6, height: 6, islands });
			assert.equal(result.isUnique, true);
			assert.equal(result.solutions.length, 1);
			assert.equal(
				checkVictory({
					width: 6,
					height: 6,
					difficulty: 'beginner',
					islands,
					bridges: result.solutions[0],
				}),
				true,
			);
		});
	});

	describe('2. Ambiguous boards (multiple valid solutions)', () => {
		it('detects ambiguity on a 4-cycle of target-3 islands', () => {
			// Two valid connected solutions:
			// (1) horizontal count 2, vertical count 1
			// (2) horizontal count 1, vertical count 2
			const islands: Island[] = [
				{ id: 'a', x: 0, y: 0, target: 3 },
				{ id: 'b', x: 3, y: 0, target: 3 },
				{ id: 'c', x: 0, y: 3, target: 3 },
				{ id: 'd', x: 3, y: 3, target: 3 },
			];

			const result = solveBridges({ width: 6, height: 6, islands });

			assert.equal(result.aborted, false);
			assert.equal(result.isUnique, false);
			assert.equal(result.solutions.length, 2);
			assert.equal(hasUniqueSolution({ width: 6, height: 6, islands }), false);

			const sig0 = canonicalizeSolution(result.solutions[0]);
			const sig1 = canonicalizeSolution(result.solutions[1]);
			assert.notEqual(sig0, sig1);

			for (const sol of result.solutions) {
				assert.equal(
					checkVictory({
						width: 6,
						height: 6,
						difficulty: 'beginner',
						islands,
						bridges: sol,
					}),
					true,
				);
			}
		});
	});

	describe('3. Unsolvable & disconnected boards', () => {
		it('returns no solutions for an isolated unreachable island', () => {
			const islands: Island[] = [
				{ id: 'a', x: 0, y: 0, target: 1 },
				{ id: 'b', x: 3, y: 0, target: 1 },
				{ id: 'c', x: 5, y: 5, target: 1 }, // No orthogonal neighbor
			];

			const result = solveBridges({ width: 6, height: 6, islands });
			assert.equal(result.aborted, false);
			assert.equal(result.isUnique, false);
			assert.deepEqual(result.solutions, []);
			assert.equal(hasUniqueSolution({ width: 6, height: 6, islands }), false);
		});

		it('returns no solutions when counts force two disconnected components', () => {
			// Four 1-target islands in a square: any pairing splits into two isolated 2-island components
			const islands: Island[] = [
				{ id: 'a', x: 0, y: 0, target: 1 },
				{ id: 'b', x: 3, y: 0, target: 1 },
				{ id: 'c', x: 0, y: 3, target: 1 },
				{ id: 'd', x: 3, y: 3, target: 1 },
			];

			const result = solveBridges({ width: 6, height: 6, islands });
			assert.equal(result.aborted, false);
			assert.equal(result.isUnique, false);
			assert.deepEqual(result.solutions, []);
		});

		it('returns no solutions for impossible parity or empty boards', () => {
			// Odd sum of targets is impossible since every bridge adds 2 to total degree
			const oddBoard = {
				width: 6,
				height: 6,
				islands: [
					{ id: 'a', x: 0, y: 0, target: 2 },
					{ id: 'b', x: 3, y: 0, target: 1 },
				],
			};
			assert.deepEqual(solveBridges(oddBoard).solutions, []);
			assert.deepEqual(solveBridges({ width: 6, height: 6, islands: [] }).solutions, []);
		});
	});

	describe('4. Crossing prevention', () => {
		it('never produces perpendicular crossing bridges and rejects boards requiring crossings', () => {
			// Cross geometry: h1(0,2)-h2(4,2) crosses v1(2,0)-v2(2,4).
			// With only these 4 islands, connecting all 4 is impossible because the only edges cross!
			const crossingOnly: Island[] = [
				{ id: 'h1', x: 0, y: 2, target: 1 },
				{ id: 'h2', x: 4, y: 2, target: 1 },
				{ id: 'v1', x: 2, y: 0, target: 1 },
				{ id: 'v2', x: 2, y: 4, target: 1 },
			];
			assert.deepEqual(solveBridges({ width: 6, height: 6, islands: crossingOnly }).solutions, []);

			// Add corner islands so a perimeter route exists that avoids the crossing.
			// h1(0,2) - tl(0,0) - v1(2,0) - v2(2,4) and tl(0,0) - h1(0,2) - bl(0,4) - v2(2,4), plus h2(4,2) - tr(4,0) - v1(2,0)
			// Vertical v1-v2 is forced (blocking h1-h2), so h1 and h2 must route around via top corners.
			const routedBoard: Island[] = [
				{ id: 'tl', x: 0, y: 0, target: 2 },
				{ id: 'v1', x: 2, y: 0, target: 4 },
				{ id: 'tr', x: 4, y: 0, target: 2 },
				{ id: 'h1', x: 0, y: 2, target: 1 },
				{ id: 'h2', x: 4, y: 2, target: 1 },
				{ id: 'v2', x: 2, y: 4, target: 2 },
			];

			const result = solveBridges({ width: 6, height: 6, islands: routedBoard });
			assert.equal(result.isUnique, true);
			assert.equal(result.solutions.length, 1);

			const bridges = result.solutions[0];
			const islandMap = new Map(routedBoard.map((i) => [i.id, i]));
			for (let i = 0; i < bridges.length; i++) {
				for (let j = i + 1; j < bridges.length; j++) {
					assert.equal(bridgesIntersect(bridges[i], bridges[j], islandMap), false);
				}
			}

			// Specifically, h1-h2 must NOT be connected because v1-v2 crosses it
			const hasCrossingEdge = bridges.some(
				(b) => (b.fromId === 'h1' && b.toId === 'h2') || (b.fromId === 'h2' && b.toId === 'h1'),
			);
			assert.equal(hasCrossingEdge, false);
			assert.equal(
				checkVictory({
					width: 6,
					height: 6,
					difficulty: 'beginner',
					islands: routedBoard,
					bridges,
				}),
				true,
			);
		});
	});

	describe('5. Procedural generator uniqueness across all 5 difficulty tiers', () => {
		for (const difficulty of DIFFICULTIES) {
			it(`generates uniquely solvable boards verified by checkVictory for "${difficulty}"`, () => {
				for (const seed of [101, 202, 303, 404, 505]) {
					const board = generatePuzzle(difficulty, seed);
					const result = solveBridges(board, 2, 50_000);

					assert.equal(result.aborted, false, `Solver aborted on ${difficulty} seed ${seed}`);
					assert.equal(result.isUnique, true, `Generated ${difficulty} seed ${seed} was not unique`);
					assert.equal(result.solutions.length, 1);

					const solvedState: BoardState = {
						...board,
						bridges: result.solutions[0],
					};
					assert.equal(
						checkVictory(solvedState),
						true,
						`Solver solution failed checkVictory on ${difficulty} seed ${seed}`,
					);
				}
			});
		}
	});

	describe('6. Static puzzle catalog solvability', () => {
		for (const difficulty of DIFFICULTIES) {
			it(`confirms every static "${difficulty}" puzzle has at least one valid solution`, () => {
				for (const puzzle of STATIC_PUZZLES[difficulty]) {
					const result = solveBridges(puzzle, 2, 100_000);
					assert.equal(result.aborted, false, `Solver aborted on static puzzle ${puzzle.id}`);
					assert.ok(result.solutions.length >= 1, `Static puzzle ${puzzle.id} has no valid solution`);
					assert.equal(
						checkVictory({
							difficulty,
							width: puzzle.width,
							height: puzzle.height,
							islands: puzzle.islands,
							bridges: result.solutions[0],
						}),
						true,
						`Solution for static puzzle ${puzzle.id} failed checkVictory`,
					);
				}
			});
		}
	});
});
