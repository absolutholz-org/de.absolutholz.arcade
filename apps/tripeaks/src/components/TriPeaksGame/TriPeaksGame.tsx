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
import { TRIPEAKS_MEDAL_DEFINITIONS } from '../../config/medals';
import { TRIPEAKS_SETTINGS_CONFIG } from '../../config/settings';
import { generateDeal } from '../../engine/generator';
import {
	canRedo,
	canUndo,
	createHistory,
	pushHistory,
	redoHistory,
	type TriPeaksHistoryState,
	undoHistory,
} from '../../engine/history';
import {
	abandonForNewDeal,
	clearActiveGame,
	loadActiveGame,
	loadLastConfig,
	loadSettings,
	recordTriPeaksRoundStats,
	restartSameDeal,
	saveActiveGame,
	saveLastConfig,
	saveSettings,
	shouldRecordAbandonLoss,
} from '../../engine/storage';
import {
	DEFAULT_TRIPEAKS_SETTINGS,
	TRIPEAKS_DIFFICULTIES,
	type TriPeaksBoardState,
	type TriPeaksDifficulty,
	type TriPeaksMove,
	type TriPeaksSessionSnapshot,
	type TriPeaksSettings,
	type TriPeaksStatus,
} from '../../engine/types';
import {
	applyMove,
	findHintMove,
	getTopWasteCard,
	hasAnyLegalMove,
	isSlotUncovered,
	isWon,
	validateMove,
} from '../../engine/validator';
import { type BoardFocusTarget, TriPeaksBoard } from './TriPeaksBoard';
import * as S from './TriPeaksGame.styles';

export interface TriPeaksGameProps {
	readonly lang?: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}

function isValidDifficulty(value: string | null): value is TriPeaksDifficulty {
	return value !== null && (TRIPEAKS_DIFFICULTIES as readonly string[]).includes(value);
}

function getFocusableTargets(board: TriPeaksBoardState): BoardFocusTarget[] {
	const targets: BoardFocusTarget[] = [];
	for (const slot of board.tableau) {
		if (slot.card?.faceUp && isSlotUncovered(board, slot.index)) {
			targets.push({ zone: 'tableau', slotIndex: slot.index });
		}
	}
	if (board.stock.length > 0) {
		targets.push({ zone: 'stock' });
	}
	return targets;
}

function getDefaultFocusTarget(board: TriPeaksBoardState): BoardFocusTarget {
	const targets = getFocusableTargets(board);
	return targets[0] ?? { zone: 'stock' };
}

