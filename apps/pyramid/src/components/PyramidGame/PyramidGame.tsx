import {
	initAudioSync,
	playCardFlip,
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
import { Badge } from '@arcade/lib-ui/components/Badge';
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
import { PYRAMID_MEDAL_DEFINITIONS } from '../../config/medals';
import { PYRAMID_SETTINGS_CONFIG } from '../../config/settings';
import { generateDeal } from '../../engine/generator';
import {
	canRedo,
	canUndo,
	createHistory,
	type PyramidHistoryState,
	pushHistory,
	redoHistory,
	undoHistory,
} from '../../engine/history';
import {
	abandonForNewDeal,
	clearActiveGame,
	loadActiveGame,
	loadLastConfig,
	loadSettings,
	recordPyramidRoundStats,
	restartSameDeal,
	saveActiveGame,
	saveLastConfig,
	saveSettings,
	shouldRecordAbandonLoss,
} from '../../engine/storage';
import {
	DEFAULT_PYRAMID_SETTINGS,
	PYRAMID_DIFFICULTIES,
	PYRAMID_ROWS,
	type PyramidBoardState,
	type PyramidCardLocation,
	type PyramidDifficulty,
	type PyramidMove,
	type PyramidSessionSnapshot,
	type PyramidSettings,
	type PyramidStatus,
} from '../../engine/types';
import {
	applyMove,
	canDrawStock,
	canRecycleStock,
	checkWin,
	getLegalMoves,
	isExposed,
	isKing,
	validateMove,
} from '../../engine/validator';
import { PyramidBoard, type PyramidFocusTarget } from './PyramidBoard';
import * as S from './PyramidGame.styles';

export interface PyramidGameProps {
	readonly lang?: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}

function isValidDifficulty(value: string | null): value is PyramidDifficulty {
	return value !== null && (PYRAMID_DIFFICULTIES as readonly string[]).includes(value);
}

function getCardAtLocation(board: PyramidBoardState, location: PyramidCardLocation): FrenchCard | null {
	if (location.zone === 'pyramid') {
		const card = board.pyramid[location.index];
		return card && !card.removed ? card : null;
	}
	if (location.zone === 'waste') {
		return board.waste[board.waste.length - 1] ?? null;
	}
	return board.stock[board.stock.length - 1] ?? null;
}

function getDefaultFocusTarget(board: PyramidBoardState): PyramidFocusTarget {
	for (let index = board.pyramid.length - 1; index >= 0; index -= 1) {
		if (isExposed(board, index)) {
			return { zone: 'pyramid', index };
		}
	}
	return { zone: 'stock' };
}

function pickBestHintMove(board: PyramidBoardState): PyramidMove | null {
	const moves = getLegalMoves(board);
	if (moves.length === 0) return null;

	// Prefer removing pyramid pairs/Kings over waste-only or stock draw/recycle
	const pyramidKing = moves.find((m) => m.type === 'remove-king' && m.source.zone === 'pyramid');
	if (pyramidKing) return pyramidKing;

	const pyramidPair = moves.find(
		(m) => m.type === 'remove-pair' && m.first.zone === 'pyramid' && m.second.zone === 'pyramid',
	);
	if (pyramidPair) return pyramidPair;

	const pyramidWastePair = moves.find(
		(m) => m.type === 'remove-pair' && (m.first.zone === 'pyramid' || m.second.zone === 'pyramid'),
	);
	if (pyramidWastePair) return pyramidWastePair;

	const wasteKing = moves.find((m) => m.type === 'remove-king');
	if (wasteKing) return wasteKing;

	return moves[0] ?? null;
}

function PyramidGameContent({ rulesContent }: { readonly rulesContent?: ReactNode }): JSX.Element {
	const { t, language } = useI18n('pyramid');
	const { t: tCommon } = useI18n('common');

	const [initialized, setInitialized] = useState(false);
	const [difficulty, setDifficulty] = useState<PyramidDifficulty>('medium');
	const [dealSeed, setDealSeed] = useState<number>(1);
	const [initialBoard, setInitialBoard] = useState<PyramidBoardState>(
		() => generateDeal('medium', { seed: 1 }).board,
	);
	const [history, setHistory] = useState<PyramidHistoryState>(() => createHistory(initialBoard));
	const [status, setStatus] = useState<PyramidStatus>('playing');
	const [elapsedSeconds, setElapsedSeconds] = useState(0);
	const [stockRecycles, setStockRecycles] = useState(0);
	const [settings, setSettings] = useState<PyramidSettings>(DEFAULT_PYRAMID_SETTINGS);

	const [selection, setSelection] = useState<PyramidCardLocation | null>(null);
	const [hintMove, setHintMove] = useState<PyramidMove | null>(null);
	const [focusTarget, setFocusTarget] = useState<PyramidFocusTarget>({ zone: 'pyramid', index: 21 });
	const [liveAnnouncement, setLiveAnnouncement] = useState('');

	const [isPaused, setIsPaused] = useState(false);
	const [isRulesOpen, setIsRulesOpen] = useState(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [isAbandonDialogOpen, setIsAbandonDialogOpen] = useState(false);
	const [isDeadlockDialogOpen, setIsDeadlockDialogOpen] = useState(false);

	const victoryRecordedRef = useRef(false);
	const board = history.present;
	const moveCount = board.moveCount;
	const isOverlayOpen = isPaused || isRulesOpen || isSettingsOpen || isAbandonDialogOpen || isDeadlockDialogOpen;
	const isInteractive = initialized && status === 'playing' && !isOverlayOpen;

	useGameWakeLock(PYRAMID_SETTINGS_CONFIG, status === 'playing' && !isOverlayOpen, settings);

	const formatCardName = useCallback(
		(card: FrenchCard): string =>
			tCommon('cards.labels.card', {
				rank: tCommon(`cards.ranks.${card.rank}` as 'cards.ranks.1'),
				suit: tCommon(`cards.suits.${card.suit}` as 'cards.suits.spades'),
			}),
		[tCommon],
	);

	const buildSnapshot = useCallback(
		(overrides: Partial<PyramidSessionSnapshot> = {}): PyramidSessionSnapshot => ({
			schemaVersion: 1,
			difficulty,
			dealSeed,
			initialBoard,
			board,
			status,
			elapsedSeconds,
			moveCount: board.moveCount,
			undoCount: history.undoCount,
			removedCount: board.removedCount,
			score: board.score,
			stockRecycles,
			updatedAt: Date.now(),
			...overrides,
		}),
		[board, dealSeed, difficulty, elapsedSeconds, history.undoCount, initialBoard, status, stockRecycles],
	);

	const startNewDeal = useCallback(
		(targetDifficulty: PyramidDifficulty, explicitSeed?: number, activeSettings: PyramidSettings = settings) => {
			const dealt = generateDeal(targetDifficulty, {
				seed: explicitSeed,
				settings: activeSettings,
			});
			victoryRecordedRef.current = false;
			setDifficulty(targetDifficulty);
			setDealSeed(dealt.seed);
			setInitialBoard(dealt.board);
			setHistory(createHistory(dealt.board));
			setStatus(dealt.board.status);
			setElapsedSeconds(0);
			setStockRecycles(0);
			setSelection(null);
			setHintMove(null);
			setIsPaused(false);
			setIsDeadlockDialogOpen(dealt.board.status === 'deadlock');
			setFocusTarget(getDefaultFocusTarget(dealt.board));
			void saveLastConfig({ difficulty: targetDifficulty });
		},
		[settings],
	);

	// Initial hydration
	useEffect(() => {
		initAudioSync();

		async function hydrate() {
			const [loadedSettings, savedGame, lastConfig] = await Promise.all([
				loadSettings(),
				loadActiveGame(),
				loadLastConfig(),
			]);
			setSettings(loadedSettings);

			const params = new URLSearchParams(window.location.search);
			const urlDifficulty = params.get('difficulty');
			const urlSeed = parseDealSeed(params.get('seed'));
			const forceNew = params.get('new') === 'true';
			const forceResume = params.get('resume') === 'true';

			const shouldResume =
				!forceNew &&
				urlSeed === null &&
				savedGame !== null &&
				savedGame.status === 'playing' &&
				(forceResume || !isValidDifficulty(urlDifficulty) || savedGame.difficulty === urlDifficulty);

			if (shouldResume && savedGame) {
				victoryRecordedRef.current = false;
				setDifficulty(savedGame.difficulty);
				setDealSeed(savedGame.dealSeed);
				setInitialBoard(savedGame.initialBoard);
				setHistory(createHistory(savedGame.board));
				setStatus(savedGame.status);
				setElapsedSeconds(savedGame.elapsedSeconds);
				setStockRecycles(savedGame.stockRecycles);
				setFocusTarget(getDefaultFocusTarget(savedGame.board));
				setInitialized(true);
				return;
			}

			const targetDiff: PyramidDifficulty = isValidDifficulty(urlDifficulty)
				? urlDifficulty
				: (lastConfig?.difficulty ?? 'medium');
			startNewDeal(targetDiff, urlSeed ?? undefined, loadedSettings);
			setInitialized(true);
		}

		void hydrate();
	}, [startNewDeal]);

	// Timer tick
	useEffect(() => {
		if (!isInteractive) return;
		const timerId = window.setInterval(() => {
			setElapsedSeconds((prev) => prev + 1);
		}, 1000);
		return () => window.clearInterval(timerId);
	}, [isInteractive]);

	// Persist active session
	useEffect(() => {
		if (!initialized || status === 'won' || status === 'abandoned') return;
		void saveActiveGame(buildSnapshot());
	}, [buildSnapshot, initialized, status]);

	const handleVictory = useCallback(
		async (wonBoard: PyramidBoardState, finalUndoCount: number, finalRecycles: number) => {
			if (victoryRecordedRef.current) return;
			victoryRecordedRef.current = true;
			playVictoryFanfare();
			triggerHaptic('success');
			setLiveAnnouncement(t('aria.victoryAnnounce', { moves: wonBoard.moveCount }));

			await Promise.all([
				recordPyramidRoundStats({
					difficulty,
					won: true,
					playTimeSeconds: elapsedSeconds,
					moveCount: wonBoard.moveCount,
					undoCount: finalUndoCount,
					removedCount: wonBoard.removedCount,
					score: wonBoard.score,
					stockRecycles: finalRecycles,
				}),
				recordGameResult(
					{
						gameId: 'pyramid',
						won: true,
						playTimeSeconds: elapsedSeconds,
						levelKey: difficulty,
						roundContext: {
							difficulty,
							undoCount: finalUndoCount,
							stockRecycles: finalRecycles,
						},
					},
					{ definitions: PYRAMID_MEDAL_DEFINITIONS },
				),
				clearActiveGame(),
			]);
		},
		[difficulty, elapsedSeconds, t],
	);

	const executeMove = useCallback(
		(move: PyramidMove, announcement: string): boolean => {
			const validation = validateMove(board, move);
			if (!validation.valid) {
				playRegression();
				triggerHaptic('light');
				if (validation.reason === 'pass-limit-reached') {
					setLiveAnnouncement(t('aria.passLimitReached'));
				} else {
					setLiveAnnouncement(t('aria.invalidPair'));
				}
				return false;
			}

			const nextBoard = applyMove(board, move);
			const nextRecycles = move.type === 'recycle-stock' ? stockRecycles + 1 : stockRecycles;

			setHistory((prev) => pushHistory(prev, nextBoard));
			setSelection(null);
			setHintMove(null);
			setStockRecycles(nextRecycles);
			setStatus(nextBoard.status);

			if (move.type === 'draw-stock' || move.type === 'recycle-stock') {
				playCardFlip();
				triggerHaptic('light');
			} else {
				playProgress(nextBoard.removedCount);
				triggerHaptic('medium');
			}

			if (checkWin(nextBoard)) {
				void handleVictory(nextBoard, history.undoCount, nextRecycles);
			} else if (nextBoard.status === 'deadlock') {
				setIsDeadlockDialogOpen(true);
				setLiveAnnouncement(t('aria.deadlockAnnounce'));
			} else {
				setLiveAnnouncement(announcement);
			}

			return true;
		},
		[board, handleVictory, history.undoCount, stockRecycles, t],
	);

	const handleActivateCardLocation = useCallback(
		(location: PyramidCardLocation) => {
			if (!isInteractive) return;
			const clickedCard = getCardAtLocation(board, location);
			if (!clickedCard) return;

			// One-tap King removal when setting is enabled
			if (settings.tapToRemoveKings && isKing(clickedCard)) {
				executeMove(
					{ type: 'remove-king', source: location },
					t('aria.removedKing', { card: formatCardName(clickedCard) }),
				);
				return;
			}

			// Clicking the currently selected card: remove if King, otherwise deselect
			if (
				selection &&
				selection.zone === location.zone &&
				(selection.zone !== 'pyramid' || (location.zone === 'pyramid' && selection.index === location.index))
			) {
				if (isKing(clickedCard)) {
					executeMove(
						{ type: 'remove-king', source: location },
						t('aria.removedKing', { card: formatCardName(clickedCard) }),
					);
					return;
				}
				setSelection(null);
				setHintMove(null);
				setLiveAnnouncement(t('aria.selectionCleared'));
				return;
			}

			// If another card is already selected, try pairing
			if (selection) {
				const selectedCard = getCardAtLocation(board, selection);
				if (selectedCard) {
					const pairMove: PyramidMove = {
						type: 'remove-pair',
						first: selection,
						second: location,
					};
					if (validateMove(board, pairMove).valid) {
						executeMove(
							pairMove,
							t('aria.removedPair', {
								first: formatCardName(selectedCard),
								second: formatCardName(clickedCard),
							}),
						);
						return;
					}
				}
			}

			// Otherwise select the clicked card
			playPickup();
			triggerHaptic('light');
			setSelection(location);
			setHintMove(null);
			setLiveAnnouncement(t('aria.selectedCard', { card: formatCardName(clickedCard) }));
		},
		[board, executeMove, formatCardName, isInteractive, selection, settings.tapToRemoveKings, t],
	);

	const handleActivateStock = useCallback(() => {
		if (!isInteractive) return;
		if (canDrawStock(board)) {
			const topCard = board.stock[board.stock.length - 1];
			executeMove(
				{ type: 'draw-stock' },
				topCard ? t('aria.drewFromStock', { card: formatCardName(topCard) }) : '',
			);
			return;
		}
		if (canRecycleStock(board)) {
			executeMove({ type: 'recycle-stock' }, t('aria.recycledStock'));
			return;
		}
		playRegression();
		setLiveAnnouncement(t('aria.passLimitReached'));
	}, [board, executeMove, formatCardName, isInteractive, t]);

	const handleUndo = useCallback(() => {
		if (!canUndo(history)) return;
		const nextHistory = undoHistory(history);
		setHistory(nextHistory);
		setSelection(null);
		setHintMove(null);
		setStatus(nextHistory.present.status);
		setIsDeadlockDialogOpen(false);
		playRegression();
		triggerHaptic('light');
	}, [history]);

	const handleRedo = useCallback(() => {
		if (!canRedo(history)) return;
		const nextHistory = redoHistory(history);
		setHistory(nextHistory);
		setSelection(null);
		setHintMove(null);
		setStatus(nextHistory.present.status);
		setIsDeadlockDialogOpen(nextHistory.present.status === 'deadlock');
		playPickup();
		triggerHaptic('light');
	}, [history]);

	const handleHint = useCallback(() => {
		if (!isInteractive) return;
		const best = pickBestHintMove(board);
		if (!best) {
			setLiveAnnouncement(t('status.noHintAvailable'));
			return;
		}
		setHintMove(best);
		playPickup();
		setLiveAnnouncement(t('status.hintApplied'));
	}, [board, isInteractive, t]);

	const handleRestartSameDeal = useCallback(async () => {
		const snapshot = buildSnapshot();
		const { snapshot: restarted } = await restartSameDeal(snapshot);
		victoryRecordedRef.current = false;
		setHistory(createHistory(restarted.board));
		setStatus('playing');
		setElapsedSeconds(0);
		setStockRecycles(0);
		setSelection(null);
		setHintMove(null);
		setIsPaused(false);
		setIsDeadlockDialogOpen(false);
		setFocusTarget(getDefaultFocusTarget(restarted.board));
		playCardFlip();
	}, [buildSnapshot]);

	const confirmAndStartNewDeal = useCallback(async () => {
		setIsAbandonDialogOpen(false);
		setIsDeadlockDialogOpen(false);
		await abandonForNewDeal(buildSnapshot());
		startNewDeal(difficulty);
	}, [buildSnapshot, difficulty, startNewDeal]);

	const handleRequestNewDeal = useCallback(() => {
		const snapshot = buildSnapshot();
		if (shouldRecordAbandonLoss(snapshot, 'new-deal') && settings.confirmDealAbandon) {
			setIsAbandonDialogOpen(true);
			return;
		}
		void confirmAndStartNewDeal();
	}, [buildSnapshot, confirmAndStartNewDeal, settings.confirmDealAbandon]);

	const handleSettingsChange = useCallback((nextSettings: PyramidSettings) => {
		setSettings(nextSettings);
		void saveSettings(nextSettings);
	}, []);

	// Keyboard navigation inside the board
	const handleBoardKeyDown = useCallback(
		(event: KeyboardEvent<HTMLElement>) => {
			if (!isInteractive) return;

			const key = event.key;
			if (key === 'Escape') {
				if (selection || hintMove) {
					event.preventDefault();
					setSelection(null);
					setHintMove(null);
					setLiveAnnouncement(t('aria.selectionCleared'));
				}
				return;
			}

			if (key === 'ArrowLeft' || key === 'ArrowRight') {
				event.preventDefault();
				const delta = key === 'ArrowLeft' ? -1 : 1;

				if (focusTarget.zone === 'stock' || focusTarget.zone === 'waste') {
					const hasWaste = board.waste.length > 0;
					if (focusTarget.zone === 'stock' && hasWaste) {
						setFocusTarget({ zone: 'waste' });
					} else if (focusTarget.zone === 'waste') {
						setFocusTarget({ zone: 'stock' });
					}
					return;
				}

				const exposedIndices: number[] = [];
				for (let index = 0; index < board.pyramid.length; index += 1) {
					if (isExposed(board, index)) {
						exposedIndices.push(index);
					}
				}
				if (exposedIndices.length === 0) return;

				const currentPos = exposedIndices.indexOf(focusTarget.index);
				const nextPos =
					currentPos === -1 ? 0 : (currentPos + delta + exposedIndices.length) % exposedIndices.length;
				const nextIndex = exposedIndices[nextPos];
				if (nextIndex !== undefined) {
					setFocusTarget({ zone: 'pyramid', index: nextIndex });
				}
				return;
			}

			if (key === 'ArrowUp' || key === 'ArrowDown') {
				event.preventDefault();
				const exposedByRow: number[][] = Array.from({ length: PYRAMID_ROWS }, () => []);
				for (const card of board.pyramid) {
					if (isExposed(board, card.index)) {
						exposedByRow[card.row]?.push(card.index);
					}
				}
				const nonEmptyRows = exposedByRow.filter((r) => r.length > 0);

				if (focusTarget.zone === 'stock' || focusTarget.zone === 'waste') {
					if (key === 'ArrowUp' && nonEmptyRows.length > 0) {
						const bottomRow = nonEmptyRows[nonEmptyRows.length - 1] as number[];
						setFocusTarget({ zone: 'pyramid', index: bottomRow[0] as number });
					}
					return;
				}

				const currentCard = board.pyramid[focusTarget.index];
				const currentRow = currentCard?.row ?? PYRAMID_ROWS - 1;
				const rowIdx = nonEmptyRows.findIndex((r) => board.pyramid[r[0] as number]?.row === currentRow);

				if (key === 'ArrowDown') {
					if (rowIdx !== -1 && rowIdx < nonEmptyRows.length - 1) {
						const targetRow = nonEmptyRows[rowIdx + 1] as number[];
						setFocusTarget({ zone: 'pyramid', index: targetRow[0] as number });
					} else {
						setFocusTarget({ zone: 'stock' });
					}
				} else if (rowIdx > 0) {
					const targetRow = nonEmptyRows[rowIdx - 1] as number[];
					setFocusTarget({ zone: 'pyramid', index: targetRow[0] as number });
				}
			}
		},
		[board, focusTarget, hintMove, isInteractive, selection, t],
	);

	// Global keyboard shortcuts
	useEffect(() => {
		const onWindowKeyDown = (event: globalThis.KeyboardEvent) => {
			if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
				return;
			}

			const mod = event.metaKey || event.ctrlKey;
			const lower = event.key.toLowerCase();

			if (mod && lower === 'z' && !event.shiftKey) {
				event.preventDefault();
				handleUndo();
				return;
			}
			if ((mod && lower === 'z' && event.shiftKey) || (mod && lower === 'y')) {
				event.preventDefault();
				handleRedo();
				return;
			}

			if (isOverlayOpen && lower !== 'p' && event.key !== 'Escape') {
				return;
			}

			if (lower === 'p') {
				event.preventDefault();
				setIsPaused((prev) => !prev);
			} else if (lower === 'd' && isInteractive) {
				event.preventDefault();
				handleActivateStock();
			} else if (lower === 'h' && isInteractive) {
				event.preventDefault();
				handleHint();
			} else if (event.key === 'Escape' && selection) {
				event.preventDefault();
				setSelection(null);
				setHintMove(null);
				setLiveAnnouncement(t('aria.selectionCleared'));
			}
		};

		window.addEventListener('keydown', onWindowKeyDown);
		return () => window.removeEventListener('keydown', onWindowKeyDown);
	}, [handleActivateStock, handleHint, handleRedo, handleUndo, isInteractive, isOverlayOpen, selection, t]);

	const statusText =
		status === 'won'
			? t('status.solved')
			: status === 'deadlock'
				? t('status.deadlock')
				: t('status.movesCount', { count: moveCount });

	const statusState = status === 'won' ? 'solved' : status === 'deadlock' ? 'warning' : 'default';

	return (
		<GameLayout
			header={
				<GameHeader
					title={t('title')}
					backHref={`/pyramid/${language}/`}
					backLabel={t('controls.backToLobby')}
					onOpenRules={() => setIsRulesOpen(true)}
					onOpenSettings={() => setIsSettingsOpen(true)}
				/>
			}
			status={
				<GameStatusStrip
					statusText={statusText}
					statusState={statusState}
					elapsedSeconds={elapsedSeconds}
					isPaused={isPaused || status !== 'playing'}
					onTogglePause={status === 'playing' ? () => setIsPaused((prev) => !prev) : undefined}
				>
					<S.StatusMetaGroup>
						<Badge as="span" size="sm" variant="subtle" tone="neutral">
							{t(`difficulty.${difficulty}`)}
						</Badge>
						<Badge as="span" size="sm" variant="subtle" tone="accent" tabular>
							{t('status.dealNumber', { seed: dealSeed })}
						</Badge>
					</S.StatusMetaGroup>
				</GameStatusStrip>
			}
			toolbar={
				<GameControlStrip
					onUndo={handleUndo}
					canUndo={canUndo(history) && status !== 'won'}
					onRedo={handleRedo}
					canRedo={canRedo(history) && status !== 'won'}
					onRestart={() => void handleRestartSameDeal()}
					canRestart={moveCount > 0}
					onNewGame={handleRequestNewDeal}
					canNewGame
					hasActiveProgress={false}
					isComplete={status === 'won'}
				>
					<GameControlButton
						type="button"
						onClick={handleHint}
						disabled={!isInteractive}
						aria-label={t('controls.hint')}
						title={t('controls.hint')}
						data-collapse-mobile="true"
					>
						<Icon name="lightbulb" size="sm" aria-hidden="true" />
						<span>{t('controls.hint')}</span>
					</GameControlButton>
				</GameControlStrip>
			}
		>
			<PyramidBoard
				board={board}
				selection={selection}
				hintMove={hintMove}
				focusTarget={focusTarget}
				disabled={!isInteractive}
				highlightPairableCards={settings.highlightPairableCards}
				onFocusChange={setFocusTarget}
				onActivatePyramidCard={(index) => handleActivateCardLocation({ zone: 'pyramid', index })}
				onActivateStock={handleActivateStock}
				onActivateWaste={() => handleActivateCardLocation({ zone: 'waste' })}
				onKeyDown={handleBoardKeyDown}
			/>

			<VisuallyHidden>
				<div aria-live="polite" aria-atomic="true">
					{liveAnnouncement}
				</div>
			</VisuallyHidden>

			<PauseDialog
				isOpen={isPaused}
				onResume={() => {
					setIsPaused(false);
					setLiveAnnouncement(t('status.resumed'));
				}}
				onRestart={() => void handleRestartSameDeal()}
			/>

			<GameRulesDialog isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} gameTitle={t('title')}>
				{rulesContent}
			</GameRulesDialog>

			<GameSettingsDialog isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} gameTitle={t('title')}>
				<GameSettingsPanel
					config={PYRAMID_SETTINGS_CONFIG}
					lang={language}
					mode="compact"
					onSettingsChange={handleSettingsChange}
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
					<Button type="button" variant="secondary" onClick={() => void confirmAndStartNewDeal()}>
						{t('dialogs.abandonConfirm')}
					</Button>
				</S.DialogActions>
			</Dialog>

			<Dialog
				isOpen={isDeadlockDialogOpen && status === 'deadlock'}
				onClose={() => setIsDeadlockDialogOpen(false)}
				title={t('dialogs.deadlockTitle')}
			>
				<p>{t('dialogs.deadlockDescription')}</p>
				<S.DialogActions>
					{canUndo(history) && (
						<Button type="button" variant="outline" onClick={handleUndo}>
							{t('dialogs.deadlockUndo')}
						</Button>
					)}
					<Button type="button" variant="primary" onClick={() => void confirmAndStartNewDeal()}>
						{t('dialogs.deadlockNewDeal')}
					</Button>
				</S.DialogActions>
			</Dialog>

			<VictoryDialog
				isOpen={status === 'won'}
				onClose={() => startNewDeal(difficulty)}
				title={t('victory.title')}
				message={t('victory.congratulations')}
				elapsedSeconds={elapsedSeconds}
				timeLabel={t('victory.timeElapsed')}
				movesCount={moveCount}
				movesLabel={t('victory.moves')}
				stats={[
					{ label: t('victory.score'), value: board.score },
					{ label: t('victory.undos'), value: history.undoCount },
				]}
				primaryAction="playAgain"
				onPlayAgain={() => startNewDeal(difficulty)}
				playAgainLabel={t('victory.playAgain')}
				statsHref={`/pyramid/${language}/stats`}
				medalsHref={`/pyramid/${language}/medals`}
				lobbyHref={`/pyramid/${language}/`}
			/>
		</GameLayout>
	);
}

export function PyramidGame({ lang, rulesContent }: PyramidGameProps): JSX.Element {
	const resolvedLang: SupportedLanguageCode = lang && isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;
	return (
		<I18nProvider language={resolvedLang}>
			<PyramidGameContent rulesContent={rulesContent} />
		</I18nProvider>
	);
}
