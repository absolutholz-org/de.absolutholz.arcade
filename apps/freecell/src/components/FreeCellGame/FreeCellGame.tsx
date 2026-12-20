import {
	initAudioSync,
	playCardFlip,
	playDrop,
	playPickup,
	playProgress,
	playRegression,
	playVictoryFanfare,
	triggerHaptic,
} from '@arcade/lib-audio';
import { FRENCH_SUITS, type FrenchCard, type FrenchSuit } from '@arcade/lib-cards/french';
import { parseDealSeed } from '@arcade/lib-cards/rng';
import { DEFAULT_LANGUAGE } from '@arcade/lib-i18n/constants/languages';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { isSupportedLanguage } from '@arcade/lib-i18n/utils/detection';
import { recordGameResult } from '@arcade/lib-medals';
import { Button } from '@arcade/lib-ui/components/Button';
import { Dialog } from '@arcade/lib-ui/components/Dialog';
import { GameControlButton, GameControlStrip } from '@arcade/lib-ui/components/GameControlStrip';
import { GameHeader } from '@arcade/lib-ui/components/GameHeader';
import { GameRulesDialog } from '@arcade/lib-ui/components/GameRulesDialog';
import { GameSettingsDialog } from '@arcade/lib-ui/components/GameSettingsDialog';
import { GameSettingsPanel } from '@arcade/lib-ui/components/GameSettingsPanel';
import { GameStatusStrip } from '@arcade/lib-ui/components/GameStatusStrip';
import { Icon } from '@arcade/lib-ui/components/Icon';
import { PauseDialog } from '@arcade/lib-ui/components/PauseDialog';
import { VictoryDialog } from '@arcade/lib-ui/components/VictoryDialog';
import { VisuallyHidden } from '@arcade/lib-ui/components/VisuallyHidden';
import { useGameWakeLock } from '@arcade/lib-ui/hooks/useGameWakeLock';
import { GameLayout } from '@arcade/lib-ui/layouts/GameLayout';
import { type JSX, type KeyboardEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FREECELL_MEDAL_DEFINITIONS } from '../../config/medals';
import { FREECELL_SETTINGS_CONFIG } from '../../config/settings';
import { generateDeal } from '../../engine/generator';
import {
	canRedo,
	canUndo,
	createHistory,
	type FreeCellHistoryState,
	pushHistory,
	redoHistory,
	undoHistory,
} from '../../engine/history';
import { findHintMove } from '../../engine/solver';
import {
	abandonForNewDeal,
	clearActiveGame,
	loadActiveGame,
	loadLastConfig,
	loadSettings,
	recordFreeCellRoundStats,
	restartSameDeal,
	saveActiveGame,
	saveLastConfig,
	saveSettings,
	shouldRecordAbandonLoss,
} from '../../engine/storage';
import {
	CASCADE_COUNT,
	DEFAULT_FREECELL_SETTINGS,
	FREECELL_DIFFICULTIES,
	type FreeCellBoardState,
	type FreeCellDifficulty,
	type FreeCellMove,
	type FreeCellSessionSnapshot,
	type FreeCellSettings,
	type FreeCellStatus,
	type MoveSource,
	type MoveTarget,
} from '../../engine/types';
import {
	applyMove,
	applySafeAutoFoundationSweep,
	canPlaceOnFoundation,
	countOccupiedFreeCells,
	findNextAutoCompleteMove,
	getMovableRunStartIndex,
	hasAnyLegalMove,
	isAutoCompleteReady,
	isMovableCascadeSuffix,
	isWon,
	validateMove,
} from '../../engine/validator';
import { type BoardFocusTarget, FreeCellBoard } from './FreeCellBoard';
import * as S from './FreeCellGame.styles';

export interface FreeCellGameProps {
	readonly lang?: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}

function isValidDifficulty(value: string | null): value is FreeCellDifficulty {
	return value !== null && (FREECELL_DIFFICULTIES as readonly string[]).includes(value);
}

function getSourceCardCount(board: FreeCellBoardState, source: MoveSource): number {
	if (source.zone === 'freecell') {
		return board.freeCells[source.index] ? 1 : 0;
	}
	const col = board.cascades[source.index];
	if (!col || source.cardIndex < 0 || source.cardIndex >= col.length) {
		return 0;
	}
	return col.length - source.cardIndex;
}

function getSourceLeadCard(board: FreeCellBoardState, source: MoveSource): FrenchCard | null {
	if (source.zone === 'freecell') {
		return board.freeCells[source.index] ?? null;
	}
	return board.cascades[source.index]?.[source.cardIndex] ?? null;
}

