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
import { CLOCK_PATIENCE_MEDAL_DEFINITIONS } from '../../config/medals';
import { CLOCK_PATIENCE_SETTINGS_CONFIG } from '../../config/settings';
import { generateDeal } from '../../engine/generator';
import {
	abandonForNewDeal,
	clearActiveGame,
	loadActiveGame,
	loadLastConfig,
	loadSettings,
	recordClockRoundStats,
	restartSameDeal,
	saveActiveGame,
	saveLastConfig,
	saveSettings,
	shouldRecordAbandonLoss,
} from '../../engine/storage';
import {
	CLOCK_DIFFICULTIES,
	type ClockBoardState,
	type ClockDifficulty,
	type ClockPileIndex,
	type ClockSessionSnapshot,
	type ClockSettings,
	DEFAULT_CLOCK_SETTINGS,
} from '../../engine/types';
import { applyMove, canUseRescue, getHintPile, isValidPlacement } from '../../engine/validator';
import { ClockPatienceBoard, pileIndexToRank } from './ClockPatienceBoard';
import * as S from './ClockPatienceGame.styles';

export interface ClockPatienceGameProps {
	readonly lang?: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}

const AUTO_PLACE_DELAY_MS = 280;

function isValidDifficulty(value: string | null): value is ClockDifficulty {
	return value !== null && (CLOCK_DIFFICULTIES as readonly string[]).includes(value);
}

function keyToPileIndex(key: string): ClockPileIndex | null {
	const normalized = key.toLowerCase();
	if (normalized === 'k') return 0;
	if (normalized === 'a' || normalized === '1') return 1;
	if (normalized === '2') return 2;
	if (normalized === '3') return 3;
	if (normalized === '4') return 4;
	if (normalized === '5') return 5;
	if (normalized === '6') return 6;
	if (normalized === '7') return 7;
	if (normalized === '8') return 8;
	if (normalized === '9') return 9;
	if (normalized === '0') return 10;
	if (normalized === 'j') return 11;
	if (normalized === 'q') return 12;
	return null;
}