function TriPeaksGameInner({
	activeLang,
	rulesContent,
}: {
	readonly activeLang: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}): JSX.Element {
	const { t } = useI18n('tripeaks');
	const { t: tCommon } = useI18n('common');

	const [difficulty, setDifficulty] = useState<TriPeaksDifficulty>('easy');
	const [dealSeed, setDealSeed] = useState<number>(1);
	const [initialBoard, setInitialBoard] = useState<TriPeaksBoardState>(
		() => generateDeal('easy', { seed: 1, exactSeed: true }).board,
	);
	const [history, setHistory] = useState<TriPeaksHistoryState>(() => createHistory(initialBoard));
	const [status, setStatus] = useState<TriPeaksStatus>('playing');
	const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
	const [moveCount, setMoveCount] = useState<number>(0);
	const [stockDraws, setStockDraws] = useState<number>(0);
	const [settings, setSettings] = useState<TriPeaksSettings>(DEFAULT_TRIPEAKS_SETTINGS);
	const [isPaused, setIsPaused] = useState<boolean>(false);
	const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
	const [isAbandonDialogOpen, setIsAbandonDialogOpen] = useState<boolean>(false);
	const [isHydrated, setIsHydrated] = useState<boolean>(false);

	const [hintMove, setHintMove] = useState<TriPeaksMove | null>(null);
	const [focusTarget, setFocusTarget] = useState<BoardFocusTarget>({ zone: 'tableau', slotIndex: 18 });
	const [announcement, setAnnouncement] = useState<string>('');
	const winRecordedRef = useRef<boolean>(false);

	const board = history.present;
	const isModalOpen = isPaused || isRulesOpen || isSettingsOpen || isAbandonDialogOpen || status === 'deadlock';
	useGameWakeLock(TRIPEAKS_SETTINGS_CONFIG, status === 'playing' && !isModalOpen, settings);

	const buildSnapshot = useCallback(
		(overrides: Partial<TriPeaksSessionSnapshot> = {}): TriPeaksSessionSnapshot => ({
			schemaVersion: 1,
			difficulty,
			dealSeed,
			initialBoard,
			board,
			status,
			elapsedSeconds,
			moveCount,
			undoCount: history.undoCount,
			stockDraws,
			updatedAt: Date.now(),
			...overrides,
		}),
		[board, dealSeed, difficulty, elapsedSeconds, history.undoCount, initialBoard, moveCount, status, stockDraws],
	);

	const formatCardSpoken = useCallback(
		(card: FrenchCard): string =>
			tCommon('cards.labels.card', {
				rank: tCommon(`cards.ranks.${card.rank}` as 'cards.ranks.1'),
				suit: tCommon(`cards.suits.${card.suit}` as 'cards.suits.spades'),
			}),
		[tCommon],
	);

	const startFreshDeal = useCallback((nextDifficulty: TriPeaksDifficulty, explicitSeed?: number) => {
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
		setStockDraws(0);
		setHintMove(null);
		setIsPaused(false);
		setIsAbandonDialogOpen(false);
		setFocusTarget(getDefaultFocusTarget(deal.board));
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
				setStockDraws(savedGame.stockDraws);
				setFocusTarget(getDefaultFocusTarget(savedGame.board));
				setIsHydrated(true);
				return;
			}

			const targetDiff: TriPeaksDifficulty = isValidDifficulty(difficultyParam)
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
		(finalBoard: TriPeaksBoardState, finalMoveCount: number, finalUndoCount: number, finalStockDraws: number) => {
			if (winRecordedRef.current) return;
			winRecordedRef.current = true;
			setStatus('won');
			setHintMove(null);
			playVictoryFanfare();
			triggerHaptic('success');
			setAnnouncement(t('aria.victoryAnnounce'));

			void clearActiveGame();
			void recordTriPeaksRoundStats({
				difficulty,
				won: true,
				playTimeSeconds: elapsedSeconds,
				moveCount: finalMoveCount,
				undoCount: finalUndoCount,
				maxStreak: finalBoard.maxStreak,
				peaksCleared: finalBoard.peaksCleared,
				stockDraws: finalStockDraws,
			});
			void recordGameResult(
				{
					gameId: 'tripeaks',
					won: true,
					playTimeSeconds: elapsedSeconds,
					levelKey: difficulty,
					roundContext: {
						difficulty,
						undoCount: finalUndoCount,
						maxStreak: finalBoard.maxStreak,
					},
				},
				{ definitions: TRIPEAKS_MEDAL_DEFINITIONS },
			);
		},
		[difficulty, elapsedSeconds, t],
	);

	const executeMove = useCallback(
		(move: TriPeaksMove): boolean => {
			const validation = validateMove(board, move);
			if (!validation.valid) {
				playRegression();
				triggerHaptic('warning');
				if (move.type === 'play-card' && validation.reason === 'rank-mismatch' && !board.allowWrap) {
					const topWaste = getTopWasteCard(board);
					const card = board.tableau[move.slotIndex]?.card;
					if (
						topWaste &&
						card &&
						((card.rank === 1 && topWaste.rank === 13) || (card.rank === 13 && topWaste.rank === 1))
					) {
						setAnnouncement(t('aria.noWrapBlocked'));
						return false;
					}
				}
				setAnnouncement(t('aria.invalidMove'));
				return false;
			}

			const playedCard =
				move.type === 'play-card'
					? (board.tableau[move.slotIndex]?.card ?? null)
					: (board.stock[board.stock.length - 1] ?? null);

			const nextBoard = applyMove(board, move);
			const peakNewlyCleared = nextBoard.peaksCleared > board.peaksCleared;
			const nextMoveCount = moveCount + 1;
			const nextStockDraws = stockDraws + (move.type === 'draw-stock' ? 1 : 0);

			setHistory((prev) => pushHistory(prev, nextBoard));
			setMoveCount(nextMoveCount);
			setStockDraws(nextStockDraws);
			setHintMove(null);

			// Keep roving focus on a valid uncovered target after a tableau card is cleared
			if (move.type === 'play-card') {
				setFocusTarget(getDefaultFocusTarget(nextBoard));
			}

			if (peakNewlyCleared) {
				playProgress(nextBoard.peaksCleared);
				triggerHaptic('success');
			} else if (move.type === 'draw-stock') {
				playCardFlip();
				triggerHaptic('light');
			} else {
				playDrop();
				triggerHaptic('light');
			}

			if (isWon(nextBoard)) {
				finalizeVictory(nextBoard, nextMoveCount, history.undoCount, nextStockDraws);
				return true;
			}

			if (!hasAnyLegalMove(nextBoard)) {
				setStatus('deadlock');
				playRegression();
				setAnnouncement(t('aria.deadlockAnnounce'));
				return true;
			}

			if (peakNewlyCleared) {
				setAnnouncement(t('aria.peakCleared', { count: nextBoard.peaksCleared }));
			} else if (move.type === 'draw-stock' && playedCard) {
				setAnnouncement(t('aria.drewCard', { card: formatCardSpoken(playedCard) }));
			} else if (playedCard) {
				if (nextBoard.streak >= 2) {
					setAnnouncement(
						t('aria.playedCardStreak', {
							card: formatCardSpoken(playedCard),
							streak: nextBoard.streak,
						}),
					);
				} else {
					setAnnouncement(t('aria.playedCard', { card: formatCardSpoken(playedCard) }));
				}
			}

			return true;
		},
		[board, finalizeVictory, formatCardSpoken, history.undoCount, moveCount, stockDraws, t],
	);

	const handlePlayCard = useCallback(
		(slotIndex: number) => {
			if (status !== 'playing') return;
			executeMove({ type: 'play-card', slotIndex });
		},
		[executeMove, status],
	);

	const handleDrawStock = useCallback(() => {
		if (status !== 'playing') return;
		executeMove({ type: 'draw-stock' });
	}, [executeMove, status]);

	const handleUndo = useCallback(() => {
		if (!canUndo(history)) return;
		const nextHistory = undoHistory(history);
		setHistory(nextHistory);
		if (status === 'deadlock') {
			setStatus('playing');
		}
		setHintMove(null);
		setFocusTarget(getDefaultFocusTarget(nextHistory.present));
		playDrop();
	}, [history, status]);

	const handleRedo = useCallback(() => {
		if (!canRedo(history) || status !== 'playing') return;
		const nextHistory = redoHistory(history);
		setHistory(nextHistory);
		setHintMove(null);
		setFocusTarget(getDefaultFocusTarget(nextHistory.present));
		playDrop();
	}, [history, status]);

	const handleHint = useCallback(() => {
		if (status !== 'playing') return;
		const move = findHintMove(board);
		if (move) {
			setHintMove(move);
			setAnnouncement(t('status.hintApplied'));
			playPickup();
		} else {
			setAnnouncement(t('status.noHintAvailable'));
			playRegression();
		}
	}, [board, status, t]);

	// Restart Same Deal: resets current deal to move 0 WITHOUT recording a loss
	const handleRestartDeal = useCallback(async () => {
		const { snapshot: restarted } = await restartSameDeal(buildSnapshot());
		winRecordedRef.current = false;
		setHistory(createHistory(restarted.initialBoard));
		setStatus('playing');
		setElapsedSeconds(0);
		setMoveCount(0);
		setStockDraws(0);
		setHintMove(null);
		setIsPaused(false);
		setFocusTarget(getDefaultFocusTarget(restarted.initialBoard));
		playCardFlip();
	}, [buildSnapshot]);

	const confirmAndStartNewDeal = useCallback(async () => {
		const snapshot = buildSnapshot();
		const { recordedLoss } = await abandonForNewDeal(snapshot);
		if (recordedLoss) {
			await recordGameResult(
				{
					gameId: 'tripeaks',
					won: false,
					playTimeSeconds: snapshot.elapsedSeconds,
					levelKey: snapshot.difficulty,
					roundContext: {
						difficulty: snapshot.difficulty,
						undoCount: snapshot.undoCount,
						maxStreak: snapshot.board.maxStreak,
					},
				},
				{ definitions: TRIPEAKS_MEDAL_DEFINITIONS },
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

	// Keyboard controller across uncovered pyramid cards and stock pile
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
				if (hintMove) {
					setHintMove(null);
				}
				return;
			}

			if (key.toLowerCase() === 'd') {
				event.preventDefault();
				handleDrawStock();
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

			if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
				event.preventDefault();
				const targets = getFocusableTargets(board);
				if (targets.length === 0) return;

				const currentIndex = targets.findIndex((candidate) => {
					if (candidate.zone !== focusTarget.zone) return false;
					if (candidate.zone === 'stock') return true;
					return focusTarget.zone === 'tableau' && candidate.slotIndex === focusTarget.slotIndex;
				});

				const delta = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
				const nextIndex = currentIndex === -1 ? 0 : (currentIndex + delta + targets.length) % targets.length;
				const nextTarget = targets[nextIndex];
				if (nextTarget) {
					setFocusTarget(nextTarget);
				}
			}
		},
		[board, focusTarget, handleDrawStock, handleHint, handleRedo, handleUndo, hintMove, isModalOpen, status],
	);

	const statusText =
		status === 'won'
			? t('status.solved')
			: status === 'deadlock'
				? t('status.deadlock')
				: `${t('status.peaksProgress', { count: board.peaksCleared })} · ${t('status.streakCount', { count: board.streak })} · ${t('status.movesCount', { count: moveCount })}`;

	const statusState = status === 'won' ? 'solved' : status === 'deadlock' ? 'danger' : 'default';

	const fullTitle = t('title');
	const titleSpaceIndex = fullTitle.indexOf(' ');
	const shortTitle = titleSpaceIndex === -1 ? fullTitle : fullTitle.slice(0, titleSpaceIndex);
	const titleSuffix = titleSpaceIndex === -1 ? null : fullTitle.slice(titleSpaceIndex);

	const fullDifficultyLabel = t(`difficulty.${difficulty}`);
	const parenIndex = fullDifficultyLabel.indexOf(' (');
	const primaryDifficultyLabel = parenIndex === -1 ? fullDifficultyLabel : fullDifficultyLabel.slice(0, parenIndex);
	const difficultySuffix = parenIndex === -1 ? null : fullDifficultyLabel.slice(parenIndex);

	return (
		<GameLayout
			header={
				<GameHeader
					backHref={`/tripeaks/${activeLang}/`}
					backLabel={t('controls.backToLobby')}
					title={
						<>
							{shortTitle}
							{titleSuffix && <S.MobileHiddenSuffix>{titleSuffix}</S.MobileHiddenSuffix>} ·{' '}
							{primaryDifficultyLabel}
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
						disabled={status !== 'playing' || board.stock.length === 0}
						onClick={handleDrawStock}
						aria-label={t('controls.drawStock')}
						title={t('controls.drawStock')}
						data-collapse-mobile="true"
					>
						<Icon name="shuffle" size="sm" />
						<span>{t('controls.drawStock')}</span>
					</GameControlButton>
				</GameControlStrip>
			}
		>
			<TriPeaksBoard
				board={board}
				hintMove={hintMove}
				focusTarget={focusTarget}
				disabled={status !== 'playing' || isModalOpen}
				onFocusChange={setFocusTarget}
				onPlayCard={handlePlayCard}
				onDrawStock={handleDrawStock}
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
					config={TRIPEAKS_SETTINGS_CONFIG}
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
				stats={[
					{ label: t('victory.maxStreak'), value: board.maxStreak },
					{ label: t('victory.undos'), value: history.undoCount },
				]}
				primaryAction="playAgain"
				onPlayAgain={() => startFreshDeal(difficulty)}
				playAgainLabel={t('victory.playAgain')}
				statsHref={`/tripeaks/${activeLang}/stats`}
				medalsHref={`/tripeaks/${activeLang}/medals`}
				lobbyHref={`/tripeaks/${activeLang}/`}
			/>
		</GameLayout>
	);
}

export function TriPeaksGame({ lang, rulesContent }: TriPeaksGameProps): JSX.Element {
	const activeLang: SupportedLanguageCode = lang && isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;

	return (
		<I18nProvider language={activeLang}>
			<TriPeaksGameInner activeLang={activeLang} rulesContent={rulesContent} />
		</I18nProvider>
	);
}
