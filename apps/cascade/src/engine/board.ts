import {
	type Board,
	type CellCoord,
	type MoveResult,
	PERFECT_CLEAR_BONUS,
	type RemovedTileInfo,
	type Tile,
} from './types.ts';

const ORTHOGONAL_DIRS: readonly (readonly [number, number])[] = [
	[-1, 0],
	[1, 0],
	[0, -1],
	[0, 1],
];

/**
 * Deep-clones a board matrix (Tile objects themselves are immutable).
 */
export function cloneBoard(board: Board): Board {
	return board.map((row) => [...row]);
}

/**
 * Computes points awarded for clearing a connected cluster of `clusterSize` tiles.
 * Formula: (n - 2)^2 for n >= 2, else 0.
 */
export function calculateClusterScore(clusterSize: number): number {
	if (clusterSize < 2) return 0;
	const diff = clusterSize - 2;
	return diff * diff;
}

export function isStoneTile(tile: Tile | null | undefined): boolean {
	return tile?.kind === 'stone';
}

export function isPrismTile(tile: Tile | null | undefined): boolean {
	return tile?.kind === 'prism';
}

export function isFrozenTile(tile: Tile | null | undefined): boolean {
	return tile?.frozen === true;
}

export function isClearableTile(tile: Tile | null | undefined): tile is Tile {
	return Boolean(tile) && tile?.kind !== 'stone';
}

export function isInteractiveTile(tile: Tile | null | undefined): tile is Tile {
	return Boolean(tile) && tile?.kind !== 'stone' && tile?.frozen !== true;
}

function canTilesConnect(a: Tile, b: Tile): boolean {
	if (!isInteractiveTile(a) || !isInteractiveTile(b)) return false;
	if (isPrismTile(a) || isPrismTile(b)) return true;
	return a.color === b.color;
}

/**
 * Performs 4-directional orthogonal flood-fill starting from (startRow, startCol).
 * Returns all connected coordinates of matching color (bridging across Prism wildcards).
 * Returns empty array if cell is null, out of bounds, Stone, or Frozen.
 */
export function findCluster(board: Board, startRow: number, startCol: number): CellCoord[] {
	const rows = board.length;
	const cols = rows > 0 ? (board[0]?.length ?? 0) : 0;

	if (startRow < 0 || startRow >= rows || startCol < 0 || startCol >= cols) {
		return [];
	}

	const startTile = board[startRow]?.[startCol];
	if (!isInteractiveTile(startTile)) {
		return [];
	}

	const visited = new Set<number>();
	const cluster: CellCoord[] = [];
	const queue: CellCoord[] = [{ row: startRow, col: startCol }];
	visited.add(startRow * cols + startCol);

	let head = 0;
	while (head < queue.length) {
		const current = queue[head];
		head += 1;
		if (!current) continue;
		const currentTile = board[current.row]?.[current.col];
		if (!isInteractiveTile(currentTile)) continue;
		cluster.push(current);

		for (const [dr, dc] of ORTHOGONAL_DIRS) {
			const nr = current.row + dr;
			const nc = current.col + dc;
			if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;

			const key = nr * cols + nc;
			if (visited.has(key)) continue;

			const neighbor = board[nr]?.[nc];
			if (neighbor && canTilesConnect(currentTile, neighbor)) {
				visited.add(key);
				queue.push({ row: nr, col: nc });
			}
		}
	}

	return cluster;
}

/**
 * Returns true if the cell belongs to a valid selectable cluster (size >= 2).
 */
export function isValidClusterCell(board: Board, row: number, col: number): boolean {
	const tile = board[row]?.[col];
	if (!isInteractiveTile(tile)) return false;

	const rows = board.length;
	const cols = board[0]?.length ?? 0;

	for (const [dr, dc] of ORTHOGONAL_DIRS) {
		const nr = row + dr;
		const nc = col + dc;
		if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
			const neighbor = board[nr]?.[nc];
			if (neighbor && canTilesConnect(tile, neighbor)) {
				return true;
			}
		}
	}

	return false;
}

/**
 * Applies Cascade board physics deterministically:
 * 1. Vertical gravity: in each column, non-stone tiles fall straight down, resting on the floor or any anchored Stone tile.
 * 2. Horizontal compaction: within each contiguous span of non-stone columns, empty columns collapse leftward.
 *    Columns containing Stone tiles remain anchored and act as horizontal barriers.
 */
