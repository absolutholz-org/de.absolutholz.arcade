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
import type { FrenchCard } from '@arcade/lib-cards/french';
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
import { type JSX, type KeyboardEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { SPIDER_MEDAL_DEFINITIONS } from '../../config/medals';
import { SPIDER_SETTINGS_CONFIG } from '../../config/settings';
import { generateDeal } from '../../engine/generator';
import {
	canRedo,
	canUndo,
	createHistory,
	pushHistory,
	redoHistory,
	type SpiderHistoryState,
	undoHistory,
} from '../../engine/history';
import {
	abandonForNewDeal,
	clearActiveGame,
	loadActiveGame,
	loadLastConfig,
	loadSettings,
	recordSpiderRoundStats,
	restartSameDeal,
	saveActiveGame,
	saveLastConfig,
	saveSettings,
	shouldRecordAbandonLoss,
} from '../../engine/storage';
import {
	DEFAULT_SPIDER_SETTINGS,
	SPIDER_DIFFICULTIES,
	type SpiderBoardState,
	type SpiderDifficulty,
	type SpiderMove,
	type SpiderSessionSnapshot,
	type SpiderSettings,
	type SpiderStatus,
	TABLEAU_COUNT,
} from '../../engine/types';
import {
	applyMove,
	canDealRow,
	findHintMove,
	getMovableRunStartIndex,
	getRemainingDeals,
	hasAnyLegalMove,
	isMovableTableauSuffix,
	isWon,
	scoreTableauMove,
	validateMove,
} from '../../engine/validator';
import { type BoardFocusTarget, SpiderBoard, type SpiderDropTarget, type SpiderSelection } from './SpiderBoard';
import * as S from './SpiderGame.styles';

export interface SpiderGameProps {
	readonly lang?: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}

function isValidDifficulty(value: string | null): value is SpiderDifficulty {
	return value !== null && (SPIDER_DIFFICULTIES as readonly string[]).includes(value);
}

function findSmartMoveForSource(board: SpiderBoardState, source: SpiderSelection): SpiderMove | null {
	const column = board.tableau[source.col];
	if (!column || !isMovableTableauSuffix(column, source.cardIndex)) {
		return null;
	}

	let bestMove: SpiderMove | null = null;
	let bestScore = Number.NEGATIVE_INFINITY;

	for (let toCol = 0; toCol < TABLEAU_COUNT; toCol += 1) {
		if (toCol === source.col) continue;
		const candidate: Extract<SpiderMove, { readonly type: 'tableau-to-tableau' }> = {
			type: 'tableau-to-tableau',
			fromCol: source.col,
			cardIndex: source.cardIndex,
			toCol,
		};
		if (!validateMove(board, candidate).valid) {
			continue;
		}
		const score = scoreTableauMove(board, candidate);
		if (score > bestScore) {
			bestScore = score;
			bestMove = candidate;
		}
	}

	return bestMove;
}

function SpiderGameInner({
	activeLang,
	rulesContent,
}: {
	readonly activeLang: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}): JSX.Element {
	const { t } = useI18n('spider');
	const { t: tCommon } = useI18n('common');

	const [difficulty, setDifficulty] = useState<SpiderDifficulty>('easy');
	const [dealSeed, setDealSeed] = useState<number>(1);
	const [initialBoard, setInitialBoard] = useState<SpiderBoardState>(
		() => generateDeal('easy', { seed: 1, exactSeed: true }).board,
	);
	const [history, setHistory] = useState<SpiderHistoryState>(() => createHistory(initialBoard));
	const [status, setStatus] = useState<SpiderStatus>('playing');
	const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
	const [moveCount, setMoveCount] = useState<number>(0);
	const [dealsUsed, setDealsUsed] = useState<number>(0);
	const [settings, setSettings] = useState<SpiderSettings>(DEFAULT_SPIDER_SETTINGS);
	const [isPaused, setIsPaused] = useState<boolean>(false);
	const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
	const [isAbandonDialogOpen, setIsAbandonDialogOpen] = useState<boolean>(false);
	const [isHydrated, setIsHydrated] = useState<boolean>(false);

	const [selection, setSelection] = useState<SpiderSelection | null>(null);
	const [hintMove, setHintMove] = useState<SpiderMove | null>(null);
	const [focusTarget, setFocusTarget] = useState<BoardFocusTarget>({
		zone: 'tableau',
		col: 0,
		cardIndex: 5,
	});
	const [announcement, setAnnouncement] = useState<string>('');
	const winRecordedRef = useRef<boolean>(false);

	const board = history.present;
	const validationOptions = { requireNonEmptyToDeal: settings.requireNonEmptyToDeal };
	const isModalOpen = isPaused || isRulesOpen || isSettingsOpen || isAbandonDialogOpen || status === 'deadlock';
	useGameWakeLock(SPIDER_SETTINGS_CONFIG, status === 'playing' && !isModalOpen, settings);

	const buildSnapshot = useCallback(
		(overrides: Partial<SpiderSessionSnapshot> = {}): SpiderSessionSnapshot => ({
			schemaVersion: 1,
			difficulty,
			dealSeed,
			initialBoard,
			board,
			status,
			elapsedSeconds,
			moveCount,
			undoCount: history.undoCount,
			dealsUsed,
			updatedAt: Date.now(),
			...overrides,
		}),
		[board, dealSeed, dealsUsed, difficulty, elapsedSeconds, history.undoCount, initialBoard, moveCount, status],
	);

	const formatCardSpoken = useCallback(
		(card: FrenchCard): string =>
			tCommon('cards.labels.card', {
				rank: tCommon(`cards.ranks.${card.rank}` as 'cards.ranks.1'),
				suit: tCommon(`cards.suits.${card.suit}` as 'cards.suits.spades'),
			}),
		[tCommon],
	);

	const startFreshDeal = useCallback((nextDifficulty: SpiderDifficulty, explicitSeed?: number) => {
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
		setDealsUsed(0);
		setSelection(null);
		setHintMove(null);
		setIsPaused(false);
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
				setDealsUsed(savedGame.dealsUsed);
				setIsHydrated(true);
				return;
			}

			const targetDiff: SpiderDifficulty = isValidDifficulty(difficultyParam)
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
		(finalMoveCount: number, finalUndoCount: number, finalDealsUsed: number) => {
			if (winRecordedRef.current) return;
			winRecordedRef.current = true;
			setStatus('won');
			setSelection(null);
			setHintMove(null);
			playVictoryFanfare();
			triggerHaptic('success');
			setAnnouncement(t('aria.victoryAnnounce'));

			void clearActiveGame();
			void recordSpiderRoundStats({
				difficulty,
				won: true,
				playTimeSeconds: elapsedSeconds,
				moveCount: finalMoveCount,
				undoCount: finalUndoCount,
				completedSets: 8,
				dealsUsed: finalDealsUsed,
			});
			void recordGameResult(
				{
					gameId: 'spider',
					won: true,
					playTimeSeconds: elapsedSeconds,
					levelKey: difficulty,
					roundContext: {
						difficulty,
						undoCount: finalUndoCount,
					},
				},
				{ definitions: SPIDER_MEDAL_DEFINITIONS },
			);
		},
		[difficulty, elapsedSeconds, t],
	);

	const executeMove = useCallback(
		(move: SpiderMove): boolean => {
			const opts = { requireNonEmptyToDeal: settings.requireNonEmptyToDeal };
			const validation = validateMove(board, move, opts);
			if (!validation.valid) {
				playRegression();
				triggerHaptic('warning');
				if (validation.reason === 'empty-column-blocks-deal') {
					setAnnouncement(t('aria.dealBlockedEmptyColumn'));
				} else if (validation.reason === 'invalid-run') {
					setAnnouncement(t('aria.sameSuitRunRequired'));
				} else {
					setAnnouncement(t('aria.invalidMove'));
				}
				return false;
			}

			let movedLeadCard: FrenchCard | null = null;
			let movedCount = 1;
			let targetColLabel = '';

			if (move.type === 'tableau-to-tableau') {
				const sourceCol = board.tableau[move.fromCol] ?? [];
				movedLeadCard = sourceCol[move.cardIndex] ?? null;
				movedCount = sourceCol.length - move.cardIndex;
				targetColLabel = t('aria.tableauColumnLabel', { number: move.toCol + 1 });
			}

			const nextBoard = applyMove(board, move, opts);
			const newlyCompletedSets = nextBoard.completedSets - board.completedSets;
			const nextMoveCount = moveCount + 1;
			const nextDealsUsed = dealsUsed + (move.type === 'deal-row' ? 1 : 0);

			setHistory((prev) => pushHistory(prev, nextBoard));
			setMoveCount(nextMoveCount);
			setDealsUsed(nextDealsUsed);
			setSelection(null);
			setHintMove(null);

			if (newlyCompletedSets > 0) {
				playProgress(nextBoard.completedSets);
				triggerHaptic('success');
			} else if (move.type === 'deal-row') {
				playCardFlip();
				triggerHaptic('light');
			} else {
				playDrop();
				triggerHaptic('light');
			}

			if (isWon(nextBoard)) {
				finalizeVictory(nextMoveCount, history.undoCount, nextDealsUsed);
				return true;
			}

			if (!hasAnyLegalMove(nextBoard, opts)) {
				setStatus('deadlock');
				playRegression();
				setAnnouncement(t('aria.deadlockAnnounce'));
				return true;
			}

			if (newlyCompletedSets > 0) {
				const completedSuit = nextBoard.completedSuits[nextBoard.completedSuits.length - 1] ?? 'spades';
				const suitName = tCommon(`cards.suits.${completedSuit}` as 'cards.suits.spades');
				setAnnouncement(
					t('aria.completedSetAnnounce', {
						suit: suitName,
						count: nextBoard.completedSets,
					}),
				);
			} else if (move.type === 'deal-row') {
				setAnnouncement(t('aria.dealtRow'));
			} else if (movedCount > 1) {
				setAnnouncement(t('aria.movedStack', { count: movedCount, target: targetColLabel }));
			} else if (movedLeadCard) {
				setAnnouncement(
					t('aria.movedCard', {
						card: formatCardSpoken(movedLeadCard),
						target: targetColLabel,
					}),
				);
			}

			return true;
		},
		[
			board,
			dealsUsed,
			finalizeVictory,
			formatCardSpoken,
			history.undoCount,
			moveCount,
			settings.requireNonEmptyToDeal,
			t,
			tCommon,
		],
	);

	const handleActivateStock = useCallback(() => {
		if (status !== 'playing') return;
		executeMove({ type: 'deal-row' });
	}, [executeMove, status]);

	const selectSource = useCallback(
		(source: SpiderSelection) => {
			if (settings.tapToAutoMove) {
				const smartMove = findSmartMoveForSource(board, source);
				if (smartMove) {
					executeMove(smartMove);
					return;
				}
			}

			const column = board.tableau[source.col];
			const card = column?.[source.cardIndex];
			if (!column || !card) return;
			const count = column.length - source.cardIndex;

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

	const handleSelectOrPlaceTableau = useCallback(
		(col: number, cardIndex: number) => {
			if (status !== 'playing') return;
			const column = board.tableau[col];
			if (!column) return;

			if (selection) {
				if (selection.col === col && selection.cardIndex === cardIndex) {
					setSelection(null);
					setAnnouncement(t('aria.selectionCleared'));
					return;
				}
				const move: SpiderMove = {
					type: 'tableau-to-tableau',
					fromCol: selection.col,
					cardIndex: selection.cardIndex,
					toCol: col,
				};
				if (executeMove(move)) {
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
				triggerHaptic('warning');
				setAnnouncement(t('aria.sameSuitRunRequired'));
			}
		},
		[board.tableau, executeMove, selectSource, selection, status, t],
	);

	const handleDoubleClickCard = useCallback(
		(source: SpiderSelection) => {
			if (status !== 'playing') return;
			const smart = findSmartMoveForSource(board, source);
			if (smart) {
				executeMove(smart);
			}
		},
		[board, executeMove, status],
	);

	const handleDropMove = useCallback(
		(source: SpiderSelection, target: SpiderDropTarget) => {
			if (status !== 'playing') return;
			executeMove({
				type: 'tableau-to-tableau',
				fromCol: source.col,
				cardIndex: source.cardIndex,
				toCol: target.col,
			});
		},
		[executeMove, status],
	);

	const handleUndo = useCallback(() => {
		if (!canUndo(history)) return;
		setHistory((prev) => undoHistory(prev));
		if (status === 'deadlock') {
			setStatus('playing');
		}
		setSelection(null);
		setHintMove(null);
		playDrop();
	}, [history, status]);

	const handleRedo = useCallback(() => {
		if (!canRedo(history) || status !== 'playing') return;
		setHistory((prev) => redoHistory(prev));
		setSelection(null);
		setHintMove(null);
		playDrop();
	}, [history, status]);

	const handleHint = useCallback(() => {
		if (status !== 'playing') return;
		const move = findHintMove(board, { requireNonEmptyToDeal: settings.requireNonEmptyToDeal });
		if (move) {
			setHintMove(move);
			setSelection(null);
			setAnnouncement(t('status.hintApplied'));
			playPickup();
		} else {
			setAnnouncement(t('status.noHintAvailable'));
			playRegression();
		}
	}, [board, settings.requireNonEmptyToDeal, status, t]);

	// Restart Same Deal: resets current deal to move 0 WITHOUT recording a loss
	const handleRestartDeal = useCallback(async () => {
		const { snapshot: restarted } = await restartSameDeal(buildSnapshot());
		winRecordedRef.current = false;
		setHistory(createHistory(restarted.initialBoard));
		setStatus('playing');
		setElapsedSeconds(0);
		setMoveCount(0);
		setDealsUsed(0);
		setSelection(null);
		setHintMove(null);
		setIsPaused(false);
		playCardFlip();
	}, [buildSnapshot]);

	const confirmAndStartNewDeal = useCallback(async () => {
		const snapshot = buildSnapshot();
		const { recordedLoss } = await abandonForNewDeal(snapshot);
		if (recordedLoss) {
			await recordGameResult(
				{
					gameId: 'spider',
					won: false,
					playTimeSeconds: snapshot.elapsedSeconds,
					levelKey: snapshot.difficulty,
					roundContext: {
						difficulty: snapshot.difficulty,
						undoCount: snapshot.undoCount,
					},
				},
				{ definitions: SPIDER_MEDAL_DEFINITIONS },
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

	// Roving Focus Keyboard Controller
	const handleBoardKeyDown = useCallback(
		(event: KeyboardEvent<HTMLElement>) => {
			if (status !== 'playing' || isModalOpen) return;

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

			// 1-9 and 0 jump directly to columns 1-10
			if (/^[0-9]$/.test(key)) {
				event.preventDefault();
				const col = key === '0' ? 9 : Number.parseInt(key, 10) - 1;
				const len = board.tableau[col]?.length ?? 0;
				setFocusTarget({ zone: 'tableau', col, cardIndex: Math.max(0, len - 1) });
				return;
			}

			// Smart move: A or Shift+Enter
			if (key.toLowerCase() === 'a' || (key === 'Enter' && event.shiftKey)) {
				event.preventDefault();
				if (focusTarget.zone === 'tableau') {
					const column = board.tableau[focusTarget.col];
					if (column && column.length > 0 && isMovableTableauSuffix(column, focusTarget.cardIndex)) {
						const smart = findSmartMoveForSource(board, {
							zone: 'tableau',
							col: focusTarget.col,
							cardIndex: focusTarget.cardIndex,
						});
						if (smart) {
							executeMove(smart);
						} else {
							playRegression();
							setAnnouncement(t('aria.invalidMove'));
						}
					}
				}
				return;
			}

			if (key === 'ArrowLeft' || key === 'ArrowRight') {
				event.preventDefault();
				const delta = key === 'ArrowLeft' ? -1 : 1;
				if (focusTarget.zone === 'tableau') {
					const nextCol = (focusTarget.col + delta + TABLEAU_COUNT) % TABLEAU_COUNT;
					const nextLen = board.tableau[nextCol]?.length ?? 0;
					setFocusTarget({ zone: 'tableau', col: nextCol, cardIndex: Math.max(0, nextLen - 1) });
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
					setFocusTarget({ zone: 'stock' });
				}
				return;
			}

			if (key === 'ArrowDown') {
				event.preventDefault();
				if (focusTarget.zone === 'stock') {
					const lastCol = TABLEAU_COUNT - 1;
					const len = board.tableau[lastCol]?.length ?? 0;
					setFocusTarget({ zone: 'tableau', col: lastCol, cardIndex: Math.max(0, len - 1) });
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
			isModalOpen,
			selection,
			status,
			t,
		],
	);

	const remainingDeals = getRemainingDeals(board);
	const canDeal = status === 'playing' && canDealRow(board, validationOptions);

	const statusText =
		status === 'won'
			? t('status.solved')
			: status === 'deadlock'
				? t('status.deadlock')
				: `${t('status.setsProgress', { count: board.completedSets })} · ${t('status.movesCount', { count: moveCount })} · ${t('status.dealsRemaining', { count: remainingDeals })}`;

	const statusState = status === 'won' ? 'solved' : status === 'deadlock' ? 'danger' : 'default';

	const fullDifficultyLabel = t(`difficulty.${difficulty}`);
	const parenIndex = fullDifficultyLabel.indexOf(' (');
	const primaryDifficultyLabel = parenIndex === -1 ? fullDifficultyLabel : fullDifficultyLabel.slice(0, parenIndex);
	const difficultySuffix = parenIndex === -1 ? null : fullDifficultyLabel.slice(parenIndex);

	return (
		<GameLayout
			header={
				<GameHeader
					backHref={`/spider/${activeLang}/`}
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
					canUndo={canUndo(history)}
					undoLabel={t('controls.undo')}
					onRedo={handleRedo}
					canRedo={canRedo(history) && status === 'playing'}
					redoLabel={t('controls.redo')}
					onRestart={() => {
						void handleRestartDeal();
					}}
					canRestart={moveCount > 0}
					restartLabel={t('controls.restart')}
					onNewGame={handleRequestNewDeal}
					canNewGame
					newGameLabel={t('controls.newDeal')}
					requireConfirmation={false}
				>
					<GameControlButton
						type="button"
						disabled={status !== 'playing'}
						onClick={handleHint}
						aria-label={t('controls.hint')}
						title={t('controls.hint')}
						data-collapse-mobile="true"
					>
						<Icon name="lightbulb" size="sm" />
						<span>{t('controls.hint')}</span>
					</GameControlButton>
					<GameControlButton
						type="button"
						disabled={!canDeal && board.stock.length === 0}
						onClick={handleActivateStock}
						aria-label={t('controls.dealRow')}
						title={t('controls.dealRow')}
						data-collapse-mobile="true"
					>
						<Icon name="shuffle" size="sm" />
						<span>{t('controls.dealRow')}</span>
					</GameControlButton>
				</GameControlStrip>
			}
		>
			<SpiderBoard
				board={board}
				selection={selection}
				hintMove={hintMove}
				focusTarget={focusTarget}
				requireNonEmptyToDeal={settings.requireNonEmptyToDeal}
				disabled={status !== 'playing' || isModalOpen}
				onFocusChange={setFocusTarget}
				onActivateStock={handleActivateStock}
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
					config={SPIDER_SETTINGS_CONFIG}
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
				statsHref={`/spider/${activeLang}/stats`}
				medalsHref={`/spider/${activeLang}/medals`}
				lobbyHref={`/spider/${activeLang}/`}
			/>
		</GameLayout>
	);
}

export function SpiderGame({ lang, rulesContent }: SpiderGameProps): JSX.Element {
	const activeLang: SupportedLanguageCode = lang && isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;

	return (
		<I18nProvider language={activeLang}>
			<SpiderGameInner activeLang={activeLang} rulesContent={rulesContent} />
		</I18nProvider>
	);
}
