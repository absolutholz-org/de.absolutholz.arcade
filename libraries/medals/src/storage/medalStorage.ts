import { createGameStorage, type GameStorage } from '@arcade/lib-storage';
import type {
	BaseGameStats,
	BridgesDifficultyStats,
	GameCustomStatsMap,
	GameId,
	GameMedalState,
	MinesweeperDifficultyStats,
	SudokuDifficultyStats,
} from '../types/index.js';

export const MEDALS_STORAGE_KEY = 'medals';
export const CURRENT_SCHEMA_VERSION = 1;

export function createInitialBaseStats(): BaseGameStats {
	return {
		gamesPlayed: 0,
		gamesWon: 0,
		totalPlayTimeSeconds: 0,
		currentStreak: 0,
		bestStreak: 0,
		lastPlayedAt: 0,
	};
}

function createInitialSudokuStats(): GameCustomStatsMap['sudoku'] {
	const createDiff = (): SudokuDifficultyStats => ({
		gamesPlayed: 0,
		gamesWon: 0,
		bestTimeSeconds: null,
		currentStreak: 0,
		bestStreak: 0,
	});

	return {
		difficulties: {
			easy: createDiff(),
			medium: createDiff(),
			hard: createDiff(),
			veryHard: createDiff(),
			insane: createDiff(),
			inhuman: createDiff(),
			expert: createDiff(),
		},
		completedPresetIds: [],
		completedPresetsWithoutHints: [],
	};
}

function createInitialMinesweeperStats(): GameCustomStatsMap['minesweeper'] {
	const createDiff = (): MinesweeperDifficultyStats => ({
		gamesPlayed: 0,
		gamesWon: 0,
		bestTimeSeconds: null,
		currentStreak: 0,
		bestStreak: 0,
	});

	return {
		difficulties: {
			simple: createDiff(),
			medium: createDiff(),
			hard: createDiff(),
			expert: createDiff(),
			beginner: createDiff(),
			intermediate: createDiff(),
		},
		lifetimeSafeTilesCleared: 0,
		currentLossStreak: 0,
	};
}

function createInitialBridgesStats(): GameCustomStatsMap['bridges'] {
	const createDiff = (): BridgesDifficultyStats => ({
		gamesPlayed: 0,
		gamesWon: 0,
		bestTimeSeconds: null,
		currentStreak: 0,
		bestStreak: 0,
	});

	return {
		difficulties: {
			beginner: createDiff(),
			easy: createDiff(),
			medium: createDiff(),
			hard: createDiff(),
			expert: createDiff(),
		},
		completedPresetIds: [],
		currentMediumStreak: 0,
		currentHardStreak: 0,
		bestMediumStreak: 0,
		bestHardStreak: 0,
	};
}

export function createInitialCustomStats<G extends GameId>(gameId: G): GameCustomStatsMap[G] {
	switch (gameId) {
		case 'sudoku':
			return createInitialSudokuStats() as GameCustomStatsMap[G];
		case 'nonogram':
			return { puzzles: {} } as GameCustomStatsMap[G];
		case 'minesweeper':
			return createInitialMinesweeperStats() as GameCustomStatsMap[G];
		case 'star-battle':
			return { boards: {} } as GameCustomStatsMap[G];
		case 'tracks':
			return {
				grids: {},
				completedPresetIds: [],
				currentMediumStreak: 0,
				currentHardStreak: 0,
				bestMediumStreak: 0,
				bestHardStreak: 0,
			} as unknown as GameCustomStatsMap[G];
		case 'bridges':
			return createInitialBridgesStats() as GameCustomStatsMap[G];
		case 'tents':
			return {
				completedPresetIds: [],
				totalTentsPitched: 0,
				currentMediumStreak: 0,
				currentHardStreak: 0,
				bestMediumStreak: 0,
				bestHardStreak: 0,
			} as unknown as GameCustomStatsMap[G];
		case 'anagram':
			return {
				totalWordsFound: 0,
				expertWins: 0,
				languagesPlayed: {},
				expertLanguagesWon: [],
			} as unknown as GameCustomStatsMap[G];
		case 'liquid-sort':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				winsWithoutUndo: 0,
			} as unknown as GameCustomStatsMap[G];
		case 'untangle':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				winsWithoutUndo: 0,
				maxCrossingsReducedInSingleMove: 0,
				reachedDoubleInitialCrossingsCount: 0,
				flawlessDescentWins: 0,
				fewestMovesWins: 0,
			} as unknown as GameCustomStatsMap[G];
		case 'net':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				winsWithoutUndo: 0,
				zeroWasteWins: 0,
				spinningWheelsCount: 0,
				totalBlackoutCount: 0,
				suddenSurgeWins: 0,
			} as unknown as GameCustomStatsMap[G];
		case 'color-flood':
			return {
				tierWins: {},
				lifetimeCellsFlooded: 0,
				maxSingleMoveDelta: 0,
				winningColors: [],
			} as unknown as GameCustomStatsMap[G];
		case 'dice-bingo':
			return {
				highScores: {},
				cleanSweeps: 0,
				completedTiers: {},
			} as unknown as GameCustomStatsMap[G];
		case 'pentominoes':
			return {
				pentaLadderSolved: 0,
				silhouettesSolved: 0,
				fullSet60Solved: 0,
				flawlessPacks: 0,
				fastHardPacks: 0,
			} as unknown as GameCustomStatsMap[G];
		case 'tictactoe':
			return {
				passAndPlayWins: 0,
				draws: 0,
				flawlessWins: 0,
			} as unknown as GameCustomStatsMap[G];
		case 'drop-four':
			return {
				diagonalWins: 0,
				quickWins: 0,
				draws: 0,
			} as unknown as GameCustomStatsMap[G];
		case 'futoshiki':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				pureLogicWins: 0,
				fastestMediumPlusSeconds: null,
			} as unknown as GameCustomStatsMap[G];
		case 'codebreaker':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				hintFreeWins: 0,
				hardHintFreeWins: 0,
				bestGuessesHintFree: null,
				fastestWinSeconds: null,
			} as unknown as GameCustomStatsMap[G];
		case 'color-map':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				flawlessWins: 0,
				fastestMediumPlusSeconds: null,
			} as unknown as GameCustomStatsMap[G];
		case 'undead':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				flawlessWins: 0,
				fastestMediumPlusSeconds: null,
			} as unknown as GameCustomStatsMap[G];
		case 'cascade':
			return {
				bestScore: 0,
				hardBestScore: 0,
				maxClusterCleared: 0,
				perfectClears: 0,
				perfectClearsWithoutUndo: 0,
			} as unknown as GameCustomStatsMap[G];
		case 'lasers':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				parWins: 0,
				hintFreeWins: 0,
				fastestMediumPlusSeconds: null,
			} as unknown as GameCustomStatsMap[G];
		case 'freecell':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				flawlessMediumPlusWins: 0,
				minimalistWins: 0,
				fastestWinSeconds: null,
			} as unknown as GameCustomStatsMap[G];
		case 'klondike':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				draw3Wins: 0,
				flawlessMediumPlusWins: 0,
				fastestWinSeconds: null,
			} as unknown as GameCustomStatsMap[G];
		case 'spider':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				twoSuitPlusWins: 0,
				fourSuitWins: 0,
				flawlessMediumPlusWins: 0,
				fastestWinSeconds: null,
			} as unknown as GameCustomStatsMap[G];
		case 'tripeaks':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				noWrapWins: 0,
				flawlessMediumPlusWins: 0,
				bestCardStreak: 0,
				fastestWinSeconds: null,
			} as unknown as GameCustomStatsMap[G];
		case 'war':
			return {
				warsWon: 0,
				maxWarDepth: 0,
				classicWins: 0,
			} as unknown as GameCustomStatsMap[G];
		case 'pyramid':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				singlePassWins: 0,
				flawlessMediumPlusWins: 0,
				fastestWinSeconds: null,
			} as unknown as GameCustomStatsMap[G];
		case 'clock-patience':
			return {
				easyWins: 0,
				mediumWins: 0,
				hardWins: 0,
				expertWins: 0,
				flawlessWins: 0,
				fastestWinSeconds: null,
			} as unknown as GameCustomStatsMap[G];
		default:
			throw new Error(`createInitialCustomStats error: Unknown gameId "${String(gameId)}"`);
	}
}