export function applyGravity(board: Board): Board {
	const rows = board.length;
	const cols = rows > 0 ? (board[0]?.length ?? 0) : 0;

	// Step 1: Compact each column downward, respecting anchored Stone shelves
	const columns: { colData: (Tile | null)[]; hasStone: boolean; isEmpty: boolean }[] = [];
	for (let c = 0; c < cols; c += 1) {
		const compactedCol: (Tile | null)[] = new Array<Tile | null>(rows).fill(null);
		let hasStone = false;
		let hasAnyTile = false;
		let writeRow = rows - 1;

		for (let r = rows - 1; r >= 0; r -= 1) {
			const tile = board[r]?.[c];
			if (!tile) continue;
			hasAnyTile = true;
			if (isStoneTile(tile)) {
				hasStone = true;
				compactedCol[r] = tile;
				writeRow = r - 1;
			} else {
				compactedCol[writeRow] = tile;
				writeRow -= 1;
			}
		}

		columns.push({ colData: compactedCol, hasStone, isEmpty: !hasAnyTile });
	}

	// Step 2: Collapse empty columns leftward within each non-stone horizontal segment
	const nextBoard: Board = Array.from({ length: rows }, () => new Array<Tile | null>(cols).fill(null));
	let segStart = 0;

	const writeColumn = (targetCol: number, colData: (Tile | null)[]) => {
		for (let r = 0; r < rows; r += 1) {
			const rowArr = nextBoard[r];
			if (rowArr) {
				rowArr[targetCol] = colData[r] ?? null;
			}
		}
	};

	while (segStart < cols) {
		const startEntry = columns[segStart];
		if (!startEntry) break;

		if (startEntry.hasStone) {
			writeColumn(segStart, startEntry.colData);
			segStart += 1;
			continue;
		}

		let segEnd = segStart;
		while (segEnd < cols && !columns[segEnd]?.hasStone) {
			segEnd += 1;
		}

		let writeCol = segStart;
		for (let c = segStart; c < segEnd; c += 1) {
			const entry = columns[c];
			if (entry && !entry.isEmpty) {
				writeColumn(writeCol, entry.colData);
				writeCol += 1;
			}
		}

		segStart = segEnd;
	}

	return nextBoard;
}

/**
 * Counts how many clearable (non-stone) tiles remain on the board.
 */
export function countRemainingTiles(board: Board): number {
	let count = 0;
	for (const row of board) {
		for (const cell of row) {
			if (isClearableTile(cell)) count += 1;
		}
	}
	return count;
}

/**
 * Scans the board to check if any connected orthogonal pair of clearable matching tiles remains.
 */
export function hasValidMoves(board: Board): boolean {
	const rows = board.length;
	const cols = rows > 0 ? (board[0]?.length ?? 0) : 0;

	for (let r = 0; r < rows; r += 1) {
		for (let c = 0; c < cols; c += 1) {
			const tile = board[r]?.[c];
			if (!isInteractiveTile(tile)) continue;

			// Checking right and down is sufficient to detect any orthogonal pair
			if (c + 1 < cols) {
				const right = board[r]?.[c + 1];
				if (right && canTilesConnect(tile, right)) return true;
			}
			if (r + 1 < rows) {
				const down = board[r + 1]?.[c];
				if (down && canTilesConnect(tile, down)) return true;
			}
		}
	}

	return false;
}

/**
 * Returns coordinates of all remaining clearable tiles that have no valid move.
 */
export function findOrphanTiles(board: Board): CellCoord[] {
	const orphans: CellCoord[] = [];
	const rows = board.length;
	const cols = rows > 0 ? (board[0]?.length ?? 0) : 0;

	for (let r = 0; r < rows; r += 1) {
		for (let c = 0; c < cols; c += 1) {
			const tile = board[r]?.[c];
			if (isClearableTile(tile) && !isValidClusterCell(board, r, c)) {
				orphans.push({ row: r, col: c });
			}
		}
	}

	return orphans;
}

/**
 * Executes a move at (row, col). Returns null if the cell is empty, Stone, Frozen, or isolated (cluster < 2).
 */
export function executeMove(board: Board, row: number, col: number): MoveResult | null {
	const cluster = findCluster(board, row, col);
	if (cluster.length < 2) {
		return null;
	}

	const rows = board.length;
	const cols = rows > 0 ? (board[0]?.length ?? 0) : 0;
	const working = cloneBoard(board);
	const removedTiles: RemovedTileInfo[] = [];

	for (const coord of cluster) {
		const tile = working[coord.row]?.[coord.col];
		if (tile) {
			removedTiles.push({
				id: tile.id,
				color: tile.color,
				kind: tile.kind,
				row: coord.row,
				col: coord.col,
			});
			const targetRow = working[coord.row];
			if (targetRow) {
				targetRow[coord.col] = null;
			}
		}
	}

	// Thaw any frozen tiles orthogonally adjacent to the cleared cluster
	const thawedTiles: CellCoord[] = [];
	const thawedKeys = new Set<number>();
	for (const coord of cluster) {
		for (const [dr, dc] of ORTHOGONAL_DIRS) {
			const nr = coord.row + dr;
			const nc = coord.col + dc;
			if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
			const key = nr * cols + nc;
			if (thawedKeys.has(key)) continue;

			const neighbor = working[nr]?.[nc];
			if (neighbor && isFrozenTile(neighbor)) {
				thawedKeys.add(key);
				const targetRow = working[nr];
				if (targetRow) {
					targetRow[nc] = { ...neighbor, frozen: false };
				}
				thawedTiles.push({ row: nr, col: nc });
			}
		}
	}

	const settledBoard = applyGravity(working);
	const remainingTiles = countRemainingTiles(settledBoard);
	const isPerfectClear = remainingTiles === 0;
	const isGameOver = isPerfectClear || !hasValidMoves(settledBoard);
	const pointsAwarded = calculateClusterScore(cluster.length);
	const perfectClearBonus = isPerfectClear ? PERFECT_CLEAR_BONUS : 0;
	const orphanTiles = isGameOver && !isPerfectClear ? findOrphanTiles(settledBoard) : [];

	return {
		board: settledBoard,
		removedTiles,
		thawedTiles,
		clusterSize: cluster.length,
		pointsAwarded,
		perfectClearBonus,
		remainingTiles,
		isGameOver,
		isPerfectClear,
		orphanTiles,
	};
}
