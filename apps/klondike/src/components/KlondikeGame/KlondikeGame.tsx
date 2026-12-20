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
import { KLONDIKE_MEDAL_DEFINITIONS } from '../../config/medals';
import { KLONDIKE_SETTINGS_CONFIG } from '../../config/settings';
import { generateDeal } from '../../engine/generator';
import {
	canRedo,
	canUndo,
	createHistory,
	type KlondikeHistoryState,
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
	recordKlondikeRoundStats,
	restartSameDeal,
	saveActiveGame,
	saveLastConfig,
	saveSettings,
	shouldRecordAbandonLoss,
} from '../../engine/storage';
import {
	DEFAULT_KLONDIKE_SETTINGS,
	KLONDIKE_DIFFICULTIES,
	type KlondikeBoardState,
	type KlondikeDifficulty,
	type KlondikeMove,
	type KlondikeSessionSnapshot,
	type KlondikeSettings,
	type KlondikeStatus,
	TABLEAU_COUNT,
} from '../../engine/types';
import {
	applyMove,
	applySafeAutoFoundationSweep,
	canDrawStock,
	canPlaceOnFoundation,
	canRecycleStock,
	findNextAutoCompleteMove,
	getMovableRunStartIndex,
	hasAnyLegalMove,
	isAutoCompleteReady,
	isMovableTableauSuffix,
	isWon,
	validateMove,
} from '../../engine/validator';
import { type BoardFocusTarget, KlondikeBoard, type KlondikeDropTarget, type KlondikeSelection } from './KlondikeBoard';
import * as S from './KlondikeGame.styles';

export interface KlondikeGameProps {
	readonly lang?: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}

function isValidDifficulty(value: string | null): value is KlondikeDifficulty {
	return value !== null && (KLONDIKE_DIFFICULTIES as readonly string[]).includes(value);
}

function getSelectionCardCount(board: KlondikeBoardState, source: KlondikeSelection): number {
	if (source.zone === 'waste') {
		return board.waste.length > 0 ? 1 : 0;
	}
	if (source.zone === 'foundation') {
		return board.foundations[source.suit].length > 0 ? 1 : 0;
	}
	const col = board.tableau[source.col];
	if (!col || source.cardIndex < 0 || source.cardIndex >= col.length) {
		return 0;
	}
	return col.length - source.cardIndex;
}

function getSelectionLeadCard(board: KlondikeBoardState, source: KlondikeSelection): FrenchCard | null {
	if (source.zone === 'waste') {
		return board.waste.length > 0 ? (board.waste[board.waste.length - 1] as FrenchCard) : null;
	}
	if (source.zone === 'foundation') {
		const pile = board.foundations[source.suit];
		return pile.length > 0 ? (pile[pile.length - 1] as FrenchCard) : null;
	}
	return board.tableau[source.col]?.[source.cardIndex] ?? null;
}

function buildMoveFromSelection(source: KlondikeSelection, target: KlondikeDropTarget): KlondikeMove | null {
	if (source.zone === 'waste') {
		if (target.zone === 'foundation') {
			return { type: 'waste-to-foundation', suit: target.suit };
		}
		return { type: 'waste-to-tableau', toCol: target.col };
	}

	if (source.zone === 'tableau') {
		if (target.zone === 'foundation') {
			return { type: 'tableau-to-foundation', fromCol: source.col, suit: target.suit };
		}
		return {
			type: 'tableau-to-tableau',
			fromCol: source.col,
			cardIndex: source.cardIndex,
			toCol: target.col,
		};
	}

	if (target.zone === 'tableau') {
		return { type: 'foundation-to-tableau', suit: source.suit, toCol: target.col };
	}

	return null;
}

