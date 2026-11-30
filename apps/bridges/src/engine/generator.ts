import { getStaticPuzzle } from './puzzles.ts';
import { hasUniqueSolution } from './solver.ts';
import { type BoardState, DIFFICULTY_GRID_SIZES, type DifficultyLevel, type Island } from './types.ts';

const TARGET_ISLAND_RANGES: Record<DifficultyLevel, { min: number; max: number }> = {
	beginner: { min: 4, max: 6 },
	easy: { min: 6, max: 10 },
	medium: { min: 10, max: 16 },
	hard: { min: 16, max: 24 },
	expert: { min: 24, max: 36 },
};

const SOLVER_NODE_BUDGET: Record<DifficultyLevel, number> = {
	beginner: 5_000,
	easy: 10_000,
	medium: 15_000,
	hard: 25_000,
	expert: 40_000,
};

const DIRECTIONS = [
	{ dx: 1, dy: 0, bit: 1, oppBit: 2 },
	{ dx: -1, dy: 0, bit: 2, oppBit: 1 },
	{ dx: 0, dy: 1, bit: 4, oppBit: 8 },
	{ dx: 0, dy: -1, bit: 8, oppBit: 4 },
] as const;

const CELL_EMPTY = 0;
const CELL_ISLAND = 1;
const CELL_BRIDGE = 2;

/**
 * 32-bit deterministic Mulberry32 PRNG.
 */
