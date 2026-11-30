export const PERFECT_CLEAR_BONUS = 1000;
export const MEGA_CLUSTER_THRESHOLD = 10;

export type TileColor = 0 | 1 | 2 | 3 | 4 | 5;

export type TileKind = 'normal' | 'stone' | 'prism';

export type Difficulty = 'beginner' | 'easy' | 'normal' | 'hard' | 'expert' | 'master' | 'chaos' | 'ultra';

export const DIFFICULTIES: readonly Difficulty[] = [
	'beginner',
	'easy',
	'normal',
	'hard',
	'expert',
	'master',
	'chaos',
	'ultra',
] as const;

export type BoardOrientation = 'landscape' | 'portrait';

export interface BoardGenerationOptions {
	readonly stone?: boolean;
	readonly ice?: boolean;
	readonly prism?: boolean;
	readonly solvable?: boolean;
}

export interface DifficultyConfig {
	readonly id: Difficulty;
	readonly colorCount: 3 | 4 | 5 | 6;
	readonly cols: number;
	readonly rows: number;
}

export const DIFFICULTY_CONFIGS: Readonly<Record<Difficulty, DifficultyConfig>> = {
	beginner: { id: 'beginner', colorCount: 3, cols: 5, rows: 5 },
	easy: { id: 'easy', colorCount: 3, cols: 10, rows: 5 },
	normal: { id: 'normal', colorCount: 3, cols: 15, rows: 10 },
	hard: { id: 'hard', colorCount: 4, cols: 15, rows: 10 },
	expert: { id: 'expert', colorCount: 4, cols: 20, rows: 15 },
	master: { id: 'master', colorCount: 5, cols: 15, rows: 10 },
	chaos: { id: 'chaos', colorCount: 5, cols: 20, rows: 15 },
	ultra: { id: 'ultra', colorCount: 6, cols: 20, rows: 15 },
};

/**
 * Resolves board dimensions for a given difficulty and viewport orientation.
 * In portrait mode, rectangular boards swap columns and rows so tiles stay
 * as large as possible while preserving exact total tile count.
 */
export function resolveBoardDimensions(
	difficulty: Difficulty,
	orientation: BoardOrientation = 'landscape',
): { readonly cols: number; readonly rows: number } {
	const { cols, rows } = DIFFICULTY_CONFIGS[difficulty];
	if (orientation === 'portrait' && cols > rows) {
		return { cols: rows, rows: cols };
	}
	return { cols, rows };
}

export interface Tile {
	readonly id: number;
	readonly color: TileColor;
	/** Defaults to 'normal' when omitted (backward-compatible with saved snapshots). */
	readonly kind?: TileKind;
	/** When true, tile is encased in ice and thaws into a normal tile when an adjacent cluster is cleared. */
	readonly frozen?: boolean;
}

/** 2D grid indexed as board[row][col], where row 0 is top and row (ROWS - 1) is bottom. */
export type Board = (Tile | null)[][];

export interface CellCoord {
	readonly row: number;
	readonly col: number;
}

export interface RemovedTileInfo {
	readonly id: number;
	readonly color: TileColor;
	readonly kind?: TileKind;
	readonly row: number;
	readonly col: number;
}

export interface MoveResult {
	readonly board: Board;
	readonly removedTiles: readonly RemovedTileInfo[];
	readonly thawedTiles: readonly CellCoord[];
	readonly clusterSize: number;
	readonly pointsAwarded: number;
	readonly perfectClearBonus: number;
	readonly remainingTiles: number;
	readonly isGameOver: boolean;
	readonly isPerfectClear: boolean;
	readonly orphanTiles: readonly CellCoord[];
}

export interface GameStateSnapshot {
	readonly board: Board;
	readonly score: number;
	readonly movesCount: number;
	readonly maxClusterCleared: number;
	readonly remainingTiles: number;
}

export interface GameSnapshot {
	readonly difficulty: Difficulty;
	readonly seed: number;
	readonly options?: BoardGenerationOptions;
	readonly board: Board;
	readonly score: number;
	readonly movesCount: number;
	readonly undosUsed: number;
	readonly maxClusterCleared: number;
	readonly elapsedSeconds: number;
	readonly status: 'playing' | 'paused' | 'completed';
	readonly history: readonly GameStateSnapshot[];
	readonly historyIndex: number;
	readonly savedAt: number;
}

export interface CascadeSettings extends Record<string, unknown> {
	showTileSymbols: boolean;
	showTileShapes: boolean;
	showHoverPreview: boolean;
	enableStoneTiles: boolean;
	enableIceTiles: boolean;
	enablePrismTiles: boolean;
}

export const DEFAULT_CASCADE_SETTINGS: CascadeSettings = {
	showTileSymbols: true,
	showTileShapes: false,
	showHoverPreview: false,
	enableStoneTiles: false,
	enableIceTiles: false,
	enablePrismTiles: false,
};