function findSmartMoveForSource(board: KlondikeBoardState, source: KlondikeSelection): KlondikeMove | null {
	const cardCount = getSelectionCardCount(board, source);
	if (cardCount <= 0) return null;
	const leadCard = getSelectionLeadCard(board, source);
	if (!leadCard) return null;

	// 1. Foundation (single card from waste or tableau bottom)
	if (cardCount === 1 && source.zone !== 'foundation' && canPlaceOnFoundation(leadCard, board.foundations)) {
		const move = buildMoveFromSelection(source, { zone: 'foundation', suit: leadCard.suit });
		if (move && validateMove(board, move).valid) return move;
	}

	// 2. Non-empty tableau column
	for (let col = 0; col < TABLEAU_COUNT; col += 1) {
		if (source.zone === 'tableau' && source.col === col) continue;
		if ((board.tableau[col]?.length ?? 0) === 0) continue;
		const move = buildMoveFromSelection(source, { zone: 'tableau', col });
		if (move && validateMove(board, move).valid) return move;
	}

	// 3. Empty tableau column (Kings only; avoid moving a King already at index 0 to another empty column)
	const isRootKing = source.zone === 'tableau' && source.cardIndex === 0;
	if (!isRootKing && leadCard.rank === 13) {
		for (let col = 0; col < TABLEAU_COUNT; col += 1) {
			if ((board.tableau[col]?.length ?? 0) !== 0) continue;
			const move = buildMoveFromSelection(source, { zone: 'tableau', col });
			if (move && validateMove(board, move).valid) return move;
		}
	}

	return null;
}

