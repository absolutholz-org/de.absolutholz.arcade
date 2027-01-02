import type { GameId, GameMetadata, ToolDefinition, ToolId } from './types.js';

/**
 * Central registry mapping every supported GameId to its unified metadata, taxonomy, and visual assets.
 * TypeScript guarantees that any GameId added to the union must be fully specified here (ADR 0005 & ADR 0009).
 */
export const GAME_REGISTRY: Readonly<Record<GameId, GameMetadata>> = {
	sudoku: {
		id: 'sudoku',
		route: '/sudoku',
		assets: {
			icon: '🔢',
		},
		i18nNamespace: 'sudoku',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'logic-deduction',
		},
		tags: {
			mechanics: ['grid-based', 'deduction', 'number-logic'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only', 'dual-mode-toggle', 'direct-typing'],
			pacing: ['speedrun-timer', 'undo-friendly'],
			modes: ['single-player', 'procedural-endless', 'curated-levels'],
			sessionLength: ['standard-5-10m', 'deep-15m-plus'],
		},
	},
	minesweeper: {
		id: 'minesweeper',
		route: '/minesweeper',
		assets: {
			icon: '💣',
		},
		i18nNamespace: 'minesweeper',
		mode: 'singleplayer',
		statsOutcomeModel: 'win-loss',
		category: {
			primary: 'logic-deduction',
		},
		tags: {
			mechanics: ['grid-based', 'deduction', 'number-logic', 'hazard-avoidance'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only', 'dual-mode-toggle'],
			pacing: ['speedrun-timer', 'mistake-penalty'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m', 'deep-15m-plus'],
		},
	},
	nonogram: {
		id: 'nonogram',
		route: '/nonogram',
		assets: {
			icon: '🎨',
		},
		i18nNamespace: 'nonogram',
		mode: 'singleplayer',
		statsOutcomeModel: 'win-loss',
		category: {
			primary: 'logic-deduction',
			secondary: 'spatial-puzzle',
		},
		tags: {
			mechanics: ['grid-based', 'deduction', 'number-logic', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'drag-and-drop', 'tap-only', 'dual-mode-toggle'],
			pacing: ['speedrun-timer', 'undo-friendly'],
			modes: ['single-player', 'procedural-endless', 'curated-levels'],
			sessionLength: ['snack-under-3m', 'standard-5-10m', 'deep-15m-plus'],
		},
	},
	'star-battle': {
		id: 'star-battle',
		route: '/star-battle',
		assets: {
			icon: '⭐',
		},
		i18nNamespace: 'star-battle',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'logic-deduction',
		},
		tags: {
			mechanics: ['grid-based', 'deduction', 'color-matching', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'drag-and-drop', 'tap-only', 'dual-mode-toggle'],
			pacing: ['speedrun-timer', 'undo-friendly'],
			modes: ['single-player', 'procedural-endless', 'curated-levels'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	bridges: {
		id: 'bridges',
		route: '/bridges',
		assets: {
			icon: '🌉',
		},
		i18nNamespace: 'bridges',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'logic-deduction',
			secondary: 'spatial-puzzle',
		},
		tags: {
			mechanics: ['deduction', 'pathfinding', 'number-logic', 'graph-topology'],
			inputs: ['touch-optimized', 'keyboard-controls', 'drag-and-drop', 'tap-only'],
			pacing: ['zen-untimed', 'speedrun-timer', 'undo-friendly'],
			modes: ['single-player', 'procedural-endless', 'curated-levels'],
			sessionLength: ['snack-under-3m', 'standard-5-10m', 'deep-15m-plus'],
		},
	},
	tracks: {
		id: 'tracks',
		route: '/tracks',
		assets: {
			icon: '🚂',
		},
		i18nNamespace: 'tracks',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'logic-deduction',
			secondary: 'spatial-puzzle',
		},
		tags: {
			mechanics: ['grid-based', 'pathfinding', 'deduction', 'number-logic'],
			inputs: ['touch-optimized', 'keyboard-controls', 'drag-and-drop', 'tap-only', 'dual-mode-toggle'],
			pacing: ['zen-untimed', 'speedrun-timer', 'mistake-penalty', 'undo-friendly'],
			modes: ['single-player', 'procedural-endless', 'curated-levels'],
			sessionLength: ['snack-under-3m', 'standard-5-10m', 'deep-15m-plus'],
		},
	},
	tents: {
		id: 'tents',
		route: '/tents',
		assets: {
			icon: '⛺',
		},
		i18nNamespace: 'tents',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'logic-deduction',
		},
		tags: {
			mechanics: ['grid-based', 'deduction', 'number-logic', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['speedrun-timer', 'undo-friendly'],
			modes: ['single-player', 'procedural-endless', 'curated-levels'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	anagram: {
		id: 'anagram',
		route: '/anagram',
		assets: {
			icon: '🔤',
		},
		i18nNamespace: 'anagram',
		mode: 'singleplayer',
		statsOutcomeModel: 'win-loss',
		category: {
			primary: 'word-trivia',
		},
		tags: {
			mechanics: ['word-forming', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only', 'direct-typing'],
			pacing: ['zen-untimed', 'speedrun-timer', 'countdown-arcade'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	'liquid-sort': {
		id: 'liquid-sort',
		route: '/liquid-sort',
		assets: {
			icon: '🧪',
		},
		i18nNamespace: 'liquid-sort',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'casual-sorting',
			secondary: 'logic-deduction',
		},
		tags: {
			mechanics: ['sorting', 'color-matching', 'deduction'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['speedrun-timer', 'undo-friendly', 'move-efficiency'],
			modes: ['single-player', 'procedural-endless', 'curated-levels'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	untangle: {
		id: 'untangle',
		route: '/untangle',
		assets: {
			icon: '🕸️',
		},
		i18nNamespace: 'untangle',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'spatial-puzzle',
			secondary: 'casual-sorting',
		},
		tags: {
			mechanics: ['graph-topology', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'drag-and-drop'],
			pacing: ['zen-untimed', 'speedrun-timer', 'undo-friendly', 'move-efficiency'],
			modes: ['single-player', 'procedural-endless', 'curated-levels'],
			sessionLength: ['snack-under-3m', 'standard-5-10m', 'deep-15m-plus'],
		},
	},
	net: {
		id: 'net',
		route: '/net',
		assets: {
			icon: '🌐',
		},
		i18nNamespace: 'net',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'logic-deduction',
			secondary: 'spatial-puzzle',
		},
		tags: {
			mechanics: ['grid-based', 'pathfinding', 'deduction', 'tile-rotation', 'graph-topology'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['zen-untimed', 'speedrun-timer', 'undo-friendly', 'move-efficiency'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m', 'deep-15m-plus'],
		},
	},
	'color-flood': {
		id: 'color-flood',
		route: '/color-flood',
		assets: {
			icon: '🌊',
		},
		i18nNamespace: 'color-flood',
		mode: 'singleplayer',
		statsOutcomeModel: 'win-loss',
		category: {
			primary: 'casual-sorting',
			secondary: 'spatial-puzzle',
		},
		tags: {
			mechanics: ['grid-based', 'color-matching', 'sorting', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['move-efficiency', 'turn-paced', 'undo-friendly'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	'dice-bingo': {
		id: 'dice-bingo',
		route: '/dice-bingo',
		assets: {
			icon: '🎲',
		},
		i18nNamespace: 'dice-bingo',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'card-board',
			secondary: 'casual-sorting',
		},
		tags: {
			mechanics: ['grid-based', 'number-logic', 'pattern-recognition', 'hand-management'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['turn-paced', 'speedrun-timer'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	pentominoes: {
		id: 'pentominoes',
		route: '/pentominoes',
		assets: {
			icon: '🧩',
		},
		i18nNamespace: 'pentominoes',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'spatial-puzzle',
			secondary: 'logic-deduction',
		},
		tags: {
			mechanics: ['grid-based', 'pattern-recognition', 'tile-rotation', 'deduction'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['zen-untimed', 'speedrun-timer', 'undo-friendly'],
			modes: ['single-player', 'curated-levels', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m', 'deep-15m-plus'],
		},
	},
	tictactoe: {
		id: 'tictactoe',
		route: '/tictactoe',
		assets: {
			icon: '❌',
		},
		i18nNamespace: 'tictactoe',
		mode: 'multiplayer',
		statsOutcomeModel: 'match-draw',
		players: { min: 2, max: 2 },
		category: {
			primary: 'card-board',
			secondary: 'party-duel',
		},
		tags: {
			mechanics: ['grid-based', 'alignment-capture', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['turn-paced', 'zen-untimed'],
			modes: ['pass-and-play', 'multiplayer-turn-based'],
			sessionLength: ['snack-under-3m'],
		},
	},
	'drop-four': {
		id: 'drop-four',
		route: '/drop-four',
		assets: {
			icon: '🔴',
		},
		i18nNamespace: 'drop-four',
		mode: 'multiplayer',
		statsOutcomeModel: 'win-loss',
		players: { min: 2, max: 2 },
		category: {
			primary: 'card-board',
			secondary: 'party-duel',
		},
		tags: {
			mechanics: ['grid-based', 'alignment-capture', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['turn-paced', 'zen-untimed'],
			modes: ['pass-and-play', 'multiplayer-turn-based'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	futoshiki: {
		id: 'futoshiki',
		route: '/futoshiki',
		assets: {
			icon: '⚖️',
		},
		i18nNamespace: 'futoshiki',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'logic-deduction',
		},
		tags: {
			mechanics: ['grid-based', 'deduction', 'number-logic'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only', 'dual-mode-toggle', 'direct-typing'],
			pacing: ['speedrun-timer', 'undo-friendly'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m', 'deep-15m-plus'],
		},
	},
	codebreaker: {
		id: 'codebreaker',
		route: '/codebreaker',
		assets: {
			icon: '🔐',
		},
		i18nNamespace: 'codebreaker',
		mode: 'singleplayer',
		statsOutcomeModel: 'win-loss',
		category: {
			primary: 'logic-deduction',
		},
		tags: {
			mechanics: ['deduction', 'color-matching', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only', 'direct-typing'],
			pacing: ['speedrun-timer', 'move-efficiency', 'turn-paced'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	undead: {
		id: 'undead',
		route: '/undead',
		assets: {
			icon: '👻',
		},
		i18nNamespace: 'undead',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'logic-deduction',
			secondary: 'spatial-puzzle',
		},
		tags: {
			mechanics: ['grid-based', 'deduction', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only', 'dual-mode-toggle', 'direct-typing'],
			pacing: ['speedrun-timer', 'undo-friendly'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m', 'deep-15m-plus'],
		},
	},
	'color-map': {
		id: 'color-map',
		route: '/color-map',
		assets: {
			icon: '🗺️',
		},
		i18nNamespace: 'color-map',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'logic-deduction',
			secondary: 'spatial-puzzle',
		},
		tags: {
			mechanics: ['grid-based', 'deduction', 'color-matching', 'graph-topology'],
			inputs: ['touch-optimized', 'keyboard-controls', 'drag-and-drop', 'tap-only', 'dual-mode-toggle'],
			pacing: ['speedrun-timer', 'undo-friendly'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m', 'deep-15m-plus'],
		},
	},
	cascade: {
		id: 'cascade',
		route: '/cascade',
		assets: {
			icon: '💠',
		},
		i18nNamespace: 'cascade',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'casual-sorting',
			secondary: 'spatial-puzzle',
		},
		tags: {
			mechanics: ['grid-based', 'color-matching', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['zen-untimed', 'undo-friendly', 'move-efficiency'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	lasers: {
		id: 'lasers',
		route: '/lasers',
		assets: {
			icon: '🔦',
		},
		i18nNamespace: 'lasers',
		mode: 'singleplayer',
		statsOutcomeModel: 'no-loss',
		category: {
			primary: 'spatial-puzzle',
			secondary: 'logic-deduction',
		},
		tags: {
			mechanics: ['grid-based', 'pathfinding', 'tile-rotation', 'color-matching', 'deduction'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['zen-untimed', 'speedrun-timer', 'undo-friendly', 'move-efficiency'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	freecell: {
		id: 'freecell',
		route: '/freecell',
		assets: {
			icon: '♠️',
		},
		i18nNamespace: 'freecell',
		mode: 'singleplayer',
		statsOutcomeModel: 'win-loss',
		category: {
			primary: 'card-board',
			secondary: 'logic-deduction',
		},
		tags: {
			mechanics: ['sorting', 'deduction', 'number-logic', 'hand-management'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only', 'drag-and-drop'],
			pacing: ['speedrun-timer', 'undo-friendly', 'move-efficiency'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['standard-5-10m', 'deep-15m-plus'],
		},
	},
	klondike: {
		id: 'klondike',
		route: '/klondike',
		assets: {
			icon: '🃏',
		},
		i18nNamespace: 'klondike',
		mode: 'singleplayer',
		statsOutcomeModel: 'win-loss',
		category: {
			primary: 'card-board',
			secondary: 'casual-sorting',
		},
		tags: {
			mechanics: ['sorting', 'number-logic', 'hand-management'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only', 'drag-and-drop'],
			pacing: ['speedrun-timer', 'undo-friendly', 'move-efficiency'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	spider: {
		id: 'spider',
		route: '/spider',
		assets: {
			icon: '🕷️',
		},
		i18nNamespace: 'spider',
		mode: 'singleplayer',
		statsOutcomeModel: 'win-loss',
		category: {
			primary: 'card-board',
			secondary: 'casual-sorting',
		},
		tags: {
			mechanics: ['sorting', 'number-logic', 'hand-management'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only', 'drag-and-drop'],
			pacing: ['speedrun-timer', 'undo-friendly', 'move-efficiency'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['standard-5-10m', 'deep-15m-plus'],
		},
	},
	tripeaks: {
		id: 'tripeaks',
		route: '/tripeaks',
		assets: {
			icon: '⛰️',
		},
		i18nNamespace: 'tripeaks',
		mode: 'singleplayer',
		statsOutcomeModel: 'win-loss',
		category: {
			primary: 'card-board',
			secondary: 'casual-sorting',
		},
		tags: {
			mechanics: ['sorting', 'number-logic', 'pattern-recognition', 'hand-management'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['speedrun-timer', 'undo-friendly', 'move-efficiency'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	war: {
		id: 'war',
		route: '/war',
		assets: {
			icon: '⚔️',
		},
		i18nNamespace: 'war',
		mode: 'multiplayer',
		statsOutcomeModel: 'win-loss',
		players: { min: 2, max: 2 },
		category: {
			primary: 'card-board',
			secondary: 'party-duel',
		},
		tags: {
			mechanics: ['hand-management', 'number-logic'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['turn-paced', 'zen-untimed'],
			modes: ['pass-and-play'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	pyramid: {
		id: 'pyramid',
		route: '/pyramid',
		assets: {
			icon: '🔺',
		},
		i18nNamespace: 'pyramid',
		mode: 'singleplayer',
		statsOutcomeModel: 'win-loss',
		category: {
			primary: 'card-board',
			secondary: 'casual-sorting',
		},
		tags: {
			mechanics: ['number-logic', 'pattern-recognition', 'hand-management'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['speedrun-timer', 'undo-friendly', 'move-efficiency'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m', 'standard-5-10m'],
		},
	},
	'clock-patience': {
		id: 'clock-patience',
		route: '/clock-patience',
		assets: {
			icon: '🕰️',
		},
		i18nNamespace: 'clock-patience',
		mode: 'singleplayer',
		statsOutcomeModel: 'win-loss',
		category: {
			primary: 'card-board',
			secondary: 'casual-sorting',
		},
		tags: {
			mechanics: ['sorting', 'pattern-recognition', 'hand-management'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['speedrun-timer', 'mistake-penalty'],
			modes: ['single-player', 'procedural-endless'],
			sessionLength: ['snack-under-3m'],
		},
	},
	backgammon: {
		id: 'backgammon',
		route: '/backgammon',
		assets: {
			icon: '🎲',
		},
		i18nNamespace: 'backgammon',
		mode: 'multiplayer',
		statsOutcomeModel: 'win-loss',
		players: { min: 2, max: 2 },
		category: {
			primary: 'card-board',
			secondary: 'party-duel',
		},
		tags: {
			mechanics: ['alignment-capture', 'number-logic', 'pattern-recognition'],
			inputs: ['touch-optimized', 'keyboard-controls', 'tap-only'],
			pacing: ['turn-paced', 'undo-friendly', 'zen-untimed'],
			modes: ['pass-and-play', 'multiplayer-turn-based'],
			sessionLength: ['standard-5-10m', 'deep-15m-plus'],
		},
	},
};

/**
 * Array of all registered games in canonical display order.
 */
export const ALL_GAMES: readonly GameMetadata[] = Object.freeze(Object.values(GAME_REGISTRY));

/**
 * Array of all game IDs.
 */
export const GAME_IDS: readonly GameId[] = Object.freeze(Object.keys(GAME_REGISTRY) as GameId[]);

/**
 * Retrieves the metadata definition for a given GameId.
 */
export function getGame(id: GameId): GameMetadata {
	return (GAME_REGISTRY as Record<GameId, GameMetadata>)[id];
}

/**
 * Central registry mapping every supported standalone ToolId to its metadata and visual assets.
 */
export const TOOL_REGISTRY: Readonly<Record<ToolId, ToolDefinition>> = {
	dice: {
		id: 'dice',
		name: 'Dice Roller',
		route: '/tools/dice',
		assets: {
			icon: '🎲',
		},
		i18nKey: 'tools.dice',
		tags: ['tool', 'tabletop', 'utility', 'dice'],
	},
	coin: {
		id: 'coin',
		name: 'Coin Flipper',
		route: '/tools/coin',
		assets: {
			icon: '🪙',
		},
		i18nKey: 'tools.coin',
		tags: ['tool', 'tabletop', 'utility', 'coin'],
	},
	'table-compass': {
		id: 'table-compass',
		name: 'Table Compass',
		route: '/tools/table-compass',
		assets: {
			icon: '🧭',
		},
		i18nKey: 'tools.table-compass',
		tags: ['tool', 'tabletop', 'utility', 'turn-order', 'first-player'],
	},
	'card-deck': {
		id: 'card-deck',
		name: 'Card Deck',
		route: '/tools/card-deck',
		assets: {
			icon: '🃏',
		},
		i18nKey: 'tools.card-deck',
		tags: ['tool', 'tabletop', 'utility', 'cards', 'deck'],
	},
};

/**
 * Array of all registered standalone tools in canonical display order.
 */
export const ALL_TOOLS: readonly ToolDefinition[] = Object.freeze(Object.values(TOOL_REGISTRY));

/**
 * Array of all standalone tool IDs.
 */
export const TOOL_IDS: readonly ToolId[] = Object.freeze(Object.keys(TOOL_REGISTRY) as ToolId[]);

/**
 * Retrieves the metadata definition for a given ToolId.
 */
export function getTool(id: ToolId): ToolDefinition {
	return (TOOL_REGISTRY as Record<ToolId, ToolDefinition>)[id];
}