function createMulberry32(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Single attempt at generating a valid Hashiwokakero puzzle candidate
 * using flat typed-array occupancy grids (zero Map cloning).
 */
function tryGenerateSingle(difficulty: DifficultyLevel, rng: () => number): BoardState | null {
	const { width, height } = DIFFICULTY_GRID_SIZES[difficulty];
	const range = TARGET_ISLAND_RANGES[difficulty] ?? TARGET_ISLAND_RANGES.beginner;
	const targetCount = Math.floor(rng() * (range.max - range.min + 1)) + range.min;

	const islands: Island[] = [];
	const cellState = new Uint8Array(width * height);
	const islandAt = new Int16Array(width * height);
	islandAt.fill(-1);
	const usedDirs = new Uint8Array(targetCount);
	const targets = new Uint8Array(targetCount);

	// 1. Initial root island
	const startX = Math.floor(rng() * (width - 2)) + 1;
	const startY = Math.floor(rng() * (height - 2)) + 1;
	const root: Island = { id: 'isl-1', x: startX, y: startY, target: 0 };
	islands.push(root);
	cellState[startY * width + startX] = CELL_ISLAND;
	islandAt[startY * width + startX] = 0;

	const dirOrder = [0, 1, 2, 3];
	const validDistances: number[] = [];

	// 2. Grow spanning tree
	let attempts = 0;
	while (islands.length < targetCount && attempts < 400) {
		attempts++;
		const srcIdx = Math.floor(rng() * islands.length);
		const srcMask = usedDirs[srcIdx];
		if (srcMask === 15) continue;

		const source = islands[srcIdx];

		// Fisher-Yates shuffle direction order
		for (let i = 3; i > 0; i--) {
			const j = Math.floor(rng() * (i + 1));
			const tmp = dirOrder[i];
			dirOrder[i] = dirOrder[j];
			dirOrder[j] = tmp;
		}

		for (let di = 0; di < 4; di++) {
			const dir = DIRECTIONS[dirOrder[di]];
			if ((srcMask & dir.bit) !== 0) continue;

			const maxDist =
				dir.dx !== 0
					? dir.dx > 0
						? width - 1 - source.x
						: source.x
					: dir.dy > 0
						? height - 1 - source.y
						: source.y;
			if (maxDist < 2) continue;

			// Distance 1 must be empty so the bridge does not immediately cross or hit an island
			const firstX = source.x + dir.dx;
			const firstY = source.y + dir.dy;
			if (cellState[firstY * width + firstX] !== CELL_EMPTY) continue;

			validDistances.length = 0;
			const limit = Math.min(maxDist, 6);
			for (let d = 2; d <= limit; d++) {
				const nx = source.x + dir.dx * d;
				const ny = source.y + dir.dy * d;

				// Stop ray if cell is occupied by an island or bridge interior
				if (cellState[ny * width + nx] !== CELL_EMPTY) break;

				// Maintain minimum 1 empty cell orthogonally (no adjacent islands at distance 1)
				const hasAdjacentIsland =
					(nx + 1 < width && cellState[ny * width + (nx + 1)] === CELL_ISLAND) ||
					(nx - 1 >= 0 && cellState[ny * width + (nx - 1)] === CELL_ISLAND) ||
					(ny + 1 < height && cellState[(ny + 1) * width + nx] === CELL_ISLAND) ||
					(ny - 1 >= 0 && cellState[(ny - 1) * width + nx] === CELL_ISLAND);
				if (hasAdjacentIsland) continue;

				validDistances.push(d);
			}

			if (validDistances.length > 0) {
				const chosenDist = validDistances[Math.floor(rng() * validDistances.length)];
				const nx = source.x + dir.dx * chosenDist;
				const ny = source.y + dir.dy * chosenDist;
				const newIdx = islands.length;
				const newIsland: Island = { id: `isl-${newIdx + 1}`, x: nx, y: ny, target: 0 };
				islands.push(newIsland);

				cellState[ny * width + nx] = CELL_ISLAND;
				islandAt[ny * width + nx] = newIdx;

				for (let step = 1; step < chosenDist; step++) {
					const bx = source.x + dir.dx * step;
					const by = source.y + dir.dy * step;
					cellState[by * width + bx] = CELL_BRIDGE;
				}

				usedDirs[srcIdx] |= dir.bit;
				usedDirs[newIdx] |= dir.oppBit;

				const count = rng() < 0.5 ? 1 : 2;
				targets[srcIdx] += count;
				targets[newIdx] += count;
				break;
			}
		}
	}

	if (islands.length < range.min) {
		return null;
	}

	// 3. Add optional cross bridges between existing visible islands to form cycles
	for (let u = 0; u < islands.length; u++) {
		const isl = islands[u];

		// Scan East
		if ((usedDirs[u] & 1) === 0) {
			for (let x = isl.x + 1; x < width; x++) {
				const st = cellState[isl.y * width + x];
				if (st === CELL_BRIDGE) break;
				if (st === CELL_ISLAND) {
					const v = islandAt[isl.y * width + x];
					if (v >= 0 && (usedDirs[v] & 2) === 0 && rng() < 0.25) {
						const count = rng() < 0.5 ? 1 : 2;
						for (let bx = isl.x + 1; bx < x; bx++) {
							cellState[isl.y * width + bx] = CELL_BRIDGE;
						}
						usedDirs[u] |= 1;
						usedDirs[v] |= 2;
						targets[u] += count;
						targets[v] += count;
					}
					break;
				}
			}
		}

		// Scan South
		if ((usedDirs[u] & 4) === 0) {
			for (let y = isl.y + 1; y < height; y++) {
				const st = cellState[y * width + isl.x];
				if (st === CELL_BRIDGE) break;
				if (st === CELL_ISLAND) {
					const v = islandAt[y * width + isl.x];
					if (v >= 0 && (usedDirs[v] & 8) === 0 && rng() < 0.25) {
						const count = rng() < 0.5 ? 1 : 2;
						for (let by = isl.y + 1; by < y; by++) {
							cellState[by * width + isl.x] = CELL_BRIDGE;
						}
						usedDirs[u] |= 4;
						usedDirs[v] |= 8;
						targets[u] += count;
						targets[v] += count;
					}
					break;
				}
			}
		}
	}

	// 4. Assign target counts (guaranteed 1..8 and single connected planar graph)
	for (let i = 0; i < islands.length; i++) {
		const t = targets[i];
		if (t < 1 || t > 8) return null;
		islands[i].target = t;
	}

	return {
		islands,
		bridges: [],
		difficulty,
		width,
		height,
	};
}

/**
 * Procedurally generates a uniquely solvable Hashiwokakero puzzle board.
 * Uses a deterministic PRNG when seed is specified.
 * Falls back to getStaticPuzzle if procedural generation fails after retries.
 */
export function generatePuzzle(difficulty: DifficultyLevel, seed?: number): BoardState {
	const rng =
		seed !== undefined
			? createMulberry32(seed)
			: createMulberry32((Date.now() ^ (Math.random() * 0x100000000)) >>> 0);

	const nodeBudget = SOLVER_NODE_BUDGET[difficulty] ?? 20_000;
	const MAX_RETRIES = 80;

	for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
		const board = tryGenerateSingle(difficulty, rng);
		if (board && hasUniqueSolution(board, nodeBudget)) {
			return board;
		}
	}

	// Fallback to static catalog on failure
	return getStaticPuzzle(difficulty);
}
