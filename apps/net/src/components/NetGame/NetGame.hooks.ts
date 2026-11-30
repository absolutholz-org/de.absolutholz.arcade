import { playTap, triggerHaptic } from '@arcade/lib-audio';
import { recordGameResult } from '@arcade/lib-medals';
import { useCallback, useEffect, useRef, useState } from 'react';
import { NET_MEDAL_DEFINITIONS } from '../../config/medals.js';
import { DEFAULT_NET_SETTINGS, type NetSettings } from '../../config/settings.ts';
import { createBoardFromSnapshot, generateNetPuzzle } from '../../engine/generator.ts';
import {
	canRedo as checkCanRedo,
	canUndo as checkCanUndo,
	createHistory,
	type HistoryState,
	pushMove,
	redoMove,
	undoMove,
} from '../../engine/history.ts';
import { rotateCCW, rotateCW } from '../../engine/rotator.ts';
import {
	clearActiveGame,
	loadActiveGame,
	loadSettings,
	recordPuzzleCompletion,
	saveActiveGame,
	saveLastConfig,
	saveSettings,
} from '../../engine/storage.ts';
import type { Board, Difficulty, GameSnapshot, Move } from '../../engine/types.ts';
import { DIFFICULTY_CONFIGS, isDifficulty, resolveInitialDifficulty } from '../../engine/types.ts';
import { updateBoardPoweredState, validateBoard } from '../../engine/validator.ts';

export interface UseNetGameOptions {
	initialDifficulty?: Difficulty;
	formatLiveStatus?: (powered: number, total: number, moves: number) => string;
	formatSolvedAnnouncement?: () => string;
}

function getViewportOrientation(): 'landscape' | 'portrait' {
	return typeof window !== 'undefined' && window.innerHeight > window.innerWidth ? 'portrait' : 'landscape';
}

