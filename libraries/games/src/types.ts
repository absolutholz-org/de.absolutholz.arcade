import type { GameCategoryAssignment, TaxonomyTags } from './taxonomy.js';

/**
 * Canonical identifiers for all games in the Arcade monorepo.
 */
export type GameId =
	| 'sudoku'
	| 'minesweeper'
	| 'nonogram'
	| 'star-battle'
	| 'bridges'
	| 'tracks'
	| 'tents'
	| 'anagram'
	| 'liquid-sort'
	| 'untangle'
	| 'net'
	| 'color-flood'
	| 'dice-bingo'
	| 'pentominoes'
	| 'tictactoe'
	| 'drop-four'
	| 'futoshiki'
	| 'codebreaker'
	| 'undead'
	| 'color-map'
	| 'cascade'
	| 'lasers'
	| 'freecell'
	| 'klondike'
	| 'spider'
	| 'tripeaks'
	| 'war'
	| 'pyramid'
	| 'clock-patience'
	| 'backgammon';

/**
 * Canonical identifiers for standalone utility tools in the Arcade monorepo.
 */
export type ToolId = 'dice' | 'coin' | 'table-compass' | 'card-deck';

/**
 * Visual and media assets associated with a game or tool.
 */
export interface GameAssets {
	/**
	 * Primary emoji icon representing the game (e.g. 🔢, 💣, 🎨, 👑, 🌉, 🚂).
	 * Used for offline lists, badges, and quick teaser previews.
	 */
	readonly icon: string;
	/**
	 * Path or identifier for hero banner artwork.
	 */
	readonly heroImage?: string;
	/**
	 * Path or identifier for thematic background or wallpaper patterns.
	 */
	readonly backgroundImage?: string;
}

/**
 * Unified game metadata and taxonomy contract in the Arcade monorepo.
 * Adheres to ADR 0005, ADR 0008, and ADR 0009.
 */
export interface GameMetadata {
	/**
	 * Unique canonical slug matching the game's route segment and storage namespace.
	 */
	readonly id: GameId;
	/**
	 * Root route for the game application.
	 */
	readonly route: `/${GameId}`;
	/**
	 * Visual assets representing the game.
	 */
	readonly assets: GameAssets;
	/**
	 * Translation namespace in `@arcade/lib-i18n`.
	 */
	readonly i18nNamespace: GameId;
	/**
	 * Play mode topology (solitaire singleplayer, multiplayer, or both).
	 */
	readonly mode: GamePlayMode;
	/**
	 * Optional player count bounds.
	 */
	readonly players?: GamePlayers;
	/**
	 * Primary and optional distinct secondary genre category.
	 */
	readonly category: GameCategoryAssignment;
	/**
	 * Multi-faceted gameplay, input/accessibility, pacing, mode, and session-length tags.
	 */
	readonly tags: TaxonomyTags;
	/**
	 * Outcome model governing how statistics and streaks are displayed for this game.
	 * - `'win-loss'`: Game has a genuine rule-based defeat condition (shows Win Rate & Streaks).
	 * - `'no-loss'`: Pure puzzle or score-chasing game without a defeat state (hides Win Rate & Streaks).
	 * - `'match-draw'`: Pass-and-play or duel match where non-wins are draws (shows Matches, Decisive Wins, Draws).
	 */
	readonly statsOutcomeModel: GameStatsOutcomeModel;
}

/**
 * Outcome model governing statistics display semantics for a game.
 */
export type GameStatsOutcomeModel = 'win-loss' | 'no-loss' | 'match-draw';

/**
 * Supported game play modes.
 */
export type GamePlayMode = 'singleplayer' | 'multiplayer' | 'both';

/**
 * Player count bounds for a game.
 */
export interface GamePlayers {
	readonly min: number;
	readonly max: number;
}

/**
 * Backward-compatible alias for `GameMetadata`.
 */
export type GameDefinition = GameMetadata;

/**
 * Definition representing a standalone utility tool in the Arcade monorepo.
 */
export interface ToolDefinition {
	/**
	 * Unique identifier matching the tool's route segment.
	 */
	readonly id: ToolId;
	/**
	 * Default fallback display name.
	 */
	readonly name: string;
	/**
	 * Root route for the tool.
	 */
	readonly route: `/tools/${ToolId}`;
	/**
	 * Visual assets representing the tool.
	 */
	readonly assets: GameAssets;
	/**
	 * Translation namespace or key in `@arcade/lib-i18n`.
	 */
	readonly i18nKey: string;
	/**
	 * Categorical tags for search, filtering, and indexing.
	 */
	readonly tags: readonly ('tool' | 'tabletop' | 'utility' | 'dice' | string)[];
}

/**
 * Statistics tracked within a specific difficulty bucket or overall.
 * Adheres to ADR 0008.
 */
export interface DifficultyBucketStats {
	readonly gamesPlayed: number;
	readonly gamesWon: number;
	readonly gamesLost: number;
	readonly currentStreak: number;
	readonly bestStreak: number;
	readonly bestTimeSeconds: number | null;
	readonly totalPlayTimeSeconds: number;
	readonly bestMoves?: number | null;
	readonly bestScore?: number | null;
	readonly flawlessWins: number;
}

/**
 * Universal game statistics document adhering to ADR 0008.
 * Stored under `arcade::[gameId]::stats`.
 */
export interface GameStats<
	TBucketKey extends string = string,
	TCustomMetrics extends Record<string, number> = Record<string, number>,
> {
	readonly schemaVersion: 1;
	readonly gameId: GameId;
	readonly updatedAt: number;
	readonly overall: DifficultyBucketStats;
	readonly byBucket: Partial<Record<TBucketKey, DifficultyBucketStats>>;
	readonly lifetimeMetrics: TCustomMetrics;
}

/**
 * Input payload capturing telemetry from a completed round.
 */
export interface RoundStatsInput<TCustomMetrics extends Record<string, number> = Record<string, number>> {
	readonly gameId: GameId;
	readonly won: boolean;
	readonly bucketKey?: string;
	readonly playTimeSeconds: number;
	readonly moves?: number;
	readonly score?: number;
	readonly isFlawless?: boolean;
	readonly customMetrics?: TCustomMetrics;
}

/**
 * Supported control types for declarative game settings.
 * Adheres to ADR 0008.
 */
export type SettingControlType = 'boolean' | 'segmented' | 'select';

/**
 * Option descriptor for segmented or select setting controls.
 */
export interface SettingFieldOption<TValue = unknown> {
	readonly value: TValue;
	readonly labelKey: string;
}

/**
 * Declarative descriptor for a single game setting field.
 * Adheres to ADR 0008.
 */
export interface SettingFieldDescriptor<TValue = unknown> {
	readonly key: string;
	readonly control: SettingControlType;
	readonly defaultValue: TValue;
	/** Whether this setting can be modified safely mid-round inside the in-game modal */
	readonly availableInGame: boolean;
	readonly i18n: {
		readonly labelKey: string;
		readonly descriptionKey?: string;
	};
	readonly options?: readonly SettingFieldOption<TValue>[];
}

/**
 * Per-game Screen Wake Lock configuration.
 */
export interface WakeLockConfig {
	readonly supported: boolean;
	readonly defaultEnabled: boolean;
}

/**
 * Declarative configuration schema for a game's settings.
 * Adheres to ADR 0008.
 */
export interface GameSettingsConfig<TSettings extends Record<string, unknown> = Record<string, unknown>> {
	readonly gameId: GameId;
	readonly defaults: TSettings;
	readonly fields: readonly SettingFieldDescriptor[];
	readonly wakeLock?: WakeLockConfig;
}
