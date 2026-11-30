import { playDrop, playPickup, playRegression, triggerHaptic } from '@arcade/lib-audio';
import { recordGameResult } from '@arcade/lib-medals';
import { recordGameStats } from '@arcade/lib-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { UNTANGLE_MEDAL_DEFINITIONS } from '../../config/medals.js';
import { UNTANGLE_SETTINGS_CONFIG } from '../../config/settings.ts';
import { findIntersections } from '../../engine/geometry.ts';
import { generatePlanarGraph, moveVertex } from '../../engine/graph-generator.ts';
import { canRedo, canUndo, createInitialHistory, pushHistory, redoHistory, undoHistory } from '../../engine/history.ts';
import {
	clearActiveGame,
	loadActiveGame,
	loadSettings,
	recordPuzzleCompletion,
	saveActiveGame,
	saveLastConfig,
	saveSettings,
} from '../../engine/storage.ts';
import {
	type BoardState,
	DEFAULT_UNTANGLE_SETTINGS,
	DIFFICULTY_LEVELS,
	type DifficultyLevel,
	type Edge,
	type HistoryState,
	type IntersectionSummary,
	type UntangleSettings,
	type Vertex,
} from '../../engine/types.ts';

export {
	type BoardState,
	DEFAULT_UNTANGLE_SETTINGS,
	DIFFICULTY_LEVELS,
	type DifficultyLevel,
	type Edge,
	type IntersectionSummary,
	UNTANGLE_SETTINGS_CONFIG,
	type UntangleSettings,
	type Vertex,
};

function parseSeedNumber(seedInput?: string | number): number | undefined {
	if (typeof seedInput === 'number' && Number.isFinite(seedInput)) {
		return seedInput >>> 0;
	}
	if (typeof seedInput === 'string' && seedInput.trim().length > 0) {
		const trimmed = seedInput.trim();
		const numeric = Number(trimmed);
		if (!Number.isNaN(numeric) && Number.isFinite(numeric)) {
			return numeric >>> 0;
		}
		let hash = 2166136261 >>> 0;
		for (let i = 0; i < trimmed.length; i += 1) {
			hash ^= trimmed.charCodeAt(i);
			hash = Math.imul(hash, 16777619);
		}
		return hash >>> 0 || 1;
	}
	return undefined;
}

function resolveInitialParams(
	defaultDifficulty: DifficultyLevel,
	defaultSeed?: string | number,
): {
	difficulty: DifficultyLevel;
	seed?: number;
	dualLayer?: boolean;
	pinnedVertices?: boolean;
	forceNew: boolean;
	forceResume: boolean;
} {
	let difficulty: DifficultyLevel = defaultDifficulty;
	let seed: number | undefined = parseSeedNumber(defaultSeed);
	let dualLayer: boolean | undefined;
	let pinnedVertices: boolean | undefined;
	let forceNew = false;
	let forceResume = false;

	if (typeof window !== 'undefined') {
		const params = new URLSearchParams(window.location.search);
		const queryDiff = params.get('difficulty') as DifficultyLevel | null;
		const querySeed = params.get('seed');

		if (queryDiff && DIFFICULTY_LEVELS.includes(queryDiff)) {
			difficulty = queryDiff;
		}
		if (querySeed && querySeed.trim().length > 0) {
			seed = parseSeedNumber(querySeed);
		}
		if (params.get('mode') === 'dualLayer' || params.get('dualLayer') === 'true') {
			dualLayer = true;
		} else if (params.get('mode') === 'classic') {
			dualLayer = false;
		}
		if (params.get('pinned') === 'true') {
			pinnedVertices = true;
		} else if (params.get('pinned') === 'false') {
			pinnedVertices = false;
		}
		if (params.get('new') === 'true') {
			forceNew = true;
		}
		if (params.get('resume') === 'true') {
			forceResume = true;
		}
	}

	return { difficulty, seed, dualLayer, pinnedVertices, forceNew, forceResume };
}

export interface UseUntangleGameOptions {
	initialDifficulty?: DifficultyLevel;
	initialSeed?: string | number;
	formatLiveCrossings?: (count: number, moves: number) => string;
	formatSolvedAnnouncement?: () => string;
}