function findSmartMoveForSource(board: FreeCellBoardState, source: MoveSource): FreeCellMove | null {
	const cardCount = getSourceCardCount(board, source);
	if (cardCount <= 0) return null;
	const leadCard = getSourceLeadCard(board, source);
	if (!leadCard) return null;

	// 1. Foundation (single card only)
	if (cardCount === 1 && canPlaceOnFoundation(leadCard, board.foundations)) {
		const move: FreeCellMove = {
			from: source,
			to: { zone: 'foundation', suit: leadCard.suit },
			cardCount: 1,
		};
		if (validateMove(board, move).valid) return move;
	}

	// 2. Non-empty cascade
	for (let col = 0; col < CASCADE_COUNT; col += 1) {
		if (source.zone === 'cascade' && source.index === col) continue;
		if ((board.cascades[col]?.length ?? 0) === 0) continue;
		const move: FreeCellMove = {
			from: source,
			to: { zone: 'cascade', index: col },
			cardCount,
		};
		if (validateMove(board, move).valid) return move;
	}

	// 3. Empty cascade (avoid moving an entire cascade to another empty cascade)
	const isWholeCascade = source.zone === 'cascade' && source.cardIndex === 0;
	if (!isWholeCascade) {
		for (let col = 0; col < CASCADE_COUNT; col += 1) {
			if ((board.cascades[col]?.length ?? 0) !== 0) continue;
			const move: FreeCellMove = {
				from: source,
				to: { zone: 'cascade', index: col },
				cardCount,
			};
			if (validateMove(board, move).valid) return move;
		}
	}

	// 4. Empty free cell (single card from cascade only)
	if (cardCount === 1 && source.zone === 'cascade') {
		const emptyCell = board.freeCells.indexOf(null);
		if (emptyCell !== -1) {
			const move: FreeCellMove = {
				from: source,
				to: { zone: 'freecell', index: emptyCell },
				cardCount: 1,
			};
			if (validateMove(board, move).valid) return move;
		}
	}

	return null;
}