function ClockPatienceGameContent({ rulesContent }: { readonly rulesContent?: ReactNode }): JSX.Element {
	const { t, language } = useI18n('clock-patience');
	const { t: tCommon } = useI18n('common');

	const [initialized, setInitialized] = useState(false);
	const [difficulty, setDifficulty] = useState<ClockDifficulty>('medium');
	const [dealSeed, setDealSeed] = useState<number>(1);
	const [initialBoard, setInitialBoard] = useState<ClockBoardState>(() => generateDeal('medium', { seed: 1 }).board);
	const [board, setBoard] = useState<ClockBoardState>(() => initialBoard);
	const [elapsedSeconds, setElapsedSeconds] = useState(0);
	const [settings, setSettings] = useState<ClockSettings>(DEFAULT_CLOCK_SETTINGS);

	const [focusedPile, setFocusedPile] = useState<ClockPileIndex>(0);
	const [hintedPile, setHintedPile] = useState<ClockPileIndex | null>(null);
	const [wrongPile, setWrongPile] = useState<ClockPileIndex | null>(null);
	const [liveAnnouncement, setLiveAnnouncement] = useState('');

	const [isPaused, setIsPaused] = useState(false);
	const [isRulesOpen, setIsRulesOpen] = useState(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [isAbandonDialogOpen, setIsAbandonDialogOpen] = useState(false);
	const [isLossDialogOpen, setIsLossDialogOpen] = useState(false);

	const outcomeRecordedRef = useRef(false);
	const wrongTimerRef = useRef<number | null>(null);

	const isOverlayOpen = isPaused || isRulesOpen || isSettingsOpen || isAbandonDialogOpen || isLossDialogOpen;
	const isActiveSession = board.phase === 'idle' || board.phase === 'playing';
	const isInteractive = initialized && isActiveSession && !isOverlayOpen;
	const canAutoPlace = settings.autoPlace && (difficulty === 'easy' || difficulty === 'medium');

	useGameWakeLock(CLOCK_PATIENCE_SETTINGS_CONFIG, board.phase === 'playing' && !isOverlayOpen, settings);

	const formatCardName = useCallback(
		(card: FrenchCard): string =>
			tCommon('cards.labels.card', {
				rank: tCommon(`cards.ranks.${card.rank}` as 'cards.ranks.1'),
				suit: tCommon(`cards.suits.${card.suit}` as 'cards.suits.spades'),
			}),
		[tCommon],
	);

	const formatPileLabel = useCallback(
		(pileIndex: ClockPileIndex): string =>
			tCommon(`cards.indices.${pileIndexToRank(pileIndex)}` as 'cards.indices.1'),
		[tCommon],
	);

	const buildSnapshot = useCallback(
		(overrides: Partial<ClockSessionSnapshot> = {}): ClockSessionSnapshot => ({
			schemaVersion: 1,
			difficulty,
			dealSeed,
			initialBoard,
			board,
			elapsedSeconds,
			moveCount: board.moveCount,
			mistakes: board.mistakes,
			rescueUsed: board.rescueUsed,
			updatedAt: Date.now(),
			...overrides,
		}),
		[board, dealSeed, difficulty, elapsedSeconds, initialBoard],
	);

	const startNewDeal = useCallback((targetDifficulty: ClockDifficulty, explicitSeed?: number) => {
		const dealt = generateDeal(targetDifficulty, { seed: explicitSeed });
		outcomeRecordedRef.current = false;
		setDifficulty(targetDifficulty);
		setDealSeed(dealt.seed);
		setInitialBoard(dealt.board);
		setBoard(dealt.board);
		setElapsedSeconds(0);
		setFocusedPile(0);
		setHintedPile(null);
		setWrongPile(null);
		setIsPaused(false);
		setIsLossDialogOpen(false);
		void saveLastConfig({ difficulty: targetDifficulty });
	}, []);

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
				savedGame.board.phase === 'playing' &&
				(forceResume || !isValidDifficulty(urlDifficulty) || savedGame.difficulty === urlDifficulty);

			if (shouldResume && savedGame) {
				outcomeRecordedRef.current = false;
				setDifficulty(savedGame.difficulty);
				setDealSeed(savedGame.dealSeed);
				setInitialBoard(savedGame.initialBoard);
				setBoard(savedGame.board);
				setElapsedSeconds(savedGame.elapsedSeconds);
				setFocusedPile(getHintPile(savedGame.board) ?? 0);
				setInitialized(true);
				return;
			}

			const targetDiff: ClockDifficulty = isValidDifficulty(urlDifficulty)
				? urlDifficulty
				: (lastConfig?.difficulty ?? 'medium');
			startNewDeal(targetDiff, urlSeed ?? undefined);
			setInitialized(true);
		}

		void hydrate();
	}, [startNewDeal]);

	// Cleanup wrong-pile highlight timer
	useEffect(() => {
		return () => {
			if (wrongTimerRef.current !== null) {
				window.clearTimeout(wrongTimerRef.current);
			}
		};
	}, []);

	// Timer tick (runs while playing and not paused/overlaid)
	useEffect(() => {
		if (!initialized || board.phase !== 'playing' || isOverlayOpen) return;
		const timerId = window.setInterval(() => {
			setElapsedSeconds((prev) => prev + 1);
		}, 1000);
		return () => window.clearInterval(timerId);
	}, [board.phase, initialized, isOverlayOpen]);

	// Persist active session
	useEffect(() => {
		if (!initialized || board.phase === 'won' || board.phase === 'lost') return;
		void saveActiveGame(buildSnapshot());
	}, [board.phase, buildSnapshot, initialized]);

	const recordOutcome = useCallback(
		async (finalBoard: ClockBoardState, won: boolean) => {
			if (outcomeRecordedRef.current) return;
			outcomeRecordedRef.current = true;

			if (won) {
				playVictoryFanfare();
				triggerHaptic('success');
				setLiveAnnouncement(t('aria.victoryAnnounce', { moves: finalBoard.moveCount }));
			} else {
				playRegression();
				triggerHaptic('warning');
				setIsLossDialogOpen(true);
				setLiveAnnouncement(t('aria.lossAnnounce', { remaining: finalBoard.totalFaceDown }));
			}

			await Promise.all([
				recordClockRoundStats({
					difficulty,
					won,
					playTimeSeconds: elapsedSeconds,
					moveCount: finalBoard.moveCount,
					mistakes: finalBoard.mistakes,
					revealedKings: finalBoard.revealedKings,
					rescueUsed: finalBoard.rescueUsed,
				}),
				recordGameResult(
					{
						gameId: 'clock-patience',
						won,
						playTimeSeconds: elapsedSeconds,
						levelKey: difficulty,
						roundContext: {
							difficulty,
							mistakes: finalBoard.mistakes,
							rescueUsed: finalBoard.rescueUsed,
						},
					},
					{ definitions: CLOCK_PATIENCE_MEDAL_DEFINITIONS },
				),
				clearActiveGame(),
			]);
		},
		[difficulty, elapsedSeconds, t],
	);

	const handleActivatePile = useCallback(
		(pileIndex: ClockPileIndex) => {
			if (!isInteractive) return;

			if (board.phase === 'idle') {
				if (pileIndex !== 0) {
					playRegression();
					triggerHaptic('light');
					setLiveAnnouncement(t('status.tapCenterToStart'));
					return;
				}
				const nextBoard = applyMove(board, { type: 'draw-center' });
				setBoard(nextBoard);
				setHintedPile(null);
				setWrongPile(null);
				playCardFlip();
				triggerHaptic('light');
				if (nextBoard.inHand) {
					setLiveAnnouncement(t('aria.drewCard', { card: formatCardName(nextBoard.inHand) }));
				}
				return;
			}

			if (board.phase !== 'playing' || !board.inHand) return;

			const activeCard = board.inHand;
			if (!isValidPlacement(board, pileIndex)) {
				const nextBoard = applyMove(board, { type: 'place-card', targetPile: pileIndex });
				if (nextBoard !== board) {
					setBoard(nextBoard);
				}
				setWrongPile(pileIndex);
				if (wrongTimerRef.current !== null) {
					window.clearTimeout(wrongTimerRef.current);
				}
				wrongTimerRef.current = window.setTimeout(() => setWrongPile(null), 500);
				playRegression();
				triggerHaptic('light');

				const pileLabel = formatPileLabel(pileIndex);
				if (difficulty === 'expert') {
					setLiveAnnouncement(
						t('aria.wrongPileMistake', {
							count: nextBoard.mistakes,
							pile: pileLabel,
							card: formatCardName(activeCard),
						}),
					);
				} else {
					setLiveAnnouncement(
						t('aria.wrongPile', {
							pile: pileLabel,
							card: formatCardName(activeCard),
						}),
					);
				}
				return;
			}

			const nextBoard = applyMove(board, { type: 'place-card', targetPile: pileIndex });
			setBoard(nextBoard);
			setHintedPile(null);
			setWrongPile(null);

			if (nextBoard.phase === 'won') {
				void recordOutcome(nextBoard, true);
				return;
			}
			if (nextBoard.phase === 'lost') {
				void recordOutcome(nextBoard, false);
				return;
			}

			playDrop();
			if (nextBoard.piles[pileIndex].faceUp.length === 4) {
				playProgress(52 - nextBoard.totalFaceDown);
				triggerHaptic('medium');
			} else {
				triggerHaptic('light');
			}

			setLiveAnnouncement(
				t('aria.placedCard', {
					card: formatCardName(activeCard),
					pile: formatPileLabel(pileIndex),
				}),
			);
		},
		[board, difficulty, formatCardName, formatPileLabel, isInteractive, recordOutcome, t],
	);

	const handleUseRescue = useCallback(() => {
		if (!isInteractive || !canUseRescue(board)) return;
		const nextBoard = applyMove(board, { type: 'use-rescue' });
		setBoard(nextBoard);
		setHintedPile(null);
		setWrongPile(null);
		playPickup();
		triggerHaptic('medium');
		if (nextBoard.inHand) {
			setLiveAnnouncement(t('aria.rescuedKing', { card: formatCardName(nextBoard.inHand) }));
		}
	}, [board, formatCardName, isInteractive, t]);

	// Auto-place cadence in Grace (easy) and Classic (medium) when enabled;
	// automatically pauses when the 4th King rescue is available in Grace mode.
	useEffect(() => {
		if (!isInteractive || !canAutoPlace || board.phase !== 'playing' || !board.inHand) return;
		if (canUseRescue(board)) return;

		const targetPile = getHintPile(board);
		if (targetPile === null) return;

		const timerId = window.setTimeout(() => {
			handleActivatePile(targetPile);
		}, AUTO_PLACE_DELAY_MS);

		return () => window.clearTimeout(timerId);
	}, [board, canAutoPlace, handleActivatePile, isInteractive]);

	const handleHint = useCallback(() => {
		if (!isInteractive) return;
		const target = getHintPile(board);
		if (target === null) {
			setLiveAnnouncement(t('status.noHintAvailable'));
			return;
		}
		setHintedPile(target);
		setFocusedPile(target);
		playPickup();
		setLiveAnnouncement(t('status.hintApplied', { pile: formatPileLabel(target) }));
	}, [board, formatPileLabel, isInteractive, t]);

	const handleRestartSameDeal = useCallback(async () => {
		const snapshot = buildSnapshot();
		const { snapshot: restarted } = await restartSameDeal(snapshot);
		outcomeRecordedRef.current = false;
		setBoard(restarted.board);
		setElapsedSeconds(0);
		setFocusedPile(0);
		setHintedPile(null);
		setWrongPile(null);
		setIsPaused(false);
		setIsLossDialogOpen(false);
		playCardFlip();
	}, [buildSnapshot]);

	const confirmAndStartNewDeal = useCallback(async () => {
		setIsAbandonDialogOpen(false);
		setIsLossDialogOpen(false);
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

	const handleSettingsChange = useCallback((nextSettings: ClockSettings) => {
		setSettings(nextSettings);
		void saveSettings(nextSettings);
	}, []);

	// Board arrow-key navigation around the 13 clock piles
	const handleBoardKeyDown = useCallback(
		(event: KeyboardEvent<HTMLElement>) => {
			if (!isInteractive) return;

			const key = event.key;
			if (key === 'ArrowRight' || key === 'ArrowDown') {
				event.preventDefault();
				const next = ((focusedPile + 1) % 13) as ClockPileIndex;
				setFocusedPile(next);
				return;
			}
			if (key === 'ArrowLeft' || key === 'ArrowUp') {
				event.preventDefault();
				const prev = ((focusedPile + 12) % 13) as ClockPileIndex;
				setFocusedPile(prev);
			}
		},
		[focusedPile, isInteractive],
	);

	// Global keyboard shortcuts (1-9, 0, A, J, Q, K, H, P, R)
	useEffect(() => {
		const onWindowKeyDown = (event: globalThis.KeyboardEvent) => {
			if (event.metaKey || event.ctrlKey || event.altKey) return;
			const target = event.target as HTMLElement | null;
			if (
				target &&
				(target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
			) {
				return;
			}

			const lower = event.key.toLowerCase();
			if (lower === 'p' && board.phase === 'playing' && !isRulesOpen && !isSettingsOpen && !isAbandonDialogOpen) {
				event.preventDefault();
				setIsPaused((prev) => !prev);
				return;
			}

			if (!isInteractive) return;

			if (lower === 'h') {
				event.preventDefault();
				handleHint();
				return;
			}

			if (lower === 'r' && canUseRescue(board)) {
				event.preventDefault();
				handleUseRescue();
				return;
			}

			const pileIndex = keyToPileIndex(event.key);
			if (pileIndex !== null) {
				event.preventDefault();
				setFocusedPile(pileIndex);
				handleActivatePile(pileIndex);
			}
		};

		window.addEventListener('keydown', onWindowKeyDown);
		return () => window.removeEventListener('keydown', onWindowKeyDown);
	}, [
		board,
		handleActivatePile,
		handleHint,
		handleUseRescue,
		isAbandonDialogOpen,
		isInteractive,
		isRulesOpen,
		isSettingsOpen,
	]);

	const statusText =
		board.phase === 'won'
			? t('status.won')
			: board.phase === 'lost'
				? t('status.lost')
				: t('status.kingsProgress', { count: board.revealedKings });

	const statusState = board.phase === 'won' ? 'solved' : board.phase === 'lost' ? 'danger' : 'default';

	return (
		<GameLayout
			header={
				<GameHeader
					title={t('title')}
					backHref={`/clock-patience/${language}/`}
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
					isPaused={isPaused || board.phase !== 'playing'}
					onTogglePause={board.phase === 'playing' ? () => setIsPaused((prev) => !prev) : undefined}
				>
					<S.StatusMetaGroup>
						<Badge as="span" size="sm" variant="subtle" tone="neutral">
							{t(`difficulty.${difficulty}`)}
						</Badge>
						<Badge as="span" size="sm" variant="subtle" tone="neutral" tabular>
							{t('status.cardsLeft', { count: board.totalFaceDown })}
						</Badge>
						{difficulty === 'expert' && (
							<Badge
								as="span"
								size="sm"
								variant="subtle"
								tone={board.mistakes > 0 ? 'warning' : 'neutral'}
								tabular
							>
								{t('status.mistakesCount', { count: board.mistakes })}
							</Badge>
						)}
					</S.StatusMetaGroup>
				</GameStatusStrip>
			}
			toolbar={
				<GameControlStrip
					onRestart={() => void handleRestartSameDeal()}
					canRestart={board.moveCount > 0}
					onNewGame={handleRequestNewDeal}
					canNewGame
					hasActiveProgress={false}
					isComplete={board.phase === 'won' || board.phase === 'lost'}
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
					{canUseRescue(board) && (
						<GameControlButton
							type="button"
							onClick={handleUseRescue}
							disabled={!isInteractive}
							aria-label={t('controls.rescueKing')}
							title={t('controls.rescueKing')}
						>
							<Icon name="rotate-ccw" size="sm" aria-hidden="true" />
							<span>{t('controls.rescueKing')}</span>
						</GameControlButton>
					)}
				</GameControlStrip>
			}
		>
			<ClockPatienceBoard
				board={board}
				focusedPile={focusedPile}
				hintedPile={hintedPile}
				wrongPile={wrongPile}
				highlightTarget={settings.highlightTarget}
				isPaused={isPaused}
				disabled={!isInteractive}
				onFocusChange={setFocusedPile}
				onActivatePile={handleActivatePile}
				onUseRescue={handleUseRescue}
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
					config={CLOCK_PATIENCE_SETTINGS_CONFIG}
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
				isOpen={isLossDialogOpen && board.phase === 'lost'}
				onClose={() => setIsLossDialogOpen(false)}
				title={t('dialogs.lossTitle')}
			>
				<p>{t('dialogs.lossDescription', { remaining: board.totalFaceDown })}</p>
				<S.DialogActions>
					<Button type="button" variant="outline" onClick={() => void handleRestartSameDeal()}>
						{t('dialogs.lossRestart')}
					</Button>
					<Button type="button" variant="primary" onClick={() => startNewDeal(difficulty)}>
						{t('dialogs.lossNewDeal')}
					</Button>
				</S.DialogActions>
			</Dialog>

			<VictoryDialog
				isOpen={board.phase === 'won'}
				onClose={() => startNewDeal(difficulty)}
				title={t('victory.title')}
				message={t('victory.congratulations')}
				elapsedSeconds={elapsedSeconds}
				timeLabel={t('victory.timeElapsed')}
				movesCount={board.moveCount}
				movesLabel={t('victory.moves')}
				stats={difficulty === 'expert' ? [{ label: t('victory.mistakes'), value: board.mistakes }] : []}
				primaryAction="playAgain"
				onPlayAgain={() => startNewDeal(difficulty)}
				playAgainLabel={t('victory.playAgain')}
				statsHref={`/clock-patience/${language}/stats`}
				medalsHref={`/clock-patience/${language}/medals`}
				lobbyHref={`/clock-patience/${language}/`}
			/>
		</GameLayout>
	);
}

export function ClockPatienceGame({ lang, rulesContent }: ClockPatienceGameProps): JSX.Element {
	const resolvedLang: SupportedLanguageCode = lang && isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;
	return (
		<I18nProvider language={resolvedLang}>
			<ClockPatienceGameContent rulesContent={rulesContent} />
		</I18nProvider>
	);
}
