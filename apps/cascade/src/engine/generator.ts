import { cloneBoard, executeMove, hasValidMoves, isFrozenTile, isStoneTile } from './board.ts';
import { createPrng } from './prng.ts';

type Prng = ReturnType<typeof createPrng>;

import {
	type Board,
	type BoardGenerationOptions,
	type BoardOrientation,
	type CellCoord,
	DIFFICULTY_CONFIGS,
	type Difficulty,
	resolveBoardDimensions,
	type Tile,
	type TileColor,
} from './types.ts';

export interface GeneratedBoard {
	readonly board: Board;
	readonly seed: number;
	readonly difficulty: Difficulty;
	readonly options?: BoardGenerationOptions;
	/** Forward click coordinates guaranteeing PERFECT_CLEAR when generated with solvable mode. */
	readonly solution?: readonly CellCoord[];
}

function createRandomBoard(rows: number, cols: number, colorCount: number, rng: Prng): Board {
	let nextId = 1;
	return Array.from({ length: rows }, () =>
		Array.from({ length: cols }, () => {
			const color = rng.nextInt(0, colorCount - 1) as TileColor;
			const tile: Tile = { id: nextId, color };
			nextId += 1;
			return tile;
		}),
	);
}

function shuffleInPlace<T>(items: T[], rng: Prng): void {
	for (let i = items.length - 1; i > 0; i -= 1) {
		const j = rng.nextInt(0, i);
		const tmp = items[i];
		items[i] = items[j] as T;
		items[j] = tmp as T;
	}
}

/**
 * Applies optional board twist modifiers (Stone blockers, Ice frozen tiles, Prism wildcards)
 * deterministically using the provided PRNG.
 */
function applyBoardTwists(board: Board, options: BoardGenerationOptions, rng: Prng): Board {
	const rows = board.length;
	const cols = rows > 0 ? (board[0]?.length ?? 0) : 0;
	const totalCells = rows * cols;
	if (totalCells === 0) return board;

	const working = cloneBoard(board);
	const coords: CellCoord[] = [];
	for (let r = 0; r < rows; r += 1) {
		for (let c = 0; c < cols; c += 1) {
			if (working[r]?.[c]) {
				coords.push({ row: r, col: c });
			}
		}
	}
	shuffleInPlace(coords, rng);

	let cursor = 0;

	// 1. Stone / Bedrock blockers (avoid top row so tiles can fall onto shelves)
	if (options.stone) {
		const stoneTarget = Math.max(1, Math.min(8, Math.round(totalCells * 0.03)));
		let placed = 0;
		for (let i = cursor; i < coords.length && placed < stoneTarget; i += 1) {
			const coord = coords[i];
			if (!coord || coord.row === 0) continue;
			const tile = working[coord.row]?.[coord.col];
			if (!tile) continue;

			const rowArr = working[coord.row];
			if (rowArr) {
				rowArr[coord.col] = { id: tile.id, color: tile.color, kind: 'stone' };
				// Swap used coord to front of cursor so other twists don't overwrite it
				coords[i] = coords[cursor] as CellCoord;
				coords[cursor] = coord;
				cursor += 1;
				placed += 1;
			}
		}
	}

	// 2. Prism / Wildcard tiles (1 on compact boards, 2 on large boards)
	if (options.prism) {
		const prismTarget = totalCells <= 50 ? 1 : 2;
		let placed = 0;
		while (cursor < coords.length && placed < prismTarget) {
			const coord = coords[cursor];
			cursor += 1;
			if (!coord) continue;
			const tile = working[coord.row]?.[coord.col];
			if (!tile || isStoneTile(tile)) continue;

			const rowArr = working[coord.row];
			if (rowArr) {
				rowArr[coord.col] = { id: tile.id, color: tile.color, kind: 'prism' };
				placed += 1;
			}
		}
	}

	// 3. Ice / Frozen tiles (normal colored tiles encased in ice)
	if (options.ice) {
		const iceTarget = Math.max(2, Math.min(18, Math.round(totalCells * 0.06)));
		let placed = 0;
		while (cursor < coords.length && placed < iceTarget) {
			const coord = coords[cursor];
			cursor += 1;
			if (!coord) continue;
			const tile = working[coord.row]?.[coord.col];
			if (!tile || isStoneTile(tile) || tile.kind === 'prism' || isFrozenTile(tile)) continue;

			const rowArr = working[coord.row];
			if (rowArr) {
				rowArr[coord.col] = { ...tile, frozen: true };
				placed += 1;
			}
		}
	}

	return working;
}