export function createInitialMedalState<G extends GameId>(gameId: G): GameMedalState<G> {
	return {
		gameId,
		baseStats: createInitialBaseStats(),
		customStats: createInitialCustomStats(gameId),
		unlockedMedals: {},
		medalProgress: {},
		schemaVersion: CURRENT_SCHEMA_VERSION,
		updatedAt: 0,
	};
}

/**
 * Retrieves the atomic medal state document from local storage for a specific game.
 * Uses the namespaced key `arcade::[gameId]::medals`.
 */
export async function getGameMedalState<G extends GameId>(
	gameId: G,
	customStorage?: GameStorage,
): Promise<GameMedalState<G>> {
	const storage = customStorage ?? createGameStorage(gameId);
	let rawState = await storage.get<GameMedalState<G>>(MEDALS_STORAGE_KEY);

	// Fallback check against localStorage for colon or alternative namespaced formats
	if (!rawState && typeof window !== 'undefined' && window.localStorage) {
		const alternativeKeys = [`arcade:medals:${gameId}`, `arcade::${gameId}::medals`, `arcade:medals_${gameId}`];
		for (const altKey of alternativeKeys) {
			const rawAlt = window.localStorage.getItem(altKey);
			if (rawAlt) {
				try {
					rawState = JSON.parse(rawAlt) as GameMedalState<G>;
					// Persist forward into canonical storage
					await storage.set(MEDALS_STORAGE_KEY, rawState);
					break;
				} catch {
					// Ignore invalid JSON in alternative key
				}
			}
		}
	}

	if (!rawState) {
		return createInitialMedalState(gameId);
	}

	return {
		...createInitialMedalState(gameId),
		...rawState,
		baseStats: {
			...createInitialBaseStats(),
			...(rawState.baseStats ?? {}),
		},
		customStats: {
			...createInitialCustomStats(gameId),
			...(rawState.customStats ?? {}),
		},
		unlockedMedals: rawState.unlockedMedals ?? {},
		medalProgress: rawState.medalProgress ?? {},
	};
}

/**
 * Persists the atomic medal state document to local storage.
 */
export async function setGameMedalState<G extends GameId>(
	state: GameMedalState<G>,
	customStorage?: GameStorage,
): Promise<void> {
	const storage = customStorage ?? createGameStorage(state.gameId);
	await storage.set(MEDALS_STORAGE_KEY, state);

	// Mirror to localStorage under canonical and colon-delimited fallback keys for cross-client sync
	if (typeof window !== 'undefined' && window.localStorage) {
		try {
			const serialized = JSON.stringify(state);
			window.localStorage.setItem(`arcade::${state.gameId}::medals`, serialized);
			window.localStorage.setItem(`arcade:medals:${state.gameId}`, serialized);
		} catch {
			// Ignore quota exceeded or private browsing restrictions
		}
	}
}