export function useUntangleGame({
	initialDifficulty = 'easy',
	initialSeed,
	formatLiveCrossings,
	formatSolvedAnnouncement,
}: UseUntangleGameOptions = {}) {
	const initialParams = useMemo(
		() => resolveInitialParams(initialDifficulty, initialSeed),
		[initialDifficulty, initialSeed],
	);

	const initialGeneratedBoard = useMemo(
		() =>
			generatePlanarGraph(initialParams.difficulty, initialParams.seed, {
				dualLayer: initialParams.dualLayer,
				pinnedVertices: initialParams.pinnedVertices,
			}),
		[initialParams.difficulty, initialParams.seed, initialParams.dualLayer, initialParams.pinnedVertices],
	);

	const [history, setHistory] = useState<HistoryState>(() => createInitialHistory(initialGeneratedBoard));
	const [selectedVertexId, setSelectedVertexId] = useState<string | null>(null);
	const [draggingVertexId, setDraggingVertexId] = useState<string | null>(null);
	const [elapsedSeconds, setElapsedSeconds] = useState(0);
	const [isPaused, setIsPaused] = useState(false);
	const [isComplete, setIsComplete] = useState(false);
	const [isVictoryOpen, setIsVictoryOpen] = useState(false);
	const [isRulesOpen, setIsRulesOpen] = useState(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [isNewBestTime, setIsNewBestTime] = useState(false);
	const [undoUsed, setUndoUsed] = useState(false);
	const [settings, setSettings] = useState<UntangleSettings>(DEFAULT_UNTANGLE_SETTINGS);
	const [liveAnnouncement, setLiveAnnouncement] = useState('');
	const [isLoaded, setIsLoaded] = useState(false);

	const initialBoardRef = useRef<BoardState>(initialGeneratedBoard);
	const dragStartBoardRef = useRef<BoardState | null>(null);
	const historyRef = useRef<HistoryState>(history);
	historyRef.current = history;

	const elapsedRef = useRef(elapsedSeconds);
	elapsedRef.current = elapsedSeconds;

	const settingsRef = useRef(settings);
	settingsRef.current = settings;

	const undoUsedRef = useRef(undoUsed);
	undoUsedRef.current = undoUsed;

	const hasRecordedWinRef = useRef(false);
	const maxCrossingsReducedInSingleMoveRef = useRef(0);
	const initialCrossingsRef = useRef(0);
	const reachedDoubleInitialCrossingsRef = useRef(false);
	const onlyDecreasingMovesRef = useRef(true);
	const previousCrossingsRef = useRef(0);

	const board = history.present;
	const isDualLayer = Boolean(board.dualLayer);

	const intersectionSummary = useMemo(
		() => findIntersections(board.vertices, board.edges, false, isDualLayer),
		[board.vertices, board.edges, isDualLayer],
	);

	const intersectingEdgeKeys = useMemo(() => {
		const keys = new Set<string>();
		for (const index of intersectionSummary.intersectingEdgeIndices) {
			keys.add(String(index));
			const edge = board.edges[index];
			if (edge) {
				const [u, v] = edge;
				keys.add(`${u}-${v}`);
				keys.add(`${v}-${u}`);
			}
		}
		return keys;
	}, [board.edges, intersectionSummary.intersectingEdgeIndices]);

	const updateAnnouncement = useCallback(
		(crossings: number, moves: number, solved: boolean) => {
			if (solved) {
				setLiveAnnouncement(formatSolvedAnnouncement ? formatSolvedAnnouncement() : '');
			} else {
				setLiveAnnouncement(formatLiveCrossings ? formatLiveCrossings(crossings, moves) : '');
			}
		},
		[formatLiveCrossings, formatSolvedAnnouncement],
	);

	const handleWinIfSolved = useCallback(
		async (nextBoard: BoardState, summary: IntersectionSummary) => {
			if (!summary.isSolved || hasRecordedWinRef.current) {
				return;
			}
			hasRecordedWinRef.current = true;
			setIsComplete(true);
			setIsVictoryOpen(true);
			updateAnnouncement(0, nextBoard.moveCount, true);

			const playTimeSeconds = elapsedRef.current;

			try {
				const completion = await recordPuzzleCompletion(
					nextBoard.difficulty,
					playTimeSeconds,
					nextBoard.moveCount,
				);
				setIsNewBestTime(completion.isNewBestTime);
				await clearActiveGame();
			} catch {
				// Ignore storage failures in restricted environments
			}

			try {
				await recordGameStats({
					gameId: 'untangle',
					won: true,
					playTimeSeconds,
					bucketKey: nextBoard.difficulty,
				});
			} catch {
				// Non-fatal stats error
			}

			try {
				await recordGameResult(
					{
						gameId: 'untangle',
						won: true,
						playTimeSeconds,
						levelKey: nextBoard.difficulty,
						roundContext: {
							difficulty: nextBoard.difficulty,
							undoUsed: undoUsedRef.current,
							maxCrossingsReducedInSingleMove: maxCrossingsReducedInSingleMoveRef.current,
							reachedDoubleInitialCrossings: reachedDoubleInitialCrossingsRef.current,
							onlyDecreasingMoves: onlyDecreasingMovesRef.current,
							vertexCount: nextBoard.vertices.length,
							movesCount: nextBoard.moveCount,
						},
					},
					{ definitions: UNTANGLE_MEDAL_DEFINITIONS },
				);
			} catch (error) {
				console.warn('[@arcade/untangle] Failed to record victory medals result:', error);
			}
		},
		[updateAnnouncement],
	);

	useEffect(() => {
		let mounted = true;
		async function init() {
			try {
				const [savedSettings, savedGame] = await Promise.all([loadSettings(), loadActiveGame()]);

				if (!mounted) return;

				const resolvedDualLayerSetting = Boolean(
					savedSettings?.dualLayer ?? savedSettings?.boardMode === 'dualLayer',
				);
				const resolvedPinnedSetting = Boolean(savedSettings?.pinnedVertices);

				if (savedSettings) {
					const normalizedSettings: UntangleSettings = {
						...DEFAULT_UNTANGLE_SETTINGS,
						...savedSettings,
						dualLayer: resolvedDualLayerSetting,
						pinnedVertices: resolvedPinnedSetting,
					};
					settingsRef.current = normalizedSettings;
					setSettings(normalizedSettings);
				}

				const {
					difficulty,
					seed,
					dualLayer: paramDualLayer,
					pinnedVertices: paramPinnedVertices,
					forceNew,
					forceResume,
				} = resolveInitialParams(initialDifficulty, initialSeed);

				const dualLayer = paramDualLayer ?? resolvedDualLayerSetting;
				const pinnedVertices = paramPinnedVertices ?? resolvedPinnedSetting;

				const canRestoreSaved =
					!forceNew &&
					savedGame &&
					savedGame.board &&
					(forceResume ||
						(savedGame.board.difficulty === difficulty &&
							Boolean(savedGame.board.dualLayer) === dualLayer &&
							Boolean(savedGame.board.pinnedVertices) === pinnedVertices &&
							(seed === undefined || savedGame.board.seed === seed)));

				if (canRestoreSaved && savedGame) {
					const past = savedGame.historyPast ?? [];
					const future = savedGame.historyFuture ?? [];
					const baseBoard = past[0] ?? savedGame.board;
					initialBoardRef.current = {
						...baseBoard,
						moveCount: 0,
					};
					const restoredHistory: HistoryState = {
						past,
						present: savedGame.board,
						future,
					};
					historyRef.current = restoredHistory;
					setHistory(restoredHistory);
					setElapsedSeconds(savedGame.elapsedSeconds ?? 0);
					setUndoUsed(Boolean(savedGame.undoUsed));
					undoUsedRef.current = Boolean(savedGame.undoUsed);
					setIsPaused(Boolean(forceResume));
					hasRecordedWinRef.current = false;
					const savedDual = Boolean(savedGame.board.dualLayer);
					const initSummary = findIntersections(baseBoard.vertices, baseBoard.edges, false, savedDual);
					const currentSummary = findIntersections(
						savedGame.board.vertices,
						savedGame.board.edges,
						false,
						savedDual,
					);
					initialCrossingsRef.current = initSummary.intersectionCount;
					previousCrossingsRef.current = currentSummary.intersectionCount;
					maxCrossingsReducedInSingleMoveRef.current = 0;
					reachedDoubleInitialCrossingsRef.current = false;
					onlyDecreasingMovesRef.current = true;
				} else {
					const freshBoard = generatePlanarGraph(difficulty, seed, { dualLayer, pinnedVertices });
					initialBoardRef.current = freshBoard;
					const freshHistory = createInitialHistory(freshBoard);
					historyRef.current = freshHistory;
					setHistory(freshHistory);
					setElapsedSeconds(0);
					setUndoUsed(false);
					undoUsedRef.current = false;
					setIsPaused(false);
					hasRecordedWinRef.current = false;
					const freshSummary = findIntersections(
						freshBoard.vertices,
						freshBoard.edges,
						false,
						Boolean(freshBoard.dualLayer),
					);
					initialCrossingsRef.current = freshSummary.intersectionCount;
					previousCrossingsRef.current = freshSummary.intersectionCount;
					maxCrossingsReducedInSingleMoveRef.current = 0;
					reachedDoubleInitialCrossingsRef.current = false;
					onlyDecreasingMovesRef.current = true;
				}
				const activeBoard = canRestoreSaved && savedGame ? savedGame.board : null;
				void saveLastConfig({
					difficulty: activeBoard ? activeBoard.difficulty : difficulty,
					dualLayer: activeBoard ? Boolean(activeBoard.dualLayer) : dualLayer,
					pinnedVertices: activeBoard ? Boolean(activeBoard.pinnedVertices) : pinnedVertices,
				});
			} catch {
				// Fallback to initial board
			} finally {
				if (mounted) {
					setIsLoaded(true);
				}
			}
		}
		void init();
		return () => {
			mounted = false;
		};
	}, [initialDifficulty, initialSeed]);

	useEffect(() => {
		if (!isLoaded || isPaused || isComplete) {
			return;
		}
		const intervalId = window.setInterval(() => {
			setElapsedSeconds((prev) => prev + 1);
		}, 1000);

		return () => window.clearInterval(intervalId);
	}, [isLoaded, isPaused, isComplete]);

	useEffect(() => {
		if (!isLoaded || isComplete) return;
		void saveActiveGame({
			board: history.present,
			historyPast: history.past,
			historyFuture: history.future,
			elapsedSeconds,
			undoUsed,
			updatedAt: Date.now(),
		});
	}, [isLoaded, isComplete, history, elapsedSeconds, undoUsed]);

	const handleSelectVertex = useCallback((vertexId: string | null) => {
		setSelectedVertexId(vertexId);
	}, []);

	const handleDragStart = useCallback((vertexId: string) => {
		if (hasRecordedWinRef.current) return;
		const vertex = historyRef.current.present.vertices.find((v) => v.id === vertexId);
		if (vertex?.pinned) return;
		dragStartBoardRef.current = historyRef.current.present;
		setDraggingVertexId(vertexId);
		setSelectedVertexId(vertexId);
		playPickup();
		triggerHaptic('light');
	}, []);

	const handleDragMove = useCallback((vertexId: string, x: number, y: number) => {
		if (hasRecordedWinRef.current) return;
		setHistory((prev) => {
			const moved = moveVertex(prev.present, vertexId, x, y, false);
			if (moved === prev.present) {
				return prev;
			}
			const next = { ...prev, present: moved };
			historyRef.current = next;
			return next;
		});
	}, []);

	const handleDragEnd = useCallback(
		(vertexId: string, x: number, y: number) => {
			setDraggingVertexId(null);
			if (hasRecordedWinRef.current) return;

			const currentHistory = historyRef.current;
			const baseBoard = dragStartBoardRef.current ?? currentHistory.present;
			dragStartBoardRef.current = null;

			const startVertex = baseBoard.vertices.find((v) => v.id === vertexId);
			const nextBoardWithMove = moveVertex(baseBoard, vertexId, x, y, true);
			const endVertex = nextBoardWithMove.vertices.find((v) => v.id === vertexId);

			const moved =
				!startVertex ||
				!endVertex ||
				Math.hypot(endVertex.x - startVertex.x, endVertex.y - startVertex.y) > 0.0005;

			if (!moved) {
				const restored = { ...currentHistory, present: baseBoard };
				historyRef.current = restored;
				setHistory(restored);
				return;
			}

			const nextHistory = pushHistory({ ...currentHistory, present: baseBoard }, nextBoardWithMove);
			historyRef.current = nextHistory;
			setHistory(nextHistory);
			playDrop();
			triggerHaptic('light');

			const dualLayer = Boolean(nextBoardWithMove.dualLayer);
			const prevCrossings = findIntersections(
				baseBoard.vertices,
				baseBoard.edges,
				false,
				dualLayer,
			).intersectionCount;
			const summary = findIntersections(nextBoardWithMove.vertices, nextBoardWithMove.edges, false, dualLayer);
			const diff = prevCrossings - summary.intersectionCount;
			if (diff > maxCrossingsReducedInSingleMoveRef.current) {
				maxCrossingsReducedInSingleMoveRef.current = diff;
			}
			if (initialCrossingsRef.current > 0 && summary.intersectionCount >= 2 * initialCrossingsRef.current) {
				reachedDoubleInitialCrossingsRef.current = true;
			}
			if (summary.intersectionCount >= prevCrossings) {
				onlyDecreasingMovesRef.current = false;
			}
			previousCrossingsRef.current = summary.intersectionCount;

			updateAnnouncement(summary.intersectionCount, nextBoardWithMove.moveCount, summary.isSolved);
			if (summary.isSolved) {
				void handleWinIfSolved(nextBoardWithMove, summary);
			}
		},
		[handleWinIfSolved, updateAnnouncement],
	);

	const handleKeyNudge = useCallback(
		(vertexId: string, dx: number, dy: number) => {
			if (hasRecordedWinRef.current) return;
			const currentHistory = historyRef.current;
			const currentBoard = currentHistory.present;
			const target = currentBoard.vertices.find((v) => v.id === vertexId);
			if (!target) return;

			const nextBoard = moveVertex(currentBoard, vertexId, target.x + dx, target.y + dy, true);
			const updatedTarget = nextBoard.vertices.find((v) => v.id === vertexId);
			if (!updatedTarget || (updatedTarget.x === target.x && updatedTarget.y === target.y)) {
				return;
			}

			const nextHistory = pushHistory(currentHistory, nextBoard);
			historyRef.current = nextHistory;
			setHistory(nextHistory);

			const dualLayer = Boolean(nextBoard.dualLayer);
			const prevCrossings = findIntersections(
				currentBoard.vertices,
				currentBoard.edges,
				false,
				dualLayer,
			).intersectionCount;
			const summary = findIntersections(nextBoard.vertices, nextBoard.edges, false, dualLayer);
			const diff = prevCrossings - summary.intersectionCount;
			if (diff > maxCrossingsReducedInSingleMoveRef.current) {
				maxCrossingsReducedInSingleMoveRef.current = diff;
			}
			if (initialCrossingsRef.current > 0 && summary.intersectionCount >= 2 * initialCrossingsRef.current) {
				reachedDoubleInitialCrossingsRef.current = true;
			}
			if (summary.intersectionCount >= prevCrossings) {
				onlyDecreasingMovesRef.current = false;
			}
			previousCrossingsRef.current = summary.intersectionCount;

			updateAnnouncement(summary.intersectionCount, nextBoard.moveCount, summary.isSolved);
			if (summary.isSolved) {
				void handleWinIfSolved(nextBoard, summary);
			}
		},
		[handleWinIfSolved, updateAnnouncement],
	);

	const handleUndo = useCallback(() => {
		const currentHistory = historyRef.current;
		if (!canUndo(currentHistory) || isComplete) return;

		playRegression();
		triggerHaptic('light');

		const nextHistory = undoHistory(currentHistory);
		historyRef.current = nextHistory;
		setHistory(nextHistory);
		setUndoUsed(true);
		undoUsedRef.current = true;
		onlyDecreasingMovesRef.current = false;

		const summary = findIntersections(
			nextHistory.present.vertices,
			nextHistory.present.edges,
			false,
			Boolean(nextHistory.present.dualLayer),
		);
		previousCrossingsRef.current = summary.intersectionCount;
		updateAnnouncement(summary.intersectionCount, nextHistory.present.moveCount, summary.isSolved);
	}, [isComplete, updateAnnouncement]);

	const handleRedo = useCallback(() => {
		const currentHistory = historyRef.current;
		if (!canRedo(currentHistory) || isComplete) return;

		playDrop();
		triggerHaptic('light');

		const nextHistory = redoHistory(currentHistory);
		historyRef.current = nextHistory;
		setHistory(nextHistory);
		onlyDecreasingMovesRef.current = false;

		const summary = findIntersections(
			nextHistory.present.vertices,
			nextHistory.present.edges,
			false,
			Boolean(nextHistory.present.dualLayer),
		);
		previousCrossingsRef.current = summary.intersectionCount;
		updateAnnouncement(summary.intersectionCount, nextHistory.present.moveCount, summary.isSolved);
	}, [isComplete, updateAnnouncement]);

	const handleReset = useCallback(() => {
		const initialBoard: BoardState = {
			...initialBoardRef.current,
			moveCount: 0,
		};
		hasRecordedWinRef.current = false;
		const resetHistoryState = createInitialHistory(initialBoard);
		historyRef.current = resetHistoryState;
		setHistory(resetHistoryState);
		setIsComplete(false);
		setIsVictoryOpen(false);
		setSelectedVertexId(null);
		setDraggingVertexId(null);

		const summary = findIntersections(
			initialBoard.vertices,
			initialBoard.edges,
			false,
			Boolean(initialBoard.dualLayer),
		);
		initialCrossingsRef.current = summary.intersectionCount;
		previousCrossingsRef.current = summary.intersectionCount;
		maxCrossingsReducedInSingleMoveRef.current = 0;
		reachedDoubleInitialCrossingsRef.current = false;
		onlyDecreasingMovesRef.current = true;
		updateAnnouncement(summary.intersectionCount, 0, false);
	}, [updateAnnouncement]);

	const handleNewPuzzle = useCallback(
		(
			nextDifficulty?: DifficultyLevel,
			nextSeed?: string | number,
			overrideOptions?: { dualLayer?: boolean; pinnedVertices?: boolean },
		) => {
			const currentBoard = historyRef.current.present;
			const diff = nextDifficulty ?? currentBoard.difficulty;
			const dualLayer = overrideOptions?.dualLayer ?? settingsRef.current.dualLayer;
			const pinnedVertices = overrideOptions?.pinnedVertices ?? settingsRef.current.pinnedVertices;
			const freshBoard = generatePlanarGraph(diff, parseSeedNumber(nextSeed), {
				dualLayer,
				pinnedVertices,
			});
			initialBoardRef.current = freshBoard;
			hasRecordedWinRef.current = false;
			const freshHistory = createInitialHistory(freshBoard);
			historyRef.current = freshHistory;
			setHistory(freshHistory);
			setElapsedSeconds(0);
			setUndoUsed(false);
			undoUsedRef.current = false;
			setIsComplete(false);
			setIsVictoryOpen(false);
			setIsNewBestTime(false);
			setIsPaused(false);
			setSelectedVertexId(null);
			setDraggingVertexId(null);

			const summary = findIntersections(
				freshBoard.vertices,
				freshBoard.edges,
				false,
				Boolean(freshBoard.dualLayer),
			);
			initialCrossingsRef.current = summary.intersectionCount;
			previousCrossingsRef.current = summary.intersectionCount;
			maxCrossingsReducedInSingleMoveRef.current = 0;
			reachedDoubleInitialCrossingsRef.current = false;
			onlyDecreasingMovesRef.current = true;
			updateAnnouncement(summary.intersectionCount, 0, false);
		},
		[updateAnnouncement],
	);

	const handleTogglePause = useCallback(() => {
		setIsPaused((prev) => !prev);
	}, []);

	const handleUpdateSettings = useCallback(
		(updated: Record<string, unknown>) => {
			const prev = settingsRef.current;
			const dualLayer = typeof updated.dualLayer === 'boolean' ? updated.dualLayer : prev.dualLayer;
			const pinnedVertices =
				typeof updated.pinnedVertices === 'boolean' ? updated.pinnedVertices : prev.pinnedVertices;
			const highlightIntersectingEdges =
				typeof updated.highlightIntersectingEdges === 'boolean'
					? updated.highlightIntersectingEdges
					: prev.highlightIntersectingEdges;
			const showCrossingCounter =
				typeof updated.showCrossingCounter === 'boolean'
					? updated.showCrossingCounter
					: prev.showCrossingCounter;

			const next: UntangleSettings = {
				...prev,
				...updated,
				dualLayer,
				pinnedVertices,
				highlightIntersectingEdges,
				showCrossingCounter,
			};
			settingsRef.current = next;
			setSettings(next);
			void saveSettings(next);

			const currentBoard = historyRef.current.present;
			if (
				Boolean(currentBoard.dualLayer) !== dualLayer ||
				Boolean(currentBoard.pinnedVertices) !== pinnedVertices
			) {
				handleNewPuzzle(currentBoard.difficulty, undefined, {
					dualLayer,
					pinnedVertices,
				});
			}
		},
		[handleNewPuzzle],
	);

	return {
		board,
		history,
		intersectionSummary,
		intersectingEdgeKeys,
		selectedVertexId,
		draggingVertexId,
		elapsedSeconds,
		isPaused,
		isComplete,
		isVictoryOpen,
		isRulesOpen,
		isSettingsOpen,
		isNewBestTime,
		undoUsed,
		canUndo: canUndo(history) && !isComplete,
		canRedo: canRedo(history) && !isComplete,
		settings,
		liveAnnouncement,
		isLoaded,
		handleSelectVertex,
		handleDragStart,
		handleDragMove,
		handleDragEnd,
		handleKeyNudge,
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