/**
 * Checks whether any contiguous run of non-full columns has a total remaining capacity of 1,
 * which would strand an unfillable single cell once all columns exist.
 */
function hasIsolatedSingleSlack(columns: readonly Tile[][], rows: number, targetCols: number): boolean {
	if (columns.length < targetCols) return false;
	let runSum = 0;
	for (let c = 0; c < columns.length; c += 1) {
		const slack = rows - (columns[c]?.length ?? 0);
		if (slack > 0) {
			runSum += slack;
		} else {
			if (runSum === 1) return true;
			runSum = 0;
		}
	}
	return runSum === 1;
}

interface ReversePlacement {
	readonly isNewCol: boolean;
	/** Target column index to splice a new column (when isNewCol) or leftmost column (otherwise). */
	readonly colStart: number;
	/** Per-column insertion descriptors relative to colStart. */
	readonly insertions: readonly { readonly colOffset: number; readonly insertIdx: number; readonly count: number }[];
}

function buildReverseCandidates(
	columns: readonly Tile[][],
	rows: number,
	targetCols: number,
	rng: Prng,
): ReversePlacement[] {
	const primary: ReversePlacement[] = [];
	const fallback: ReversePlacement[] = [];

	// Option A: Splice a brand new column (edge positions avoid trapping valleys on 3-color boards)
	if (columns.length < targetCols) {
		const maxBar = Math.min(3, rows);
		const edgePositions = columns.length === 0 ? [0] : [0, columns.length];
		for (const colPos of edgePositions) {
			for (let count = 2; count <= maxBar; count += 1) {
				primary.push({
					isNewCol: true,
					colStart: colPos,
					insertions: [{ colOffset: 0, insertIdx: 0, count }],
				});
			}
		}
		if (columns.length > 1) {
			const midPos = rng.nextInt(1, columns.length - 1);
			fallback.push({
				isNewCol: true,
				colStart: midPos,
				insertions: [{ colOffset: 0, insertIdx: 0, count: 2 }],
			});
		}
	}

	// Track minimum column height to keep the skyline flat and prevent single-column valleys
	let minH = rows;
	for (const col of columns) {
		if (col.length < minH) minH = col.length;
	}

	// Option B: Vertical insertion inside an existing column
	for (let c = 0; c < columns.length; c += 1) {
		const h = columns[c]?.length ?? 0;
		const slack = rows - h;
		if (slack < 2) continue;

		const bucket = h === minH ? primary : fallback;
		const maxCount = Math.min(3, slack);
		const randomCount = rng.nextInt(2, maxCount);

		// Top-of-column insertion (minimal neighbor contact — reliable on 3-color boards)
		bucket.push({
			isNewCol: false,
			colStart: c,
			insertions: [{ colOffset: 0, insertIdx: h, count: randomCount }],
		});
		if (randomCount !== 2) {
			bucket.push({
				isNewCol: false,
				colStart: c,
				insertions: [{ colOffset: 0, insertIdx: h, count: 2 }],
			});
		}
		// Interior push-up insertion (creates rich interleaved puzzles)
		if (h > 0) {
			bucket.push({
				isNewCol: false,
				colStart: c,
				insertions: [{ colOffset: 0, insertIdx: rng.nextInt(0, h - 1), count: randomCount }],
			});
		}
	}

	// Option C: Horizontal / L-shape insertion across 2 or 3 adjacent columns
	for (let c = 0; c + 1 < columns.length; c += 1) {
		const h0 = columns[c]?.length ?? 0;
		const h1 = columns[c + 1]?.length ?? 0;
		const s0 = rows - h0;
		const s1 = rows - h1;
		if (s0 < 1 || s1 < 1) continue;

		const maxIdx = Math.min(h0, h1);
		const bucket = h0 === minH || h1 === minH ? primary : fallback;

		const idxOptions = new Set<number>([maxIdx]);
		if (maxIdx > 0) {
			idxOptions.add(rng.nextInt(0, maxIdx - 1));
		}
		if (s0 <= 2 || s1 <= 2) {
			for (let idx = 0; idx <= maxIdx; idx += 1) idxOptions.add(idx);
		}

		for (const insertIdx of idxOptions) {
			bucket.push({
				isNewCol: false,
				colStart: c,
				insertions: [
					{ colOffset: 0, insertIdx, count: 1 },
					{ colOffset: 1, insertIdx, count: 1 },
				],
			});

			if (s0 >= 2) {
				bucket.push({
					isNewCol: false,
					colStart: c,
					insertions: [
						{ colOffset: 0, insertIdx, count: 2 },
						{ colOffset: 1, insertIdx, count: 1 },
					],
				});
			}

			if (s1 >= 2) {
				bucket.push({
					isNewCol: false,
					colStart: c,
					insertions: [
						{ colOffset: 0, insertIdx, count: 1 },
						{ colOffset: 1, insertIdx, count: 2 },
					],
				});
			}
		}

		if (c + 2 < columns.length) {
			const h2 = columns[c + 2]?.length ?? 0;
			const s2 = rows - h2;
			if (s2 >= 1) {
				const maxIdx3 = Math.min(h0, h1, h2);
				bucket.push({
					isNewCol: false,
					colStart: c,
					insertions: [
						{ colOffset: 0, insertIdx: maxIdx3, count: 1 },
						{ colOffset: 1, insertIdx: maxIdx3, count: 1 },
						{ colOffset: 2, insertIdx: maxIdx3, count: 1 },
					],
				});
			}
		}
	}

	shuffleInPlace(primary, rng);
	shuffleInPlace(fallback, rng);
	return [...primary, ...fallback];
}