function KlondikeGameInner({
	activeLang,
	rulesContent,
}: {
	readonly activeLang: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}): JSX.Element {
	const { t } = useI18n('klondike');
	const { t: tCommon } = useI18n('common');

	const [difficulty, setDifficulty] = useState<KlondikeDifficulty>('easy');
	const [dealSeed, setDealSeed] = useState<number>(1);
	const [initialBoard, setInitialBoard] = useState<KlondikeBoardState>(
		() => generateDeal('easy', { seed: 1, exactSeed: true }).board,
	);
	const [history, setHistory] = useState<KlondikeHistoryState>(() => createHistory(initialBoard));
	const [status, setStatus] = useState<KlondikeStatus>('playing');
	const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
	const [moveCount, setMoveCount] = useState<number>(0);
	const [cardsToFoundation, setCardsToFoundation] = useState<number>(0);
	const [stockRecycles, setStockRecycles] = useState<number>(0);
	const [settings, setSettings] = useState<KlondikeSettings>(DEFAULT_KLONDIKE_SETTINGS);
	const [isPaused, setIsPaused] = useState<boolean>(false);
	const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
	const [isAbandonDialogOpen, setIsAbandonDialogOpen] = useState<boolean>(false);
	const [isAutoCompleting, setIsAutoCompleting] = useState<boolean>(false);
	const [isHydrated, setIsHydrated] = useState<boolean>(false);

	const [selection, setSelection] = useState<KlondikeSelection | null>(null);
	const [hintMove, setHintMove] = useState<KlondikeMove | null>(null);
	const [focusTarget, setFocusTarget] = useState<BoardFocusTarget>({
		zone: 'tableau',
		col: 0,
		cardIndex: 0,
	});
	const [announcement, setAnnouncement] = useState<string>('');
	const winRecordedRef = useRef<boolean>(false);

	const board = history.present;
	const autoCompleteAvailable = useMemo(
		() => status === 'playing' && !isAutoCompleting && isAutoCompleteReady(board),
		[board, isAutoCompleting, status],
	);

	const isModalOpen = isPaused || isRulesOpen || isSettingsOpen || isAbandonDialogOpen || status === 'deadlock';
	useGameWakeLock(KLONDIKE_SETTINGS_CONFIG, status === 'playing' && !isModalOpen, settings);

	const buildSnapshot = useCallback(
		(overrides: Partial<KlondikeSessionSnapshot> = {}): KlondikeSessionSnapshot => ({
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
			stockRecycles,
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
			moveCount,
			status,
			stockRecycles,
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
		(target: KlondikeDropTarget): string => {
			if (target.zone === 'foundation') {
				const suit = tCommon(`cards.suits.${target.suit}` as 'cards.suits.spades');
				return t('aria.foundationLabel', { suit });
			}
			return t('aria.tableauColumnLabel', { number: target.col + 1 });
		},
		[t, tCommon],
	);

	const startFreshDeal = useCallback((nextDifficulty: KlondikeDifficulty, explicitSeed?: number) => {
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
		setStockRecycles(0);
		setSelection(null);
		setHintMove(null);
		setIsPaused(false);
		setIsAutoCompleting(false);
		setIsAbandonDialogOpen(false);
		setFocusTarget({
			zone: 'tableau',
			col: 0,
			cardIndex: Math.max(0, (deal.board.tableau[0]?.length ?? 1) - 1),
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

			if (
				savedGame &&
				savedGame.status === 'playing' &&
				(resumeParam || (!newParam && !difficultyParam && seedParam === null))
			) {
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
				setStockRecycles(savedGame.stockRecycles);
				setIsHydrated(true);
				return;
			}

			const targetDiff: KlondikeDifficulty = isValidDifficulty(difficultyParam)
				? difficultyParam
				: (lastConfig?.difficulty ?? 'easy');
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
		(finalMoveCount: number, finalUndoCount: number, finalFoundationCards: number, finalRecycles: number) => {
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
			void recordKlondikeRoundStats({
				difficulty,
				won: true,
				playTimeSeconds: elapsedSeconds,
				moveCount: finalMoveCount,
				undoCount: finalUndoCount,
				cardsToFoundation: finalFoundationCards,
				stockRecycles: finalRecycles,
			});
			void recordGameResult(
				{
					gameId: 'klondike',
					won: true,
					playTimeSeconds: elapsedSeconds,
					levelKey: difficulty,
					roundContext: {
						difficulty,
						undoCount: finalUndoCount,
					},
				},
				{ definitions: KLONDIKE_MEDAL_DEFINITIONS },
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
				finalizeVictory(nextMoves, history.undoCount, nextFoundationCount, stockRecycles);
			}
		}, 65);

		return () => window.clearTimeout(timer);
	}, [
		board,
		cardsToFoundation,
		finalizeVictory,
		history.undoCount,
		isAutoCompleting,
		moveCount,
		status,
		stockRecycles,
	]);

	const executeMove = useCallback(
		(move: KlondikeMove): boolean => {
			const validation = validateMove(board, move);
			if (!validation.valid) {
				playRegression();
				triggerHaptic('warning');
				if (validation.reason === 'king-only-empty-column') {
					setAnnouncement(t('aria.kingOnlyEmptyColumn'));
				} else if (validation.reason === 'pass-limit-reached') {
					setAnnouncement(t('aria.passLimitReached'));
				} else {
					setAnnouncement(t('aria.invalidMove'));
				}
				return false;
			}

			const drawnCount = move.type === 'draw-stock' ? Math.min(board.drawCount, board.stock.length) : 0;
			let movedLeadCard: FrenchCard | null = null;
			let movedCount = 1;
			let spokenTarget: KlondikeDropTarget | null = null;

			if (move.type === 'waste-to-tableau') {
				movedLeadCard = board.waste[board.waste.length - 1] ?? null;
				spokenTarget = { zone: 'tableau', col: move.toCol };
			} else if (move.type === 'waste-to-foundation') {
				movedLeadCard = board.waste[board.waste.length - 1] ?? null;
				spokenTarget = { zone: 'foundation', suit: move.suit };
			} else if (move.type === 'tableau-to-tableau') {
				const sourceCol = board.tableau[move.fromCol] ?? [];
				movedLeadCard = sourceCol[move.cardIndex] ?? null;
				movedCount = sourceCol.length - move.cardIndex;
				spokenTarget = { zone: 'tableau', col: move.toCol };
			} else if (move.type === 'tableau-to-foundation') {
				const sourceCol = board.tableau[move.fromCol] ?? [];
				movedLeadCard = sourceCol[sourceCol.length - 1] ?? null;
				spokenTarget = { zone: 'foundation', suit: move.suit };
			} else if (move.type === 'foundation-to-tableau') {
				const pile = board.foundations[move.suit];
				movedLeadCard = pile[pile.length - 1] ?? null;
				spokenTarget = { zone: 'tableau', col: move.toCol };
			}

			let nextBoard = applyMove(board, move);
			let addedFoundationCards =
				move.type === 'waste-to-foundation' || move.type === 'tableau-to-foundation' ? 1 : 0;
			let autoSweptCount = 0;

			if (settings.autoMoveToFoundation && move.type !== 'foundation-to-tableau' && !isWon(nextBoard)) {
				const sweep = applySafeAutoFoundationSweep(nextBoard);
				nextBoard = sweep.board;
				autoSweptCount = sweep.moves.length;
				addedFoundationCards += autoSweptCount;
			}

			const nextMoveCount = moveCount + 1;
			const nextFoundationTotal = cardsToFoundation + addedFoundationCards;
			const nextRecycles = stockRecycles + (move.type === 'recycle-stock' ? 1 : 0);

			setHistory((prev) => pushHistory(prev, nextBoard));
			setMoveCount(nextMoveCount);
			setCardsToFoundation(nextFoundationTotal);
			setStockRecycles(nextRecycles);
			setSelection(null);
			setHintMove(null);

			if (addedFoundationCards > 0) {
				playProgress(nextFoundationTotal % 8);
			} else if (move.type === 'draw-stock' || move.type === 'recycle-stock') {
				playCardFlip();
			} else {
				playDrop();
			}
			triggerHaptic('light');

			if (isWon(nextBoard)) {
				finalizeVictory(nextMoveCount, history.undoCount, nextFoundationTotal, nextRecycles);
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
			} else if (move.type === 'draw-stock') {
				setAnnouncement(t('aria.drewFromStock', { count: drawnCount }));
			} else if (move.type === 'recycle-stock') {
				setAnnouncement(t('aria.recycledStock'));
			} else if (spokenTarget && movedCount > 1) {
				setAnnouncement(t('aria.movedStack', { count: movedCount, target: formatTargetSpoken(spokenTarget) }));
			} else if (spokenTarget && movedLeadCard) {
				setAnnouncement(
					t('aria.movedCard', {
						card: formatCardSpoken(movedLeadCard),
						target: formatTargetSpoken(spokenTarget),
					}),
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
			moveCount,
			settings.autoMoveToFoundation,
			stockRecycles,
			t,
		],
	);

	const handleActivateStock = useCallback(() => {
		if (status !== 'playing' || isAutoCompleting) return;
		if (canDrawStock(board)) {
			executeMove({ type: 'draw-stock' });
		} else if (canRecycleStock(board)) {
			executeMove({ type: 'recycle-stock' });
		} else if (
			board.waste.length > 0 &&
			board.maxStockPasses !== null &&
			board.stockPasses >= board.maxStockPasses
		) {
			playRegression();
			triggerHaptic('warning');
			setAnnouncement(t('aria.passLimitReached'));
		}
	}, [board, executeMove, isAutoCompleting, status, t]);

	const selectSource = useCallback(
		(source: KlondikeSelection) => {
			if (settings.tapToAutoMove && source.zone !== 'foundation') {
				const smartMove = findSmartMoveForSource(board, source);
				if (smartMove) {
					executeMove(smartMove);
					return;
				}
			}

			const card = getSelectionLeadCard(board, source);
			if (!card) return;
			const count = getSelectionCardCount(board, source);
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

	const handleSelectWaste = useCallback(() => {
		if (status !== 'playing' || isAutoCompleting || board.waste.length === 0) return;
		if (selection?.zone === 'waste') {
			setSelection(null);
			setAnnouncement(t('aria.selectionCleared'));
			return;
		}
		selectSource({ zone: 'waste' });
	}, [board.waste.length, isAutoCompleting, selectSource, selection, status, t]);

	const handleSelectOrPlaceFoundation = useCallback(
		(suit: FrenchSuit) => {
			if (status !== 'playing' || isAutoCompleting) return;
			if (selection) {
				if (selection.zone === 'foundation' && selection.suit === suit) {
					setSelection(null);
					setAnnouncement(t('aria.selectionCleared'));
					return;
				}
				const move = buildMoveFromSelection(selection, { zone: 'foundation', suit });
				if (move) {
					executeMove(move);
					return;
				}
			}
			if (board.foundations[suit].length > 0) {
				selectSource({ zone: 'foundation', suit });
			}
		},
		[board.foundations, executeMove, isAutoCompleting, selectSource, selection, status, t],
	);

	const handleSelectOrPlaceTableau = useCallback(
		(col: number, cardIndex: number) => {
			if (status !== 'playing' || isAutoCompleting) return;
			const column = board.tableau[col];
			if (!column) return;

			if (selection) {
				if (selection.zone === 'tableau' && selection.col === col && selection.cardIndex === cardIndex) {
					setSelection(null);
					setAnnouncement(t('aria.selectionCleared'));
					return;
				}
				const move = buildMoveFromSelection(selection, { zone: 'tableau', col });
				if (move && executeMove(move)) {
					return;
				}
				if (column.length > 0 && isMovableTableauSuffix(column, cardIndex)) {
					selectSource({ zone: 'tableau', col, cardIndex });
				} else {
					setSelection(null);
				}
				return;
			}

			if (column.length > 0 && isMovableTableauSuffix(column, cardIndex)) {
				selectSource({ zone: 'tableau', col, cardIndex });
			} else if (column.length > 0) {
				playRegression();
				setAnnouncement(t('aria.invalidMove'));
			}
		},
		[board.tableau, executeMove, isAutoCompleting, selectSource, selection, status, t],
	);

	const handleDoubleClickCard = useCallback(
		(source: KlondikeSelection) => {
			if (status !== 'playing' || isAutoCompleting || source.zone === 'foundation') return;
			const card = getSelectionLeadCard(board, source);
			if (!card) return;
			if (canPlaceOnFoundation(card, board.foundations)) {
				const move = buildMoveFromSelection(source, { zone: 'foundation', suit: card.suit });
				if (move) {
					executeMove(move);
					return;
				}
			}
			const smart = findSmartMoveForSource(board, source);
			if (smart) {
				executeMove(smart);
			}
		},
		[board, executeMove, isAutoCompleting, status],
	);

	const handleDropMove = useCallback(
		(source: KlondikeSelection, target: KlondikeDropTarget) => {
			if (status !== 'playing' || isAutoCompleting) return;
			const move = buildMoveFromSelection(source, target);
			if (move) {
				executeMove(move);
			}
		},
		[executeMove, isAutoCompleting, status],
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
		setStockRecycles(0);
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
					gameId: 'klondike',
					won: false,
					playTimeSeconds: snapshot.elapsedSeconds,
					levelKey: snapshot.difficulty,
					roundContext: {
						difficulty: snapshot.difficulty,
						undoCount: snapshot.undoCount,
					},
				},
				{ definitions: KLONDIKE_MEDAL_DEFINITIONS },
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

			if (key.toLowerCase() === 'd') {
				event.preventDefault();
				handleActivateStock();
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

			// 1-7 direct tableau column jump
			if (/^[1-7]$/.test(key)) {
				event.preventDefault();
				const col = Number.parseInt(key, 10) - 1;
				const len = board.tableau[col]?.length ?? 0;
				setFocusTarget({ zone: 'tableau', col, cardIndex: Math.max(0, len - 1) });
				return;
			}

			// Smart move: A or Shift+Enter
			if (key.toLowerCase() === 'a' || (key === 'Enter' && event.shiftKey)) {
				event.preventDefault();
				let source: KlondikeSelection | null = null;
				if (focusTarget.zone === 'waste' && board.waste.length > 0) {
					source = { zone: 'waste' };
				} else if (focusTarget.zone === 'tableau') {
					const column = board.tableau[focusTarget.col];
					if (column && column.length > 0 && isMovableTableauSuffix(column, focusTarget.cardIndex)) {
						source = { zone: 'tableau', col: focusTarget.col, cardIndex: focusTarget.cardIndex };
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

			// ArrowLeft / ArrowRight navigation
			if (key === 'ArrowLeft' || key === 'ArrowRight') {
				event.preventDefault();
				const delta = key === 'ArrowLeft' ? -1 : 1;

				if (focusTarget.zone === 'tableau') {
					const nextCol = (focusTarget.col + delta + TABLEAU_COUNT) % TABLEAU_COUNT;
					const nextLen = board.tableau[nextCol]?.length ?? 0;
					setFocusTarget({ zone: 'tableau', col: nextCol, cardIndex: Math.max(0, nextLen - 1) });
					return;
				}

				// Top row order: stock (0), waste (1), foundations (2..5)
				const topTotal = 2 + FRENCH_SUITS.length;
				const currentPos =
					focusTarget.zone === 'stock' ? 0 : focusTarget.zone === 'waste' ? 1 : 2 + focusTarget.suitIndex;
				const nextPos = (currentPos + delta + topTotal) % topTotal;

				if (nextPos === 0) {
					setFocusTarget({ zone: 'stock' });
				} else if (nextPos === 1) {
					setFocusTarget({ zone: 'waste' });
				} else {
					setFocusTarget({ zone: 'foundation', suitIndex: nextPos - 2 });
				}
				return;
			}

			if (key === 'ArrowUp') {
				event.preventDefault();
				if (focusTarget.zone === 'tableau') {
					const column = board.tableau[focusTarget.col] ?? [];
					const runStart = getMovableRunStartIndex(column);
					if (column.length > 0 && runStart !== -1 && focusTarget.cardIndex > runStart) {
						setFocusTarget({
							zone: 'tableau',
							col: focusTarget.col,
							cardIndex: focusTarget.cardIndex - 1,
						});
						return;
					}
					if (focusTarget.col === 0) {
						setFocusTarget({ zone: 'stock' });
					} else if (focusTarget.col <= 2) {
						setFocusTarget({ zone: 'waste' });
					} else {
						setFocusTarget({ zone: 'foundation', suitIndex: Math.min(3, focusTarget.col - 3) });
					}
				}
				return;
			}

			if (key === 'ArrowDown') {
				event.preventDefault();
				if (focusTarget.zone === 'stock') {
					const len = board.tableau[0]?.length ?? 0;
					setFocusTarget({ zone: 'tableau', col: 0, cardIndex: Math.max(0, len - 1) });
					return;
				}
				if (focusTarget.zone === 'waste') {
					const len = board.tableau[1]?.length ?? 0;
					setFocusTarget({ zone: 'tableau', col: 1, cardIndex: Math.max(0, len - 1) });
					return;
				}
				if (focusTarget.zone === 'foundation') {
					const col = Math.min(3 + focusTarget.suitIndex, TABLEAU_COUNT - 1);
					const len = board.tableau[col]?.length ?? 0;
					setFocusTarget({ zone: 'tableau', col, cardIndex: Math.max(0, len - 1) });
					return;
				}
				const column = board.tableau[focusTarget.col] ?? [];
				if (focusTarget.cardIndex < column.length - 1) {
					setFocusTarget({
						zone: 'tableau',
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
			handleActivateStock,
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

	const passesRemaining =
		board.maxStockPasses !== null ? Math.max(0, board.maxStockPasses - board.stockPasses) : null;

	const statusText =
		status === 'won'
			? t('status.solved')
			: status === 'deadlock'
				? t('status.deadlock')
				: autoCompleteAvailable
					? t('status.autoCompleteReady')
					: passesRemaining !== null
						? `${t('status.dealNumber', { seed: dealSeed })} · ${t('status.movesCount', { count: moveCount })} · ${t('status.passesRemaining', { count: passesRemaining })}`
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
					backHref={`/klondike/${activeLang}/`}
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
			<KlondikeBoard
				board={board}
				selection={selection}
				hintMove={hintMove}
				focusTarget={focusTarget}
				disabled={status !== 'playing' || isAutoCompleting || isModalOpen}
				onFocusChange={setFocusTarget}
				onActivateStock={handleActivateStock}
				onSelectWaste={handleSelectWaste}
				onSelectOrPlaceFoundation={handleSelectOrPlaceFoundation}
				onSelectOrPlaceTableau={handleSelectOrPlaceTableau}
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
					config={KLONDIKE_SETTINGS_CONFIG}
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
				statsHref={`/klondike/${activeLang}/stats`}
				medalsHref={`/klondike/${activeLang}/medals`}
				lobbyHref={`/klondike/${activeLang}/`}
			/>
		</GameLayout>
	);
}

export function KlondikeGame({ lang, rulesContent }: KlondikeGameProps): JSX.Element {
	const activeLang: SupportedLanguageCode = lang && isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;

	return (
		<I18nProvider language={activeLang}>
			<KlondikeGameInner activeLang={activeLang} rulesContent={rulesContent} />
		</I18nProvider>
	);
}