function FreeCellGameInner({
	activeLang,
	rulesContent,
}: {
	readonly activeLang: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}): JSX.Element {
	const { t } = useI18n('freecell');
	const { t: tCommon } = useI18n('common');

	const [difficulty, setDifficulty] = useState<FreeCellDifficulty>('medium');
	const [dealSeed, setDealSeed] = useState<number>(1);
	const [initialBoard, setInitialBoard] = useState<FreeCellBoardState>(
		() => generateDeal('medium', { seed: 1 }).board,
	);
	const [history, setHistory] = useState<FreeCellHistoryState>(() => createHistory(initialBoard));
	const [status, setStatus] = useState<FreeCellStatus>('playing');
	const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
	const [moveCount, setMoveCount] = useState<number>(0);
	const [cardsToFoundation, setCardsToFoundation] = useState<number>(0);
	const [supermovesExecuted, setSupermovesExecuted] = useState<number>(0);
	const [maxFreeCellsUsed, setMaxFreeCellsUsed] = useState<number>(0);
	const [settings, setSettings] = useState<FreeCellSettings>(DEFAULT_FREECELL_SETTINGS);
	const [isPaused, setIsPaused] = useState<boolean>(false);
	const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
	const [isAbandonDialogOpen, setIsAbandonDialogOpen] = useState<boolean>(false);
	const [isAutoCompleting, setIsAutoCompleting] = useState<boolean>(false);
	const [isHydrated, setIsHydrated] = useState<boolean>(false);

	const [selection, setSelection] = useState<MoveSource | null>(null);
	const [hintMove, setHintMove] = useState<FreeCellMove | null>(null);
	const [focusTarget, setFocusTarget] = useState<BoardFocusTarget>({
		zone: 'cascade',
		col: 0,
		cardIndex: 6,
	});
	const [announcement, setAnnouncement] = useState<string>('');
	const winRecordedRef = useRef<boolean>(false);

	const board = history.present;
	const autoCompleteAvailable = useMemo(
		() => status === 'playing' && !isAutoCompleting && isAutoCompleteReady(board),
		[board, isAutoCompleting, status],
	);

	const isModalOpen = isPaused || isRulesOpen || isSettingsOpen || isAbandonDialogOpen || status === 'deadlock';
	useGameWakeLock(FREECELL_SETTINGS_CONFIG, status === 'playing' && !isModalOpen, settings);

	const buildSnapshot = useCallback(
		(overrides: Partial<FreeCellSessionSnapshot> = {}): FreeCellSessionSnapshot => ({
			schemaVersion: 1,
			difficulty,
			dealSeed,
			initialBoard,
			board,
			status,
			elapsedSeconds,
			moveCount,
			undoCount: history.undoCount,
			cardsToFoundation,
			supermovesExecuted,
			maxFreeCellsUsed,
			updatedAt: Date.now(),
			...overrides,
		}),
		[
			board,
			cardsToFoundation,
			dealSeed,
			difficulty,
			elapsedSeconds,
			history.undoCount,
			initialBoard,
			maxFreeCellsUsed,
			moveCount,
			status,
			supermovesExecuted,
		],
	);

	const formatCardSpoken = useCallback(
		(card: FrenchCard): string =>
			tCommon('cards.labels.card', {
				rank: tCommon(`cards.ranks.${card.rank}` as 'cards.ranks.1'),
				suit: tCommon(`cards.suits.${card.suit}` as 'cards.suits.spades'),
			}),
		[tCommon],
	);

	const formatTargetSpoken = useCallback(
		(target: MoveTarget): string => {
			if (target.zone === 'freecell') {
				return t('aria.freeCellLabel', { number: target.index + 1 });
			}
			if (target.zone === 'foundation') {
				const suit = tCommon(`cards.suits.${target.suit}` as 'cards.suits.spades');
				return t('aria.foundationLabel', { suit });
			}
			return t('aria.cascadeLabel', { number: target.index + 1 });
		},
		[t, tCommon],
	);

	const startFreshDeal = useCallback((nextDifficulty: FreeCellDifficulty, explicitSeed?: number) => {
		const deal = generateDeal(
			nextDifficulty,
			explicitSeed !== undefined ? { seed: explicitSeed, exactSeed: true } : {},
		);
		winRecordedRef.current = false;
		setDifficulty(nextDifficulty);
		setDealSeed(deal.seed);
		setInitialBoard(deal.board);
		setHistory(createHistory(deal.board));
		setStatus('playing');
		setElapsedSeconds(0);
		setMoveCount(0);
		setCardsToFoundation(0);
		setSupermovesExecuted(0);
		setMaxFreeCellsUsed(0);
		setSelection(null);
		setHintMove(null);
		setIsPaused(false);
		setIsAutoCompleting(false);
		setIsAbandonDialogOpen(false);
		setFocusTarget({
			zone: 'cascade',
			col: 0,
			cardIndex: Math.max(0, (deal.board.cascades[0]?.length ?? 1) - 1),
		});
		playCardFlip();
		void saveLastConfig({ difficulty: nextDifficulty });
	}, []);

	// Initial audio sync + hydration from URL params or saved active game
	useEffect(() => {
		initAudioSync();

		async function hydrate() {
			const [savedSettings, savedGame, lastConfig] = await Promise.all([
				loadSettings(),
				loadActiveGame(),
				loadLastConfig(),
			]);
			setSettings(savedSettings);

			const params = new URLSearchParams(window.location.search);
			const resumeParam = params.get('resume') === 'true';
			const newParam = params.get('new') === 'true';
			const difficultyParam = params.get('difficulty');
			const seedParam = parseDealSeed(params.get('seed'));

			if (resumeParam && savedGame && savedGame.status === 'playing') {
				winRecordedRef.current = false;
				setDifficulty(savedGame.difficulty);
				setDealSeed(savedGame.dealSeed);
				setInitialBoard(savedGame.initialBoard);
				setHistory({
					past: [],
					present: savedGame.board,
					future: [],
					undoCount: savedGame.undoCount,
				});
				setStatus(savedGame.status);
				setElapsedSeconds(savedGame.elapsedSeconds);
				setMoveCount(savedGame.moveCount);
				setCardsToFoundation(savedGame.cardsToFoundation);
				setSupermovesExecuted(savedGame.supermovesExecuted);
				setMaxFreeCellsUsed(savedGame.maxFreeCellsUsed);
				setIsHydrated(true);
				return;
			}

			if (!newParam && !difficultyParam && seedParam === null && savedGame && savedGame.status === 'playing') {
				winRecordedRef.current = false;
				setDifficulty(savedGame.difficulty);
				setDealSeed(savedGame.dealSeed);
				setInitialBoard(savedGame.initialBoard);
				setHistory({
					past: [],
					present: savedGame.board,
					future: [],
					undoCount: savedGame.undoCount,
				});
				setStatus(savedGame.status);
				setElapsedSeconds(savedGame.elapsedSeconds);
				setMoveCount(savedGame.moveCount);
				setCardsToFoundation(savedGame.cardsToFoundation);
				setSupermovesExecuted(savedGame.supermovesExecuted);
				setMaxFreeCellsUsed(savedGame.maxFreeCellsUsed);
				setIsHydrated(true);
				return;
			}

			const targetDiff: FreeCellDifficulty = isValidDifficulty(difficultyParam)
				? difficultyParam
				: (lastConfig?.difficulty ?? 'medium');
			startFreshDeal(targetDiff, seedParam ?? undefined);
			setIsHydrated(true);
		}

		void hydrate();
	}, [startFreshDeal]);

	// Timer tick
	useEffect(() => {
		if (!isHydrated || status !== 'playing' || isModalOpen) {
			return;
		}
		const interval = window.setInterval(() => {
			setElapsedSeconds((prev) => prev + 1);
		}, 1000);
		return () => window.clearInterval(interval);
	}, [isHydrated, isModalOpen, status]);

	// Persist active snapshot while playing
	useEffect(() => {
		if (!isHydrated) return;
		if (status === 'playing') {
			void saveActiveGame(buildSnapshot());
		}
	}, [buildSnapshot, isHydrated, status]);

	const finalizeVictory = useCallback(
		(
			finalMoveCount: number,
			finalUndoCount: number,
			finalFoundationCards: number,
			finalSupermoves: number,
			finalMaxCells: number,
		) => {
			if (winRecordedRef.current) return;
			winRecordedRef.current = true;
			setStatus('won');
			setIsAutoCompleting(false);
			setSelection(null);
			setHintMove(null);
			playVictoryFanfare();
			triggerHaptic('success');
			setAnnouncement(t('aria.victoryAnnounce'));

			void clearActiveGame();
			void recordFreeCellRoundStats({
				difficulty,
				won: true,
				playTimeSeconds: elapsedSeconds,
				moveCount: finalMoveCount,
				undoCount: finalUndoCount,
				cardsToFoundation: finalFoundationCards,
				supermovesExecuted: finalSupermoves,
			});
			void recordGameResult(
				{
					gameId: 'freecell',
					won: true,
					playTimeSeconds: elapsedSeconds,
					levelKey: difficulty,
					roundContext: {
						difficulty,
						undoCount: finalUndoCount,
						maxFreeCellsUsed: finalMaxCells,
					},
				},
				{ definitions: FREECELL_MEDAL_DEFINITIONS },
			);
		},
		[difficulty, elapsedSeconds, t],
	);

	// Animated auto-complete sweep
	useEffect(() => {
		if (!isAutoCompleting || status !== 'playing') {
			return;
		}
		const timer = window.setTimeout(() => {
			const nextMove = findNextAutoCompleteMove(board);
			if (!nextMove) {
				setIsAutoCompleting(false);
				return;
			}
			const nextBoard = applyMove(board, nextMove);
			const nextFoundationCount = cardsToFoundation + 1;
			const nextMoves = moveCount + 1;

			setHistory((prev) => pushHistory(prev, nextBoard));
			setMoveCount(nextMoves);
			setCardsToFoundation(nextFoundationCount);
			playProgress(nextFoundationCount % 8);

			if (isWon(nextBoard)) {
				finalizeVictory(
					nextMoves,
					history.undoCount,
					nextFoundationCount,
					supermovesExecuted,
					maxFreeCellsUsed,
				);
			}
		}, 65);

		return () => window.clearTimeout(timer);
	}, [
		board,
		cardsToFoundation,
		finalizeVictory,
		history.undoCount,
		isAutoCompleting,
		maxFreeCellsUsed,
		moveCount,
		status,
		supermovesExecuted,
	]);

	const executeMove = useCallback(
		(move: FreeCellMove): boolean => {
			const validation = validateMove(board, move);
			if (!validation.valid) {
				playRegression();
				triggerHaptic('warning');
				if (
					validation.reason === 'exceeds-supermove-capacity' &&
					validation.requiredCapacity !== undefined &&
					validation.availableCapacity !== undefined
				) {
					setAnnouncement(
						t('aria.capacityExceeded', {
							required: validation.requiredCapacity,
							available: validation.availableCapacity,
						}),
					);
				} else {
					setAnnouncement(t('aria.invalidMove'));
				}
				return false;
			}

			const leadCard = getSourceLeadCard(board, move.from);
			let nextBoard = applyMove(board, move);
			let addedFoundationCards = move.to.zone === 'foundation' ? 1 : 0;
			let autoSweptCount = 0;

			if (settings.autoMoveToFoundation && !isWon(nextBoard)) {
				const sweep = applySafeAutoFoundationSweep(nextBoard);
				nextBoard = sweep.board;
				autoSweptCount = sweep.moves.length;
				addedFoundationCards += autoSweptCount;
			}

			const nextMoveCount = moveCount + 1;
			const nextFoundationTotal = cardsToFoundation + addedFoundationCards;
			const nextSupermoves = supermovesExecuted + (move.cardCount > 1 ? 1 : 0);
			const nextMaxFreeCells = Math.max(maxFreeCellsUsed, countOccupiedFreeCells(nextBoard));

			setHistory((prev) => pushHistory(prev, nextBoard));
			setMoveCount(nextMoveCount);
			setCardsToFoundation(nextFoundationTotal);
			setSupermovesExecuted(nextSupermoves);
			setMaxFreeCellsUsed(nextMaxFreeCells);
			setSelection(null);
			setHintMove(null);

			if (addedFoundationCards > 0) {
				playProgress(nextFoundationTotal % 8);
			} else {
				playDrop();
			}
			triggerHaptic('light');

			if (isWon(nextBoard)) {
				finalizeVictory(
					nextMoveCount,
					history.undoCount,
					nextFoundationTotal,
					nextSupermoves,
					nextMaxFreeCells,
				);
				return true;
			}

			if (!hasAnyLegalMove(nextBoard)) {
				setStatus('deadlock');
				playRegression();
				setAnnouncement(t('aria.deadlockAnnounce'));
				return true;
			}

			if (autoSweptCount > 0) {
				setAnnouncement(t('aria.autoFoundationMoved', { count: autoSweptCount }));
			} else if (move.cardCount > 1) {
				setAnnouncement(t('aria.movedStack', { count: move.cardCount, target: formatTargetSpoken(move.to) }));
			} else if (leadCard) {
				setAnnouncement(
					t('aria.movedCard', { card: formatCardSpoken(leadCard), target: formatTargetSpoken(move.to) }),
				);
			}

			return true;
		},
		[
			board,
			cardsToFoundation,
			finalizeVictory,
			formatCardSpoken,
			formatTargetSpoken,
			history.undoCount,
			maxFreeCellsUsed,
			moveCount,
			settings.autoMoveToFoundation,
			supermovesExecuted,
			t,
		],
	);

	const tryPlaceSelectedOnTarget = useCallback(
		(target: MoveTarget): boolean => {
			if (!selection) return false;
			const cardCount = getSourceCardCount(board, selection);
			if (cardCount <= 0) {
				setSelection(null);
				return false;
			}
			return executeMove({ from: selection, to: target, cardCount });
		},
		[board, executeMove, selection],
	);

	const selectSource = useCallback(
		(source: MoveSource) => {
			if (settings.tapToAutoMove) {
				const smartMove = findSmartMoveForSource(board, source);
				if (smartMove) {
					executeMove(smartMove);
					return;
				}
			}

			const card = getSourceLeadCard(board, source);
			if (!card) return;
			const count = getSourceCardCount(board, source);
			setSelection(source);
			setHintMove(null);
			playPickup();
			triggerHaptic('light');

			if (count > 1) {
				setAnnouncement(t('aria.selectedStack', { count, card: formatCardSpoken(card) }));
			} else {
				setAnnouncement(t('aria.selectedCard', { card: formatCardSpoken(card) }));
			}
		},
		[board, executeMove, formatCardSpoken, settings.tapToAutoMove, t],
	);

	const handleSelectOrPlaceFreeCell = useCallback(
		(index: number) => {
			if (status !== 'playing' || isAutoCompleting) return;
			const cellCard = board.freeCells[index];

			if (selection) {
				if (selection.zone === 'freecell' && selection.index === index) {
					setSelection(null);
					setAnnouncement(t('aria.selectionCleared'));
					return;
				}
				if (cellCard === null) {
					tryPlaceSelectedOnTarget({ zone: 'freecell', index });
					return;
				}
				// Clicked another occupied free cell -> switch selection
				selectSource({ zone: 'freecell', index });
				return;
			}

			if (cellCard !== null) {
				selectSource({ zone: 'freecell', index });
			}
		},
		[board.freeCells, isAutoCompleting, selectSource, selection, status, t, tryPlaceSelectedOnTarget],
	);

	const handleSelectOrPlaceFoundation = useCallback(
		(suit: FrenchSuit) => {
			if (status !== 'playing' || isAutoCompleting) return;
			if (selection) {
				tryPlaceSelectedOnTarget({ zone: 'foundation', suit });
			}
		},
		[isAutoCompleting, selection, status, tryPlaceSelectedOnTarget],
	);

	const handleSelectOrPlaceCascade = useCallback(
		(col: number, cardIndex: number) => {
			if (status !== 'playing' || isAutoCompleting) return;
			const cascade = board.cascades[col];
			if (!cascade) return;

			if (selection) {
				if (selection.zone === 'cascade' && selection.index === col && selection.cardIndex === cardIndex) {
					setSelection(null);
					setAnnouncement(t('aria.selectionCleared'));
					return;
				}
				const placed = tryPlaceSelectedOnTarget({ zone: 'cascade', index: col });
				if (placed) return;
				// If placement failed and clicked a movable suffix, switch selection
				if (cascade.length > 0 && isMovableCascadeSuffix(cascade, cardIndex)) {
					selectSource({ zone: 'cascade', index: col, cardIndex });
				} else {
					setSelection(null);
				}
				return;
			}

			if (cascade.length > 0 && isMovableCascadeSuffix(cascade, cardIndex)) {
				selectSource({ zone: 'cascade', index: col, cardIndex });
			} else if (cascade.length > 0) {
				playRegression();
				setAnnouncement(t('aria.invalidMove'));
			}
		},
		[board.cascades, isAutoCompleting, selectSource, selection, status, t, tryPlaceSelectedOnTarget],
	);

	const handleDoubleClickCard = useCallback(
		(source: MoveSource) => {
			if (status !== 'playing' || isAutoCompleting) return;
			const card = getSourceLeadCard(board, source);
			if (!card) return;
			if (canPlaceOnFoundation(card, board.foundations)) {
				executeMove({
					from: source,
					to: { zone: 'foundation', suit: card.suit },
					cardCount: 1,
				});
				return;
			}
			const smart = findSmartMoveForSource(board, source);
			if (smart) {
				executeMove(smart);
			}
		},
		[board, executeMove, isAutoCompleting, status],
	);

	const handleDropMove = useCallback(
		(source: MoveSource, target: MoveTarget) => {
			if (status !== 'playing' || isAutoCompleting) return;
			const cardCount = getSourceCardCount(board, source);
			if (cardCount <= 0) return;
			executeMove({ from: source, to: target, cardCount });
		},
		[board, executeMove, isAutoCompleting, status],
	);

	const handleUndo = useCallback(() => {
		if (!canUndo(history) || isAutoCompleting) return;
		setHistory((prev) => undoHistory(prev));
		if (status === 'deadlock') {
			setStatus('playing');
		}
		setSelection(null);
		setHintMove(null);
		playDrop();
	}, [history, isAutoCompleting, status]);

	const handleRedo = useCallback(() => {
		if (!canRedo(history) || status !== 'playing' || isAutoCompleting) return;
		setHistory((prev) => redoHistory(prev));
		setSelection(null);
		setHintMove(null);
		playDrop();
	}, [history, isAutoCompleting, status]);

	const handleHint = useCallback(() => {
		if (status !== 'playing' || isAutoCompleting) return;
		const move = findHintMove(board);
		if (move) {
			setHintMove(move);
			setSelection(null);
			setAnnouncement(t('status.hintApplied'));
			playPickup();
		} else {
			setAnnouncement(t('status.noHintAvailable'));
			playRegression();
		}
	}, [board, isAutoCompleting, status, t]);

	// Restart Same Deal: resets current deal to move 0 WITHOUT recording a loss
	const handleRestartDeal = useCallback(async () => {
		const { snapshot: restarted } = await restartSameDeal(buildSnapshot());
		winRecordedRef.current = false;
		setHistory(createHistory(restarted.initialBoard));
		setStatus('playing');
		setElapsedSeconds(0);
		setMoveCount(0);
		setCardsToFoundation(0);
		setSupermovesExecuted(0);
		setMaxFreeCellsUsed(0);
		setSelection(null);
		setHintMove(null);
		setIsPaused(false);
		setIsAutoCompleting(false);
		playCardFlip();
	}, [buildSnapshot]);

	const confirmAndStartNewDeal = useCallback(async () => {
		const snapshot = buildSnapshot();
		const { recordedLoss } = await abandonForNewDeal(snapshot);
		if (recordedLoss) {
			await recordGameResult(
				{
					gameId: 'freecell',
					won: false,
					playTimeSeconds: snapshot.elapsedSeconds,
					levelKey: snapshot.difficulty,
					roundContext: {
						difficulty: snapshot.difficulty,
						undoCount: snapshot.undoCount,
						maxFreeCellsUsed: snapshot.maxFreeCellsUsed,
					},
				},
				{ definitions: FREECELL_MEDAL_DEFINITIONS },
			);
		}
		startFreshDeal(difficulty);
	}, [buildSnapshot, difficulty, startFreshDeal]);

	// New Deal: checks Restart vs. New Deal loss rule + confirmDealAbandon setting
	const handleRequestNewDeal = useCallback(() => {
		const snapshot = buildSnapshot();
		if (shouldRecordAbandonLoss(snapshot, 'new-deal') && settings.confirmDealAbandon) {
			setIsAbandonDialogOpen(true);
			return;
		}
		void confirmAndStartNewDeal();
	}, [buildSnapshot, confirmAndStartNewDeal, settings.confirmDealAbandon]);

	// 2-Zone Roving Focus Keyboard Controller
	const handleBoardKeyDown = useCallback(
		(event: KeyboardEvent<HTMLElement>) => {
			if (status !== 'playing' || isAutoCompleting || isModalOpen) return;

			const key = event.key;
			const freeCellCount = board.freeCells.length;

			// Global shortcuts within board
			if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'z') {
				event.preventDefault();
				if (event.shiftKey) {
					handleRedo();
				} else {
					handleUndo();
				}
				return;
			}

			if (key === 'Escape') {
				event.preventDefault();
				if (selection) {
					setSelection(null);
					setAnnouncement(t('aria.selectionCleared'));
				} else if (hintMove) {
					setHintMove(null);
				}
				return;
			}

			if (key.toLowerCase() === 'h') {
				event.preventDefault();
				handleHint();
				return;
			}

			if (key.toLowerCase() === 'p') {
				event.preventDefault();
				setIsPaused((prev) => !prev);
				return;
			}

			// 1-8 direct cascade jump
			if (/^[1-8]$/.test(key)) {
				event.preventDefault();
				const col = Number.parseInt(key, 10) - 1;
				const len = board.cascades[col]?.length ?? 0;
				setFocusTarget({ zone: 'cascade', col, cardIndex: Math.max(0, len - 1) });
				return;
			}

			// Smart move: A or Shift+Enter
			if (key.toLowerCase() === 'a' || (key === 'Enter' && event.shiftKey)) {
				event.preventDefault();
				let source: MoveSource | null = null;
				if (focusTarget.zone === 'freecell' && board.freeCells[focusTarget.index]) {
					source = { zone: 'freecell', index: focusTarget.index };
				} else if (focusTarget.zone === 'cascade') {
					const cascade = board.cascades[focusTarget.col];
					if (cascade && cascade.length > 0 && isMovableCascadeSuffix(cascade, focusTarget.cardIndex)) {
						source = { zone: 'cascade', index: focusTarget.col, cardIndex: focusTarget.cardIndex };
					}
				}
				if (source) {
					const smart = findSmartMoveForSource(board, source);
					if (smart) {
						executeMove(smart);
					} else {
						playRegression();
						setAnnouncement(t('aria.invalidMove'));
					}
				}
				return;
			}

			// Arrow navigation across Top Row (freeCells + foundations) and Bottom Row (cascades 0..7)
			if (key === 'ArrowLeft' || key === 'ArrowRight') {
				event.preventDefault();
				const delta = key === 'ArrowLeft' ? -1 : 1;

				if (focusTarget.zone === 'cascade') {
					const nextCol = (focusTarget.col + delta + CASCADE_COUNT) % CASCADE_COUNT;
					const nextLen = board.cascades[nextCol]?.length ?? 0;
					setFocusTarget({ zone: 'cascade', col: nextCol, cardIndex: Math.max(0, nextLen - 1) });
					return;
				}

				// Top row linear order: freeCells[0..N-1], foundations[0..3]
				const topTotal = freeCellCount + FRENCH_SUITS.length;
				const currentPos =
					focusTarget.zone === 'freecell' ? focusTarget.index : freeCellCount + focusTarget.suitIndex;
				const nextPos = (currentPos + delta + topTotal) % topTotal;

				if (nextPos < freeCellCount) {
					setFocusTarget({ zone: 'freecell', index: nextPos });
				} else {
					setFocusTarget({ zone: 'foundation', suitIndex: nextPos - freeCellCount });
				}
				return;
			}

			if (key === 'ArrowUp') {
				event.preventDefault();
				if (focusTarget.zone === 'cascade') {
					const cascade = board.cascades[focusTarget.col] ?? [];
					const runStart = getMovableRunStartIndex(cascade);
					if (cascade.length > 0 && focusTarget.cardIndex > runStart) {
						setFocusTarget({
							zone: 'cascade',
							col: focusTarget.col,
							cardIndex: focusTarget.cardIndex - 1,
						});
						return;
					}
					// Jump up to Top Row aligned column
					if (focusTarget.col < freeCellCount) {
						setFocusTarget({ zone: 'freecell', index: focusTarget.col });
					} else if (focusTarget.col >= 4) {
						setFocusTarget({ zone: 'foundation', suitIndex: focusTarget.col - 4 });
					} else {
						setFocusTarget({ zone: 'freecell', index: freeCellCount - 1 });
					}
				}
				return;
			}

			if (key === 'ArrowDown') {
				event.preventDefault();
				if (focusTarget.zone === 'freecell') {
					const col = Math.min(focusTarget.index, CASCADE_COUNT - 1);
					const len = board.cascades[col]?.length ?? 0;
					setFocusTarget({ zone: 'cascade', col, cardIndex: Math.max(0, len - 1) });
					return;
				}
				if (focusTarget.zone === 'foundation') {
					const col = Math.min(4 + focusTarget.suitIndex, CASCADE_COUNT - 1);
					const len = board.cascades[col]?.length ?? 0;
					setFocusTarget({ zone: 'cascade', col, cardIndex: Math.max(0, len - 1) });
					return;
				}
				const cascade = board.cascades[focusTarget.col] ?? [];
				if (focusTarget.cardIndex < cascade.length - 1) {
					setFocusTarget({
						zone: 'cascade',
						col: focusTarget.col,
						cardIndex: focusTarget.cardIndex + 1,
					});
				}
			}
		},
		[
			board,
			executeMove,
			focusTarget,
			handleHint,
			handleRedo,
			handleUndo,
			hintMove,
			isAutoCompleting,
			isModalOpen,
			selection,
			status,
			t,
		],
	);

	const statusText =
		status === 'won'
			? t('status.solved')
			: status === 'deadlock'
				? t('status.deadlock')
				: autoCompleteAvailable
					? t('status.autoCompleteReady')
					: `${t('status.dealNumber', { seed: dealSeed })} · ${t('status.movesCount', { count: moveCount })}`;

	const statusState =
		status === 'won' ? 'solved' : status === 'deadlock' ? 'danger' : autoCompleteAvailable ? 'warning' : 'default';

	const fullDifficultyLabel = t(`difficulty.${difficulty}`);
	const parenIndex = fullDifficultyLabel.indexOf(' (');
	const primaryDifficultyLabel = parenIndex === -1 ? fullDifficultyLabel : fullDifficultyLabel.slice(0, parenIndex);
	const difficultySuffix = parenIndex === -1 ? null : fullDifficultyLabel.slice(parenIndex);

	return (
		<GameLayout
			header={
				<GameHeader
					backHref={`/freecell/${activeLang}/`}
					backLabel={t('controls.backToLobby')}
					title={
						<>
							{t('title')} · {primaryDifficultyLabel}
							{difficultySuffix && <S.MobileHiddenSuffix>{difficultySuffix}</S.MobileHiddenSuffix>}
						</>
					}
					onOpenRules={() => setIsRulesOpen(true)}
					rulesLabel={tCommon('navigation.rules')}
					onOpenSettings={() => setIsSettingsOpen(true)}
					settingsLabel={t('settings.title')}
				/>
			}
			status={
				<GameStatusStrip
					statusText={statusText}
					statusState={statusState}
					elapsedSeconds={elapsedSeconds}
					isPaused={isPaused}
					onTogglePause={() => setIsPaused((prev) => !prev)}
				/>
			}
			toolbar={
				<GameControlStrip
					onUndo={handleUndo}
					canUndo={canUndo(history) && !isAutoCompleting}
					undoLabel={t('controls.undo')}
					onRedo={handleRedo}
					canRedo={canRedo(history) && status === 'playing' && !isAutoCompleting}
					redoLabel={t('controls.redo')}
					onRestart={() => {
						void handleRestartDeal();
					}}
					canRestart={moveCount > 0 && !isAutoCompleting}
					restartLabel={t('controls.restart')}
					onNewGame={handleRequestNewDeal}
					canNewGame={!isAutoCompleting}
					newGameLabel={t('controls.newDeal')}
					requireConfirmation={false}
				>
					<GameControlButton
						type="button"
						disabled={status !== 'playing' || isAutoCompleting}
						onClick={handleHint}
						aria-label={t('controls.hint')}
						title={t('controls.hint')}
						data-collapse-mobile="true"
					>
						<Icon name="lightbulb" size="sm" />
						<span>{t('controls.hint')}</span>
					</GameControlButton>
					{autoCompleteAvailable && (
						<GameControlButton
							type="button"
							onClick={() => setIsAutoCompleting(true)}
							aria-label={t('controls.autoComplete')}
							title={t('controls.autoComplete')}
							data-collapse-mobile="true"
						>
							<Icon name="sparkles" size="sm" />
							<span>{t('controls.autoComplete')}</span>
						</GameControlButton>
					)}
				</GameControlStrip>
			}
		>
			<FreeCellBoard
				board={board}
				selection={selection}
				hintMove={hintMove}
				focusTarget={focusTarget}
				disabled={status !== 'playing' || isAutoCompleting || isModalOpen}
				onFocusChange={setFocusTarget}
				onSelectOrPlaceFreeCell={handleSelectOrPlaceFreeCell}
				onSelectOrPlaceFoundation={handleSelectOrPlaceFoundation}
				onSelectOrPlaceCascade={handleSelectOrPlaceCascade}
				onDoubleClickCard={handleDoubleClickCard}
				onDropMove={handleDropMove}
				onKeyDown={handleBoardKeyDown}
			/>

			<VisuallyHidden>
				<div aria-live="polite" aria-atomic="true">
					{announcement}
				</div>
			</VisuallyHidden>

			<PauseDialog
				isOpen={isPaused}
				onResume={() => {
					setIsPaused(false);
					setAnnouncement(t('status.resumed'));
				}}
				onRestart={() => {
					void handleRestartDeal();
				}}
			/>

			<GameRulesDialog isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} gameTitle={t('title')}>
				{rulesContent}
			</GameRulesDialog>

			<GameSettingsDialog isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} gameTitle={t('title')}>
				<GameSettingsPanel
					config={FREECELL_SETTINGS_CONFIG}
					lang={activeLang}
					mode="compact"
					onSettingsChange={(nextSettings) => {
						setSettings(nextSettings);
						void saveSettings(nextSettings);
					}}
				/>
			</GameSettingsDialog>

			<Dialog
				isOpen={isAbandonDialogOpen}
				onClose={() => setIsAbandonDialogOpen(false)}
				title={t('dialogs.abandonTitle')}
			>
				<p>{t('dialogs.abandonDescription')}</p>
				<S.DialogActions>
					<Button type="button" variant="outline" onClick={() => setIsAbandonDialogOpen(false)}>
						{t('dialogs.abandonCancel')}
					</Button>
					<Button
						type="button"
						variant="secondary"
						onClick={() => {
							setIsAbandonDialogOpen(false);
							void confirmAndStartNewDeal();
						}}
					>
						{t('dialogs.abandonConfirm')}
					</Button>
				</S.DialogActions>
			</Dialog>

			<Dialog isOpen={status === 'deadlock'} onClose={handleUndo} title={t('dialogs.deadlockTitle')}>
				<p>{t('dialogs.deadlockDescription')}</p>
				<S.DialogActions>
					<Button type="button" variant="primary" disabled={!canUndo(history)} onClick={handleUndo}>
						{t('dialogs.deadlockUndo')}
					</Button>
					<Button
						type="button"
						variant="secondary"
						onClick={() => {
							void confirmAndStartNewDeal();
						}}
					>
						{t('dialogs.deadlockNewDeal')}
					</Button>
				</S.DialogActions>
			</Dialog>

			<VictoryDialog
				isOpen={status === 'won'}
				onClose={() => startFreshDeal(difficulty)}
				title={t('victory.title')}
				message={t('victory.congratulations')}
				elapsedSeconds={elapsedSeconds}
				timeLabel={t('victory.timeElapsed')}
				movesCount={moveCount}
				movesLabel={t('victory.moves')}
				stats={[{ label: t('victory.undos'), value: history.undoCount }]}
				primaryAction="playAgain"
				onPlayAgain={() => startFreshDeal(difficulty)}
				playAgainLabel={t('victory.playAgain')}
				statsHref={`/freecell/${activeLang}/stats`}
				medalsHref={`/freecell/${activeLang}/medals`}
				lobbyHref={`/freecell/${activeLang}/`}
			/>
		</GameLayout>
	);
}

export function FreeCellGame({ lang, rulesContent }: FreeCellGameProps): JSX.Element {
	const activeLang: SupportedLanguageCode = lang && isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;

	return (
		<I18nProvider language={activeLang}>
			<FreeCellGameInner activeLang={activeLang} rulesContent={rulesContent} />
		</I18nProvider>
	);
}