/**
 * Reverse-constructs a Cascade board from an empty grid by repeatedly inserting connected
 * clusters of size >= 2 using inverse gravity and inverse column compaction.
 * Guarantees that replaying the returned `solution` achieves PERFECT_CLEAR.
 */
function buildReverseSolvableBoard(
	rows: number,
	cols: number,
	colorCount: number,
	rng: Prng,
): { board: Board; solution: CellCoord[] } | null {
	const totalTarget = rows * cols;
	const columns: Tile[][] = [];
	const reverseMoves: CellCoord[] = [];
	let totalPlaced = 0;
	let nextId = 1;

	const maxSteps = totalTarget;
	for (let step = 0; step < maxSteps && totalPlaced < totalTarget; step += 1) {
		const candidates = buildReverseCandidates(columns, rows, cols, rng);
		let placedStep = false;

		for (const candidate of candidates) {
			// Apply candidate tentatively
			if (candidate.isNewCol) {
				columns.splice(candidate.colStart, 0, []);
			}

			const insertedCells: { col: number; idx: number }[] = [];
			const placeholderColor = 0 as TileColor;
			for (const ins of candidate.insertions) {
				const targetCol = candidate.colStart + ins.colOffset;
				const colArr = columns[targetCol];
				if (!colArr) continue;
				const newTiles: Tile[] = [];
				for (let k = 0; k < ins.count; k += 1) {
					newTiles.push({ id: nextId + k, color: placeholderColor });
					insertedCells.push({ col: targetCol, idx: ins.insertIdx + k });
				}
				colArr.splice(ins.insertIdx, 0, ...newTiles);
				nextId += ins.count;
			}

			const rollback = () => {
				for (let i = candidate.insertions.length - 1; i >= 0; i -= 1) {
					const ins = candidate.insertions[i];
					if (!ins) continue;
					const colArr = columns[candidate.colStart + ins.colOffset];
					colArr?.splice(ins.insertIdx, ins.count);
				}
				if (candidate.isNewCol) {
					columns.splice(candidate.colStart, 1);
				}
				nextId -= insertedCells.length;
			};

			// Reject if this strands a single unfillable cell
			const nextTotal = totalPlaced + insertedCells.length;
			if (totalTarget - nextTotal === 1 || hasIsolatedSingleSlack(columns, rows, cols)) {
				rollback();
				continue;
			}

			// Find colors not touching any orthogonal existing neighbor (ensures exact inverse cluster)
			const insertedKeySet = new Set<string>(insertedCells.map((cell) => `${cell.col},${cell.idx}`));
			const forbiddenColors = new Set<TileColor>();
			for (const cell of insertedCells) {
				const neighbors: readonly (readonly [number, number])[] = [
					[cell.col - 1, cell.idx],
					[cell.col + 1, cell.idx],
					[cell.col, cell.idx - 1],
					[cell.col, cell.idx + 1],
				];
				for (const [nc, ni] of neighbors) {
					if (nc < 0 || nc >= columns.length || ni < 0) continue;
					if (insertedKeySet.has(`${nc},${ni}`)) continue;
					const neighborTile = columns[nc]?.[ni];
					if (neighborTile) {
						forbiddenColors.add(neighborTile.color);
					}
				}
			}

			const allowedColors: TileColor[] = [];
			for (let color = 0; color < colorCount; color += 1) {
				if (!forbiddenColors.has(color as TileColor)) {
					allowedColors.push(color as TileColor);
				}
			}

			if (allowedColors.length === 0) {
				rollback();
				continue;
			}

			const chosenColor = allowedColors[rng.nextInt(0, allowedColors.length - 1)] as TileColor;
			for (const cell of insertedCells) {
				const colArr = columns[cell.col];
				const existing = colArr?.[cell.idx];
				if (colArr && existing) {
					colArr[cell.idx] = { id: existing.id, color: chosenColor };
				}
			}

			const anchor = insertedCells[0];
			if (anchor) {
				reverseMoves.push({ row: rows - 1 - anchor.idx, col: anchor.col });
			}
			totalPlaced = nextTotal;
			placedStep = true;
			break;
		}

		if (!placedStep) {
			return null;
		}
	}

	if (totalPlaced !== totalTarget || columns.length !== cols) {
		return null;
	}

	// Convert bottom-up columns into top-down Board[row][col]
	const board: Board = Array.from({ length: rows }, () => new Array<Tile | null>(cols).fill(null));
	for (let c = 0; c < cols; c += 1) {
		const colArr = columns[c];
		if (!colArr) continue;
		for (let idx = 0; idx < colArr.length; idx += 1) {
			const rowArr = board[rows - 1 - idx];
			if (rowArr) {
				rowArr[c] = colArr[idx] ?? null;
			}
		}
	}

	const solution = reverseMoves.reverse();
	return { board, solution };
}

