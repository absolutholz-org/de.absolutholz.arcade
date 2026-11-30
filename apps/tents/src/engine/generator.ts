import { type SolverResult, solveTents } from './solver.ts';
import { type CellCoord, DIFFICULTY_GRID_SIZES, type DifficultyLevel, type PuzzleDefinition } from './types.ts';

/**
 * Seedable Mulberry32 pseudo-random number generator.
 */
export function createRng(seed: number): () => number {
	let s = seed >>> 0;
	return function next(): number {
		s = (s + 0x6d2b79f5) | 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Shuffles an array in place using the provided RNG function (Fisher-Yates).
 */
export function shuffleArray<T>(array: T[], rng: () => number): T[] {
	for (let i = array.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		const temp = array[i];
		array[i] = array[j];
		array[j] = temp;
	}
	return array;
}

/**
 * Greedily places `targetTents` pairwise non-touching (Chebyshev distance > 1)
 * tents on a `size x size` grid. Returns sorted flat cell indices or null.
 */
function placeNonTouchingTents(size: number, targetTents: number, rng: () => number): number[] | null {
	const totalCells = size * size;
	const order: number[] = new Array(totalCells);
	for (let i = 0; i < totalCells; i++) {
		order[i] = i;
	}
	shuffleArray(order, rng);

	const blocked = new Uint8Array(totalCells);
	const placed: number[] = [];

	for (let i = 0; i < totalCells && placed.length < targetTents; i++) {
		const idx = order[i];
		if (blocked[idx] === 1) continue;

		placed.push(idx);
		const r = (idx / size) | 0;
		const c = idx % size;
		for (let dr = -1; dr <= 1; dr++) {
			const nr = r + dr;
			if (nr < 0 || nr >= size) continue;
			const rowBase = nr * size;
			for (let dc = -1; dc <= 1; dc++) {
				const nc = c + dc;
				if (nc < 0 || nc >= size) continue;
				blocked[rowBase + nc] = 1;
			}
		}
	}

	if (placed.length !== targetTents) {
		return null;
	}

	placed.sort((a, b) => a - b);
	return placed;
}

/**
 * Assigns each tent a distinct, orthogonally adjacent tree via bipartite matching.
 * Returns an Int32Array mapping tent index -> assigned tree cell index, or null.
 */
function assignTreesToTents(tentIndices: number[], size: number, rng: () => number): Int32Array | null {
	const K = tentIndices.length;
	const totalCells = size * size;
	const isTent = new Uint8Array(totalCells);
	for (let i = 0; i < K; i++) {
		isTent[tentIndices[i]] = 1;
	}

	const adj: number[][] = new Array(K);
	for (let i = 0; i < K; i++) {
		const idx = tentIndices[i];
		const r = (idx / size) | 0;
		const c = idx % size;
		const neighbors: number[] = [];
		if (r > 0 && isTent[idx - size] === 0) neighbors.push(idx - size);
		if (r < size - 1 && isTent[idx + size] === 0) neighbors.push(idx + size);
		if (c > 0 && isTent[idx - 1] === 0) neighbors.push(idx - 1);
		if (c < size - 1 && isTent[idx + 1] === 0) neighbors.push(idx + 1);
		shuffleArray(neighbors, rng);
		adj[i] = neighbors;
	}

	const matchCellToTent = new Int32Array(totalCells).fill(-1);
	const visitedCell = new Int32Array(totalCells);
	let stamp = 0;

	function dfs(tentIdx: number): boolean {
		const neighbors = adj[tentIdx];
		for (let k = 0; k < neighbors.length; k++) {
			const cell = neighbors[k];
			if (visitedCell[cell] === stamp) continue;
			visitedCell[cell] = stamp;

			const owner = matchCellToTent[cell];
			if (owner === -1 || dfs(owner)) {
				matchCellToTent[cell] = tentIdx;
				return true;
			}
		}
		return false;
	}

	for (let i = 0; i < K; i++) {
		stamp++;
		if (!dfs(i)) {
			return null;
		}
	}

	const treeForTent = new Int32Array(K);
	for (let cell = 0; cell < totalCells; cell++) {
		const owner = matchCellToTent[cell];
		if (owner !== -1) {
			treeForTent[owner] = cell;
		}
	}

	return treeForTent;
}

/**
 * Checks whether a candidate alternate tent configuration still admits a valid
 * 1-to-1 orthogonal matching against `treeForTent` (without landing on any tree).
 */
function isAltSolutionStillValid(altTents: Int32Array, treeForTent: Int32Array, size: number): boolean {
	const K = altTents.length;
	const totalCells = size * size;
	const tentIdxAtCell = new Int32Array(totalCells).fill(-1);
	for (let i = 0; i < K; i++) {
		tentIdxAtCell[altTents[i]] = i;
	}

	// If any tree occupies a tent cell of the alternate solution, it is immediately invalid
	for (let t = 0; t < K; t++) {
		if (tentIdxAtCell[treeForTent[t]] !== -1) {
			return false;
		}
	}

	// Check perfect bipartite matching between trees and altTents
	const matchAltTentToTree = new Int32Array(K).fill(-1);
	const visitedAlt = new Int32Array(K);
	let stamp = 0;

	function dfs(treeIdx: number): boolean {
		const cell = treeForTent[treeIdx];
		const r = (cell / size) | 0;
		const c = cell % size;

		if (r > 0) {
			const aIdx = tentIdxAtCell[cell - size];
			if (aIdx !== -1 && visitedAlt[aIdx] !== stamp) {
				visitedAlt[aIdx] = stamp;
				const owner = matchAltTentToTree[aIdx];
				if (owner === -1 || dfs(owner)) {
					matchAltTentToTree[aIdx] = treeIdx;
					return true;
				}
			}
		}
		if (r < size - 1) {
			const aIdx = tentIdxAtCell[cell + size];
			if (aIdx !== -1 && visitedAlt[aIdx] !== stamp) {
				visitedAlt[aIdx] = stamp;
				const owner = matchAltTentToTree[aIdx];
				if (owner === -1 || dfs(owner)) {
					matchAltTentToTree[aIdx] = treeIdx;
					return true;
				}
			}
		}
		if (c > 0) {
			const aIdx = tentIdxAtCell[cell - 1];
			if (aIdx !== -1 && visitedAlt[aIdx] !== stamp) {
				visitedAlt[aIdx] = stamp;
				const owner = matchAltTentToTree[aIdx];
				if (owner === -1 || dfs(owner)) {
					matchAltTentToTree[aIdx] = treeIdx;
					return true;
				}
			}
		}
		if (c < size - 1) {
			const aIdx = tentIdxAtCell[cell + 1];
			if (aIdx !== -1 && visitedAlt[aIdx] !== stamp) {
				visitedAlt[aIdx] = stamp;
				const owner = matchAltTentToTree[aIdx];
				if (owner === -1 || dfs(owner)) {
					matchAltTentToTree[aIdx] = treeIdx;
					return true;
				}
			}
		}
		return false;
	}

	for (let t = 0; t < K; t++) {
		stamp++;
		if (!dfs(t)) {
			return false;
		}
	}

	return true;
}

function buildSortedTrees(treeForTent: Int32Array, size: number): CellCoord[] {
	const sorted = Array.from(treeForTent).sort((a, b) => a - b);
	return sorted.map((idx) => ({ row: (idx / size) | 0, col: idx % size }));
}

function isAdjacentToMask(cell: number, mask: Uint8Array, size: number): boolean {
	const r = (cell / size) | 0;
	const c = cell % size;
	if (r > 0 && mask[cell - size] === 1) return true;
	if (r < size - 1 && mask[cell + size] === 1) return true;
	if (c > 0 && mask[cell - 1] === 1) return true;
	if (c < size - 1 && mask[cell + 1] === 1) return true;
	return false;
}

function extractAlternateSolution(solutions: CellCoord[][], intendedTents: number[], size: number): Int32Array {
	for (let s = 0; s < solutions.length; s++) {
		const sol = solutions[s];
		let same = sol.length === intendedTents.length;
		if (same) {
			for (let i = 0; i < sol.length; i++) {
				if (sol[i].row * size + sol[i].col !== intendedTents[i]) {
					same = false;
					break;
				}
			}
		}
		if (!same) {
			const flat = new Int32Array(sol.length);
			for (let i = 0; i < sol.length; i++) {
				flat[i] = sol[i].row * size + sol[i].col;
			}
			return flat;
		}
	}
	const fallback = solutions[solutions.length - 1];
	const flat = new Int32Array(fallback.length);
	for (let i = 0; i < fallback.length; i++) {
		flat[i] = fallback[i].row * size + fallback[i].col;
	}
	return flat;
}

interface RepairCandidate {
	tentIdx: number;
	newTree: number;
	score: number;
}

/**
 * Attempts to resolve multi-solution ambiguity by perturbing/reassigning a tree
 * near the symmetric difference between `solutions[0]` and `solutions[1]`,
 * keeping the intended tent placement and line clues intact.
 */
function trySymmetricDifferenceRepair(
	basePuzzle: PuzzleDefinition,
	tentIndices: number[],
	initialTreeForTent: Int32Array,
	initialResult: SolverResult,
	nodeBudget: number,
	rng: () => number,
): PuzzleDefinition | null {
	const size = basePuzzle.size;
	const totalCells = size * size;
	const K = tentIndices.length;

	const isIntendedTent = new Uint8Array(totalCells);
	for (let i = 0; i < K; i++) {
		isIntendedTent[tentIndices[i]] = 1;
	}

	const treeForTent = initialTreeForTent.slice();
	const killedAlts: Int32Array[] = [];
	let currentResult = initialResult;

	const maxRepairRounds = 8;
	const maxMovesPerRound = 4;

	for (let round = 0; round < maxRepairRounds; round++) {
		if (currentResult.solutions.length !== 2) {
			return null;
		}

		const altSol = extractAlternateSolution(currentResult.solutions, tentIndices, size);
		killedAlts.push(altSol);

		const altOnlyMask = new Uint8Array(totalCells);
		const altMask = new Uint8Array(totalCells);
		for (let i = 0; i < altSol.length; i++) {
			const cell = altSol[i];
			altMask[cell] = 1;
			if (isIntendedTent[cell] === 0) {
				altOnlyMask[cell] = 1;
			}
		}

		const treeMask = new Uint8Array(totalCells);
		for (let i = 0; i < K; i++) {
			treeMask[treeForTent[i]] = 1;
		}

		const candidates: RepairCandidate[] = [];
		for (let i = 0; i < K; i++) {
			const tCell = tentIndices[i];
			const oldTree = treeForTent[i];
			const tentInDiff = altMask[tCell] === 0;
			const oldTreeTouchesAltDiff = isAdjacentToMask(oldTree, altOnlyMask, size);
			const tentTouchesAltDiff = isAdjacentToMask(tCell, altOnlyMask, size);

			if (!tentInDiff && !oldTreeTouchesAltDiff && !tentTouchesAltDiff) {
				continue;
			}

			const r = (tCell / size) | 0;
			const c = tCell % size;
			const neighborDirs = [
				r > 0 ? tCell - size : -1,
				r < size - 1 ? tCell + size : -1,
				c > 0 ? tCell - 1 : -1,
				c < size - 1 ? tCell + 1 : -1,
			];

			for (let d = 0; d < 4; d++) {
				const candTree = neighborDirs[d];
				if (candTree === -1 || candTree === oldTree) continue;
				if (isIntendedTent[candTree] === 1 || treeMask[candTree] === 1) continue;

				// Check cheaply whether reassigning tent i's tree to candTree kills all previously seen alternate solutions
				treeForTent[i] = candTree;
				let killsAll = true;
				for (let a = 0; a < killedAlts.length; a++) {
					if (isAltSolutionStillValid(killedAlts[a], treeForTent, size)) {
						killsAll = false;
						break;
					}
				}
				treeForTent[i] = oldTree;

				if (!killsAll) continue;

				let score = 1;
				if (altOnlyMask[candTree] === 1) {
					// Placing the tree directly on an alternate-only tent cell strongly breaks symmetry
					score = 3;
				} else if (oldTreeTouchesAltDiff && !isAdjacentToMask(candTree, altOnlyMask, size)) {
					score = 2;
				}

				candidates.push({ tentIdx: i, newTree: candTree, score });
			}
		}

		if (candidates.length === 0) {
			return null;
		}

		// Shuffle then stable-sort descending by priority score
		shuffleArray(candidates, rng);
		candidates.sort((a, b) => b.score - a.score);

		let advanced = false;
		const limit = Math.min(candidates.length, maxMovesPerRound);

		for (let m = 0; m < limit; m++) {
			const move = candidates[m];
			const prevTree = treeForTent[move.tentIdx];
			treeForTent[move.tentIdx] = move.newTree;

			const repairedPuzzle: PuzzleDefinition = {
				...basePuzzle,
				trees: buildSortedTrees(treeForTent, size),
			};

			const repairedResult = solveTents(repairedPuzzle, 2, nodeBudget);
			if (repairedResult.isUnique) {
				return repairedPuzzle;
			}

			if (repairedResult.solutions.length === 2) {
				currentResult = repairedResult;
				advanced = true;
				break;
			}

			// Revert if search aborted or yielded invalid state
			treeForTent[move.tentIdx] = prevTree;
		}

		if (!advanced) {
			return null;
		}
	}

	return null;
}

/**
 * Generates a uniquely solvable Tents puzzle for arbitrary `size` and `tentCount`
 * using deterministic RNG, solver node budgets, and symmetric-difference repair.
 */
export function generateTentsGrid(
	size: number,
	tentCount: number,
	seed: number,
	difficulty: DifficultyLevel = 'expert',
): PuzzleDefinition {
	const effectiveSeed = seed >>> 0;
	const rng = createRng(effectiveSeed);
	const nodeBudget = Math.max(1000, size * size * 20);
	const maxAttempts = 120;

	for (let attempt = 0; attempt < maxAttempts; attempt++) {
		// 1. Place non-touching tents
		const tentIndices = placeNonTouchingTents(size, tentCount, rng);
		if (!tentIndices) {
			continue;
		}

		// 2. Assign a distinct orthogonally adjacent tree to each tent
		const treeForTent = assignTreesToTents(tentIndices, size, rng);
		if (!treeForTent) {
			continue;
		}

		// 3. Compute line clues and solution coords
		const rowClues = Array<number>(size).fill(0);
		const colClues = Array<number>(size).fill(0);
		const solution: CellCoord[] = new Array(tentCount);
		for (let i = 0; i < tentCount; i++) {
			const idx = tentIndices[i];
			const row = (idx / size) | 0;
			const col = idx % size;
			rowClues[row]++;
			colClues[col]++;
			solution[i] = { row, col };
		}

		const candidatePuzzle: PuzzleDefinition = {
			id: `tents-${difficulty}-${effectiveSeed}-${attempt}`,
			difficulty,
			size,
			trees: buildSortedTrees(treeForTent, size),
			rowClues,
			colClues,
			solution,
		};

		// 4. Test uniqueness using budgeted solver
		const result = solveTents(candidatePuzzle, 2, nodeBudget);
		if (result.isUnique) {
			return candidatePuzzle;
		}

		// 5. Lightweight 2-solution symmetric-difference repair before discarding candidate
		if (result.solutions.length === 2) {
			const repaired = trySymmetricDifferenceRepair(
				candidatePuzzle,
				tentIndices,
				treeForTent,
				result,
				nodeBudget,
				rng,
			);
			if (repaired) {
				return repaired;
			}
		}
	}

	throw new Error(
		`Failed to generate unique ${size}x${size} (${tentCount} tents) puzzle for difficulty ${difficulty} with seed ${effectiveSeed}`,
	);
}

/**
 * Generates a valid Tents puzzle with a verified unique solution.
 */
export function generatePuzzle(difficulty: DifficultyLevel, seed?: number): PuzzleDefinition {
	const effectiveSeed = seed !== undefined ? seed : (Date.now() ^ Math.floor(Math.random() * 0x100000000)) >>> 0;
	const { width: size, defaultTents: targetTents } = DIFFICULTY_GRID_SIZES[difficulty];
	return generateTentsGrid(size, targetTents, effectiveSeed, difficulty);
}

export { generatePuzzle as generateTentsPuzzle };