export function useNetGame({
	initialDifficulty = 'easy',
	formatLiveStatus,
	formatSolvedAnnouncement,
}: UseNetGameOptions = {}) {
	const [difficulty, setDifficulty] = useState<Difficulty>(() => resolveInitialDifficulty(initialDifficulty));
	const [board, setBoard] = useState<Board>(() =>
		generateNetPuzzle(resolveInitialDifficulty(initialDifficulty), Math.random, false, getViewportOrientation()),
	);
	const [history, setHistory] = useState<HistoryState>(createHistory());
	const [movesCount, setMovesCount] = useState(0);
	const [elapsedSeconds, setElapsedSeconds] = useState(0);
	const [isPaused, setIsPaused] = useState(false);
	const [isComplete, setIsComplete] = useState(false);
	const [isNewBestTime, setIsNewBestTime] = useState(false);

	const [isRulesOpen, setIsRulesOpen] = useState(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [isVictoryOpen, setIsVictoryOpen] = useState(false);
	const [liveAnnouncement, setLiveAnnouncement] = useState('');

	const [settings, setSettings] = useState<NetSettings>(DEFAULT_NET_SETTINGS);
	const [isLoaded, setIsLoaded] = useState(false);

	const undoUsedRef = useRef(false);
	const hasRecordedWinRef = useRef(false);
	const wrapOverrideRef = useRef<boolean | null>(null);
	const boardRef = useRef(board);
	boardRef.current = board;

	const tileRotationsRef = useRef<Map<string, number>>(new Map());
	const noExcessiveRotationsRef = useRef(true);
	const consecutiveTileRef = useRef<string | null>(null);
	const consecutiveCountRef = useRef(0);
	const spinningWheelsTriggeredRef = useRef(false);
	const totalBlackoutAchievedRef = useRef(false);
	const currentPoweredCountRef = useRef(validateBoard(board).poweredCount);

	// Initial load: settings and active session restore
	useEffect(() => {
		let isMounted = true;
		async function initSession() {
			const savedSettings = await loadSettings();
			if (!isMounted) return;
			setSettings(savedSettings);

			const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
			const shouldResume = searchParams?.get('resume') === 'true';
			const isExplicitNew = searchParams?.get('new') === 'true';
			const queryDiff = searchParams?.get('difficulty');
			const targetDiff = isDifficulty(queryDiff) ? queryDiff : (initialDifficulty ?? 'easy');
			const wrapParam = searchParams?.get('wrap');
			const urlWrap = wrapParam === 'true' ? true : wrapParam === 'false' ? false : null;
			wrapOverrideRef.current = urlWrap;
			const effectiveWrap = urlWrap ?? savedSettings.wrapGrid;

			if (shouldResume && !isExplicitNew) {
				const activeSnapshot = await loadActiveGame();
				if (activeSnapshot && !activeSnapshot.isSolved && isMounted) {
					const restored = createBoardFromSnapshot(activeSnapshot);
					setBoard(restored);
					setDifficulty(activeSnapshot.difficulty);
					setMovesCount(activeSnapshot.movesCount);
					setElapsedSeconds(activeSnapshot.elapsedTimeSeconds);
					undoUsedRef.current = Boolean(activeSnapshot.undoUsed);
					setIsPaused(true); // Resume paused
					setIsLoaded(true);
					currentPoweredCountRef.current = validateBoard(restored).poweredCount;
					void saveLastConfig({ difficulty: activeSnapshot.difficulty });
					return;
				}
			}

			if (isMounted) {
				const orientation = getViewportOrientation();
				const targetConfig = DIFFICULTY_CONFIGS[targetDiff];
				const expectedRows =
					orientation === 'portrait' && targetConfig.cols > targetConfig.rows
						? targetConfig.cols
						: targetConfig.rows;
				const expectedCols =
					orientation === 'portrait' && targetConfig.cols > targetConfig.rows
						? targetConfig.rows
						: targetConfig.cols;

				if (
					boardRef.current.rows !== expectedRows ||
					boardRef.current.cols !== expectedCols ||
					Boolean(boardRef.current.wrapGrid) !== effectiveWrap
				) {
					setDifficulty(targetDiff);
					const newPuzzle = generateNetPuzzle(targetDiff, Math.random, effectiveWrap, orientation);
					setBoard(newPuzzle);
					currentPoweredCountRef.current = validateBoard(newPuzzle).poweredCount;
				}
				if (isExplicitNew) {
					void clearActiveGame();
				}
				void saveLastConfig({ difficulty: targetDiff });
				setIsLoaded(true);
			}
		}

		void initSession();
		return () => {
			isMounted = false;
		};
	}, [initialDifficulty]);

	// Timer ticker
	useEffect(() => {
		if (!isLoaded || isPaused || isComplete) return;
		const timer = window.setInterval(() => {
			setElapsedSeconds((prev) => prev + 1);
		}, 1000);
		return () => window.clearInterval(timer);
	}, [isLoaded, isPaused, isComplete]);

	// Auto-save active game snapshot
	useEffect(() => {
		if (!isLoaded || isComplete) return;

		const snapshot: GameSnapshot = {
			difficulty,
			rows: board.rows,
			cols: board.cols,
			rootRow: board.rootRow,
			rootCol: board.rootCol,
			wrapGrid: Boolean(board.wrapGrid),
			cells: board.grid.flatMap((row) =>
				row.map((cell) => ({
					row: cell.row,
					col: cell.col,
					solutionMask: cell.solutionMask,
					currentMask: cell.currentMask,
					rotation: cell.rotation,
					isLocked: cell.isLocked,
				})),
			),
			movesCount,
			elapsedTimeSeconds: elapsedSeconds,
			undoUsed: undoUsedRef.current,
			isSolved: false,
			timestamp: Date.now(),
		};

		void saveActiveGame(snapshot);
	}, [isLoaded, isComplete, board, difficulty, movesCount, elapsedSeconds]);

	// Win detection and telemetry
	const checkWinCondition = useCallback(
		async (nextBoard: Board, nextMoves: number) => {
			const validation = validateBoard(nextBoard);
			if (validation.poweredCount === 1 && validation.totalCells > 1) {
				totalBlackoutAchievedRef.current = true;
			}

			const prevPowered = currentPoweredCountRef.current;
			currentPoweredCountRef.current = validation.poweredCount;

			if (validation.isSolved && !hasRecordedWinRef.current) {
				hasRecordedWinRef.current = true;
				setIsComplete(true);
				setIsVictoryOpen(true);
				void clearActiveGame();

				if (formatSolvedAnnouncement) {
					setLiveAnnouncement(formatSolvedAnnouncement());
				}

				const connectedTerminals = validation.poweredCount - prevPowered;
				const suddenSurgeAchieved =
					validation.totalCells > 0 && connectedTerminals / validation.totalCells >= 0.35;

				try {
					const completion = await recordPuzzleCompletion(difficulty, elapsedSeconds, nextMoves);
					setIsNewBestTime(completion.isNewBestTime);
				} catch {
					// Non-fatal stats error
				}

				try {
					await recordGameResult(
						{
							gameId: 'net',
							won: true,
							playTimeSeconds: elapsedSeconds,
							levelKey: difficulty,
							roundContext: {
								difficulty,
								movesCount: nextMoves,
								undoUsed: undoUsedRef.current,
								noExcessiveRotations: noExcessiveRotationsRef.current,
								spinningWheelsTriggered: spinningWheelsTriggeredRef.current,
								totalBlackoutAchieved: totalBlackoutAchievedRef.current,
								suddenSurgeAchieved,
							},
						},
						{ definitions: NET_MEDAL_DEFINITIONS },
					);
				} catch (error) {
					console.warn('[@arcade/net] Failed to record victory medals result:', error);
				}
			} else if (formatLiveStatus) {
				setLiveAnnouncement(formatLiveStatus(validation.poweredCount, validation.totalCells, nextMoves));
			}
		},
		[difficulty, elapsedSeconds, formatLiveStatus, formatSolvedAnnouncement],
	);

	const handleRotateCW = useCallback(
		(r: number, c: number) => {
			if (isComplete || isPaused) return;
			const currentCell = board.grid[r][c];
			if (currentCell.isLocked) return;

			const tileKey = `${r},${c}`;
			const newRotCount = (tileRotationsRef.current.get(tileKey) ?? 0) + 1;
			tileRotationsRef.current.set(tileKey, newRotCount);
			if (newRotCount > 3) {
				noExcessiveRotationsRef.current = false;
			}

			if (consecutiveTileRef.current === tileKey) {
				consecutiveCountRef.current += 1;
			} else {
				consecutiveTileRef.current = tileKey;
				consecutiveCountRef.current = 1;
			}
			if (consecutiveCountRef.current >= 12) {
				spinningWheelsTriggeredRef.current = true;
			}

			const newMask = rotateCW(currentCell.currentMask);
			const newRot = currentCell.rotation + 90;
			playTap();
			triggerHaptic('light');

			const move: Move = {
				row: r,
				col: c,
				previousMask: currentCell.currentMask,
				newMask,
				previousRotation: currentCell.rotation,
				newRotation: newRot,
			};

			setHistory((prev) => pushMove(prev, move));

			const newGrid = board.grid.map((rowCells, rowIdx) =>
				rowCells.map((cell, colIdx) => {
					if (rowIdx === r && colIdx === c) {
						return { ...cell, currentMask: newMask, rotation: newRot };
					}
					return cell;
				}),
			);

			const updatedBoard = updateBoardPoweredState({ ...board, grid: newGrid });
			const nextMoves = movesCount + 1;
			setBoard(updatedBoard);
			setMovesCount(nextMoves);

			void checkWinCondition(updatedBoard, nextMoves);
		},
		[board, checkWinCondition, isComplete, isPaused, movesCount],
	);

	const handleRotateCCW = useCallback(
		(r: number, c: number) => {
			if (isComplete || isPaused) return;
			const currentCell = board.grid[r][c];
			if (currentCell.isLocked) return;

			const tileKey = `${r},${c}`;
			const newRotCount = (tileRotationsRef.current.get(tileKey) ?? 0) + 1;
			tileRotationsRef.current.set(tileKey, newRotCount);
			if (newRotCount > 3) {
				noExcessiveRotationsRef.current = false;
			}

			if (consecutiveTileRef.current === tileKey) {
				consecutiveCountRef.current += 1;
			} else {
				consecutiveTileRef.current = tileKey;
				consecutiveCountRef.current = 1;
			}
			if (consecutiveCountRef.current >= 12) {
				spinningWheelsTriggeredRef.current = true;
			}

			const newMask = rotateCCW(currentCell.currentMask);
			const newRot = currentCell.rotation - 90;
			playTap();
			triggerHaptic('light');

			const move: Move = {
				row: r,
				col: c,
				previousMask: currentCell.currentMask,
				newMask,
				previousRotation: currentCell.rotation,
				newRotation: newRot,
			};

			setHistory((prev) => pushMove(prev, move));

			const newGrid = board.grid.map((rowCells, rowIdx) =>
				rowCells.map((cell, colIdx) => {
					if (rowIdx === r && colIdx === c) {
						return { ...cell, currentMask: newMask, rotation: newRot };
					}
					return cell;
				}),
			);

			const updatedBoard = updateBoardPoweredState({ ...board, grid: newGrid });
			const nextMoves = movesCount + 1;
			setBoard(updatedBoard);
			setMovesCount(nextMoves);

			void checkWinCondition(updatedBoard, nextMoves);
		},
		[board, checkWinCondition, isComplete, isPaused, movesCount],
	);

	const handleToggleLock = useCallback(
		(r: number, c: number) => {
			if (isComplete || isPaused) return;
			const newGrid = board.grid.map((rowCells, rowIdx) =>
				rowCells.map((cell, colIdx) => {
					if (rowIdx === r && colIdx === c) {
						return { ...cell, isLocked: !cell.isLocked };
					}
					return cell;
				}),
			);
			setBoard({ ...board, grid: newGrid });
		},
		[board, isComplete, isPaused],
	);

	const handleUndo = useCallback(() => {
		if (isComplete || isPaused || !checkCanUndo(history)) return;
		undoUsedRef.current = true;
		const { nextHistory, move } = undoMove(history);
		if (!move) return;

		setHistory(nextHistory);
		const newGrid = board.grid.map((rowCells, r) =>
			rowCells.map((cell, c) => {
				if (r === move.row && c === move.col) {
					return {
						...cell,
						currentMask: move.previousMask,
						rotation: move.previousRotation,
					};
				}
				return cell;
			}),
		);

		const updatedBoard = updateBoardPoweredState({ ...board, grid: newGrid });
		setBoard(updatedBoard);
		const validation = validateBoard(updatedBoard);
		if (validation.poweredCount === 1 && validation.totalCells > 1) {
			totalBlackoutAchievedRef.current = true;
		}
		currentPoweredCountRef.current = validation.poweredCount;
	}, [board, history, isComplete, isPaused]);

	const handleRedo = useCallback(() => {
		if (isComplete || isPaused || !checkCanRedo(history)) return;
		const { nextHistory, move } = redoMove(history);
		if (!move) return;

		setHistory(nextHistory);
		const newGrid = board.grid.map((rowCells, r) =>
			rowCells.map((cell, c) => {
				if (r === move.row && c === move.col) {
					return {
						...cell,
						currentMask: move.newMask,
						rotation: move.newRotation,
					};
				}
				return cell;
			}),
		);

		const updatedBoard = updateBoardPoweredState({ ...board, grid: newGrid });
		setBoard(updatedBoard);
		const validation = validateBoard(updatedBoard);
		if (validation.poweredCount === 1 && validation.totalCells > 1) {
			totalBlackoutAchievedRef.current = true;
		}
		currentPoweredCountRef.current = validation.poweredCount;
	}, [board, history, isComplete, isPaused]);

	const resetPuzzleState = useCallback((newPuzzle: Board) => {
		setBoard(newPuzzle);
		setHistory(createHistory());
		setMovesCount(0);
		setElapsedSeconds(0);
		setIsComplete(false);
		setIsVictoryOpen(false);
		hasRecordedWinRef.current = false;
		undoUsedRef.current = false;
		tileRotationsRef.current.clear();
		noExcessiveRotationsRef.current = true;
		consecutiveTileRef.current = null;
		consecutiveCountRef.current = 0;
		spinningWheelsTriggeredRef.current = false;
		totalBlackoutAchievedRef.current = false;
		currentPoweredCountRef.current = validateBoard(newPuzzle).poweredCount;
	}, []);

	const handleReset = useCallback(() => {
		const wrap = Boolean(boardRef.current.wrapGrid);
		const newPuzzle = generateNetPuzzle(difficulty, Math.random, wrap, getViewportOrientation());
		resetPuzzleState(newPuzzle);
	}, [difficulty, resetPuzzleState]);

	const handleNewPuzzle = useCallback(
		(nextDiff?: Difficulty) => {
			const targetDiff = nextDiff ?? difficulty;
			if (nextDiff) {
				setDifficulty(nextDiff);
			}
			const wrap = wrapOverrideRef.current ?? settings.wrapGrid;
			const newPuzzle = generateNetPuzzle(targetDiff, Math.random, wrap, getViewportOrientation());
			resetPuzzleState(newPuzzle);
		},
		[difficulty, resetPuzzleState, settings.wrapGrid],
	);

	const handleTogglePause = useCallback(() => {
		setIsPaused((prev) => !prev);
	}, []);

	const handleUpdateSettings = useCallback(
		(newSettings: NetSettings) => {
			const wrapChanged = newSettings.wrapGrid !== settings.wrapGrid;
			setSettings(newSettings);
			void saveSettings(newSettings);

			if (wrapChanged) {
				wrapOverrideRef.current = null;
				const newPuzzle = generateNetPuzzle(
					difficulty,
					Math.random,
					newSettings.wrapGrid,
					getViewportOrientation(),
				);
				resetPuzzleState(newPuzzle);
			}
		},
		[difficulty, resetPuzzleState, settings.wrapGrid],
	);

	return {
		board,
		difficulty,
		validation: validateBoard(board),
		movesCount,
		elapsedSeconds,
		isPaused,
		isComplete,
		isNewBestTime,
		canUndo: checkCanUndo(history),
		canRedo: checkCanRedo(history),
		isRulesOpen,
		isSettingsOpen,
		isVictoryOpen,
		liveAnnouncement,
		settings,
		handleRotateCW,
		handleRotateCCW,
		handleToggleLock,
		handleUndo,
		handleRedo,
		handleReset,
		handleNewPuzzle,
		handleTogglePause,
		handleUpdateSettings,
		openRules: () => setIsRulesOpen(true),
		closeRules: () => setIsRulesOpen(false),
		openSettings: () => setIsSettingsOpen(true),
		closeSettings: () => setIsSettingsOpen(false),
		closeVictory: () => setIsVictoryOpen(false),
	};
}