/**
 * Verifies that replaying `solution` on `board` results in a Perfect Clear.
 */
export function verifySolvableSolution(board: Board, solution: readonly CellCoord[]): boolean {
	let current = board;
	for (const move of solution) {
		const result = executeMove(current, move.row, move.col);
		if (!result) return false;
		current = result.board;
		if (result.isPerfectClear) return true;
	}
	return false;
}

/**
 * Generates a deterministic Cascade board for the given difficulty, seed, orientation, and options.
 * Guarantees at least one valid move exists on the initial board.
 * When `options.solvable` is true (without random Stone/Prism overrides), guarantees PERFECT_CLEAR.
 */
export function generateBoard(
	difficulty: Difficulty,
	seed?: number,
	orientation: BoardOrientation = 'landscape',
	options: BoardGenerationOptions = {},
): GeneratedBoard {
	const config = DIFFICULTY_CONFIGS[difficulty];
	const { cols, rows } = resolveBoardDimensions(difficulty, orientation);
	const baseSeed = seed ?? Math.floor(Math.random() * 0x7fffffff) + 1;
	const hasTwists = Boolean(options.stone || options.ice || options.prism);

	if (options.solvable) {
		for (let attempt = 0; attempt < 40; attempt += 1) {
			const activeSeed = (baseSeed + attempt) >>> 0;
			const rng = createPrng(activeSeed);
			const built = buildReverseSolvableBoard(rows, cols, config.colorCount, rng);
			if (!built) continue;

			if (!hasTwists) {
				if (verifySolvableSolution(built.board, built.solution)) {
					return {
						board: built.board,
						seed: activeSeed,
						difficulty,
						options,
						solution: built.solution,
					};
				}
				continue;
			}

			const twisted = applyBoardTwists(built.board, options, rng);
			if (hasValidMoves(twisted)) {
				return {
					board: twisted,
					seed: activeSeed,
					difficulty,
					options,
				};
			}
		}
	}

	for (let attempt = 0; attempt < 20; attempt += 1) {
		const activeSeed = (baseSeed + attempt) >>> 0;
		const rng = createPrng(activeSeed);
		const rawBoard = createRandomBoard(rows, cols, config.colorCount, rng);
		const board = hasTwists ? applyBoardTwists(rawBoard, options, rng) : rawBoard;

		if (hasValidMoves(board)) {
			return { board, seed: activeSeed, difficulty, options };
		}
	}

	// Fallback: force top-left pair to match if all random attempts somehow produced no valid move
	const rng = createPrng(baseSeed);
	const board = createRandomBoard(rows, cols, config.colorCount, rng);
	const firstRow = board[0];
	if (firstRow?.[0] && firstRow[1]) {
		firstRow[1] = { id: firstRow[1].id, color: firstRow[0].color };
	}

	return { board, seed: baseSeed, difficulty, options };
}
