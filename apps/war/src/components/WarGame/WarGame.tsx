import { playCardFlip, playRegression, playTap, playVictoryFanfare, triggerHaptic } from '@arcade/lib-audio';
import type { FrenchCard } from '@arcade/lib-cards/french';
import { DEFAULT_LANGUAGE } from '@arcade/lib-i18n/constants/languages';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { isSupportedLanguage } from '@arcade/lib-i18n/utils/detection';
import { recordGameResult } from '@arcade/lib-medals';
import { PlayingCard, PlayingCardSlot, useUserProfile, VictoryDialog } from '@arcade/lib-ui';
import { Badge } from '@arcade/lib-ui/components/Badge';
import { GameHeader } from '@arcade/lib-ui/components/GameHeader';
import { GameRulesDialog } from '@arcade/lib-ui/components/GameRulesDialog';
import { GameSettingsDialog } from '@arcade/lib-ui/components/GameSettingsDialog';
import { GameSettingsPanel } from '@arcade/lib-ui/components/GameSettingsPanel';
import { VisuallyHidden } from '@arcade/lib-ui/components/VisuallyHidden';
import { useGameWakeLock } from '@arcade/lib-ui/hooks/useGameWakeLock';
import { GameLayout } from '@arcade/lib-ui/layouts/GameLayout';
import {
	type JSX,
	type ReactNode,
	type PointerEvent as ReactPointerEvent,
	useCallback,
	useEffect,
	useRef,
	useState,
} from 'react';
import { WAR_MEDAL_DEFINITIONS } from '../../config/medals.ts';
import { WAR_SETTINGS_CONFIG } from '../../config/settings.ts';
import {
	clearActiveGame,
	loadActiveGame,
	loadSettings,
	recordMatchResult,
	saveActiveGame,
	saveSettings,
} from '../../engine/storage.ts';
import {
	type CollectionOrder,
	DEFAULT_WAR_CONFIG,
	DEFAULT_WAR_SETTINGS,
	type EndCondition,
	type PlayerId,
	type ShortDeckRule,
	type WarBurnCount,
	type WarConfig,
	type WarSettings,
	type WarState,
} from '../../engine/types.ts';
import { initGame, resolveFlip } from '../../engine/warEngine.ts';
import { WarOverlay } from '../WarOverlay/WarOverlay.tsx';
import * as S from './WarGame.styles.ts';

export interface WarGameProps {
	readonly lang?: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}

interface ParsedSessionQuery {
	readonly config: Partial<WarConfig>;
	readonly player1Name: string;
	readonly player2Name: string;
	readonly shouldResume: boolean;
	readonly forceNew: boolean;
}

const RELEASE_GRACE_MS = 180;

function parseSessionQuery(defaultP1: string, defaultP2: string): ParsedSessionQuery {
	if (typeof window === 'undefined') {
		return {
			config: DEFAULT_WAR_CONFIG,
			player1Name: defaultP1,
			player2Name: defaultP2,
			shouldResume: false,
			forceNew: false,
		};
	}

	const params = new URLSearchParams(window.location.search);
	const rawP1 = params.get('p1')?.trim();
	const rawP2 = params.get('p2')?.trim();
	const acesHighParam = params.get('acesHigh');
	const burnParam = params.get('burn');
	const shortDeckParam = params.get('shortDeck');
	const orderParam = params.get('order');
	const endParam = params.get('end');

	const burn: WarBurnCount = burnParam === '1' ? 1 : 3;
	const shortDeck: ShortDeckRule = shortDeckParam === 'lose' ? 'lose' : 'all-in';
	const order: CollectionOrder = orderParam === 'fixed' ? 'fixed' : 'shuffled';
	const endCondition: EndCondition = endParam === 'round-limit' || endParam === 'card-target' ? endParam : 'classic';

	return {
		config: {
			acesHigh: acesHighParam !== 'false',
			warBurnCount: burn,
			shortDeckRule: shortDeck,
			collectionOrder: order,
			endCondition,
		},
		player1Name: rawP1 && rawP1.length > 0 ? rawP1 : defaultP1,
		player2Name: rawP2 && rawP2.length > 0 ? rawP2 : defaultP2,
		shouldResume: params.get('resume') === 'true',
		forceNew: params.get('new') === 'true',
	};
}

function WarGameContent({
	activeLang,
	rulesContent,
}: {
	readonly activeLang: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}): JSX.Element {
	const { t } = useI18n('war');
	const { t: tCommon } = useI18n('common');
	const { profile, name: defaultProfileName } = useUserProfile();

	const resolvedDefaultP1 =
		profile?.displayName?.trim() ||
		(defaultProfileName && defaultProfileName !== 'Guest' ? defaultProfileName : t('lobby.player1Default'));
	const resolvedDefaultP2 = t('lobby.player2Default');

	const initialQueryRef = useRef<ParsedSessionQuery | null>(null);
	if (initialQueryRef.current === null) {
		initialQueryRef.current = parseSessionQuery(resolvedDefaultP1, resolvedDefaultP2);
	}
	const initialQuery = initialQueryRef.current;

	const [player1Name, setPlayer1Name] = useState<string>(initialQuery.player1Name);
	const [player2Name, setPlayer2Name] = useState<string>(initialQuery.player2Name);
	const [gameState, setGameState] = useState<WarState>(() => initGame(initialQuery.config));
	const [settings, setSettings] = useState<WarSettings>(DEFAULT_WAR_SETTINGS);
	const [isRulesOpen, setIsRulesOpen] = useState(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [isWarOverlayOpen, setIsWarOverlayOpen] = useState(false);
	const [handFeedbackId, setHandFeedbackId] = useState(0);
	const [elapsedSeconds, setElapsedSeconds] = useState(0);
	const [srAnnouncement, setSrAnnouncement] = useState('');

	const gameStateRef = useRef<WarState>(gameState);
	gameStateRef.current = gameState;
	const warIntroTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	// Multi-touch & dual-key Hold & Lift state
	const [p1Held, setP1Held] = useState(false);
	const [p2Held, setP2Held] = useState(false);
	const [isLocked, setIsLocked] = useState(false);

	const p1PointersRef = useRef<Set<number>>(new Set());
	const p2PointersRef = useRef<Set<number>>(new Set());
	const p1KeyHeldRef = useRef(false);
	const p2KeyHeldRef = useRef(false);
	const isLockedRef = useRef(false);
	const releaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const recordedMatchRef = useRef(false);

	useGameWakeLock(WAR_SETTINGS_CONFIG, gameState.matchWinner === null, settings);

	// Load persisted settings and optional active session snapshot
	useEffect(() => {
		void loadSettings().then((persisted) => {
			setSettings(persisted);
		});

		if (initialQuery.forceNew) {
			void clearActiveGame();
			return;
		}

		if (initialQuery.shouldResume) {
			void loadActiveGame().then((snapshot) => {
				if (snapshot) {
					setGameState(snapshot.state);
					setPlayer1Name(snapshot.player1Name);
					setPlayer2Name(snapshot.player2Name);
					setElapsedSeconds(snapshot.elapsedSeconds);
					if (snapshot.state.inWar) {
						setIsWarOverlayOpen(true);
					}
				}
			});
		}
	}, [initialQuery.forceNew, initialQuery.shouldResume]);

	// Match elapsed timer
	useEffect(() => {
		if (gameState.matchWinner !== null || isRulesOpen || isSettingsOpen) {
			return;
		}
		const intervalId = window.setInterval(() => {
			setElapsedSeconds((prev) => prev + 1);
		}, 1000);
		return () => window.clearInterval(intervalId);
	}, [gameState.matchWinner, isRulesOpen, isSettingsOpen]);

	// Persist in-progress session snapshot
	useEffect(() => {
		if (gameState.roundCount === 0 && gameState.matchWinner === null) {
			return;
		}
		if (gameState.matchWinner !== null) {
			void clearActiveGame();
			return;
		}
		void saveActiveGame({
			state: gameState,
			player1Name,
			player2Name,
			elapsedSeconds,
			updatedAt: Date.now(),
		});
	}, [gameState, player1Name, player2Name, elapsedSeconds]);

	const formatCardShortRank = useCallback(
		(card: FrenchCard): string => {
			const rankKey = String(card.rank) as keyof typeof cardRankShortKeys;
			return t(`cards.rankShort.${rankKey}` as Parameters<typeof t>[0]);
		},
		[t],
	);

	const formatCardSpokenLabel = useCallback(
		(card: FrenchCard): string => {
			const rankKey = String(card.rank);
			const rankName = t(`cards.rankName.${rankKey}` as Parameters<typeof t>[0]);
			const suitName = t(`cards.suits.${card.suit}` as Parameters<typeof t>[0]);
			return t('cards.cardOf', { rank: rankName, suit: suitName });
		},
		[t],
	);

	const resetHoldState = useCallback(() => {
		if (releaseTimerRef.current !== null) {
			clearTimeout(releaseTimerRef.current);
			releaseTimerRef.current = null;
		}
		p1PointersRef.current.clear();
		p2PointersRef.current.clear();
		p1KeyHeldRef.current = false;
		p2KeyHeldRef.current = false;
		isLockedRef.current = false;
		setP1Held(false);
		setP2Held(false);
		setIsLocked(false);
	}, []);

	const announceFlipOutcome = useCallback(
		(next: WarState) => {
			let outcomeText = '';
			if (next.matchWinner === 'player1') {
				outcomeText = t('arena.winsMatch', { player: player1Name });
			} else if (next.matchWinner === 'player2') {
				outcomeText = t('arena.winsMatch', { player: player2Name });
			} else if (next.matchWinner === 'draw') {
				outcomeText = t('arena.drawMatch');
			} else if (next.inWar) {
				outcomeText = t('arena.tieTriggersWar');
			} else if (next.lastWinner === 'player1') {
				outcomeText = t('arena.winsRound', { player: player1Name, count: next.lastPotSize });
			} else if (next.lastWinner === 'player2') {
				outcomeText = t('arena.winsRound', { player: player2Name, count: next.lastPotSize });
			}

			if (next.player1Card && next.player2Card) {
				setSrAnnouncement(
					t('arena.announcedFlip', {
						p1: player1Name,
						card1: formatCardSpokenLabel(next.player1Card),
						p2: player2Name,
						card2: formatCardSpokenLabel(next.player2Card),
						outcome: outcomeText,
					}),
				);
			} else if (outcomeText) {
				setSrAnnouncement(outcomeText);
			}
		},
		[formatCardSpokenLabel, player1Name, player2Name, t],
	);

	const executeFlip = useCallback(() => {
		resetHoldState();

		const prev = gameStateRef.current;
		if (prev.matchWinner !== null || prev.inWar) {
			return;
		}
		const next = resolveFlip(prev);
		gameStateRef.current = next;
		setGameState(next);

		if (next.matchWinner !== null) {
			setHandFeedbackId((id) => id + 1);
			playVictoryFanfare();
			triggerHaptic('success');
		} else if (next.inWar) {
			playRegression();
			triggerHaptic('warning');
			if (warIntroTimerRef.current !== null) {
				clearTimeout(warIntroTimerRef.current);
			}
			const introDelay =
				typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
					? 220
					: 480;
			warIntroTimerRef.current = setTimeout(() => {
				setIsWarOverlayOpen(true);
			}, introDelay);
		} else {
			setHandFeedbackId((id) => id + 1);
			playCardFlip();
			triggerHaptic('light');
		}

		announceFlipOutcome(next);
	}, [announceFlipOutcome, resetHoldState]);

	const handleResolveWarFlip = useCallback((): WarState => {
		const prev = gameStateRef.current;
		const next = resolveFlip(prev);
		gameStateRef.current = next;
		setGameState(next);
		announceFlipOutcome(next);
		return next;
	}, [announceFlipOutcome]);

	// Record stats & medals once per completed match
	useEffect(() => {
		if (gameState.matchWinner === null || recordedMatchRef.current) {
			return;
		}
		recordedMatchRef.current = true;

		const winner = gameState.matchWinner;
		const playTime = Math.max(1, elapsedSeconds);

		void recordMatchResult({
			winner,
			playTimeSeconds: playTime,
			roundCount: gameState.roundCount,
			warsTriggered: gameState.warsTriggered,
			maxWarDepth: gameState.maxWarDepth,
			endCondition: gameState.config.endCondition,
		});

		void recordGameResult(
			{
				gameId: 'war',
				won: winner === 'player1',
				playTimeSeconds: playTime,
				levelKey: gameState.config.endCondition,
				roundContext: {
					warsTriggered: gameState.warsTriggered,
					maxWarDepth: gameState.maxWarDepth,
					endCondition: gameState.config.endCondition,
				},
			},
			{ definitions: WAR_MEDAL_DEFINITIONS },
		);
	}, [gameState, elapsedSeconds]);

	// Synchronize hold state and Lock -> Lift flip trigger
	const syncHoldState = useCallback(() => {
		const nextP1Held = p1PointersRef.current.size > 0 || p1KeyHeldRef.current;
		const nextP2Held = p2PointersRef.current.size > 0 || p2KeyHeldRef.current;

		setP1Held(nextP1Held);
		setP2Held(nextP2Held);

		if (nextP1Held && nextP2Held) {
			if (!isLockedRef.current) {
				isLockedRef.current = true;
				setIsLocked(true);
				triggerHaptic('medium');
				playTap();
			}
			if (releaseTimerRef.current !== null) {
				clearTimeout(releaseTimerRef.current);
				releaseTimerRef.current = null;
			}
			return;
		}

		if (isLockedRef.current) {
			// Both lifted -> flip immediately!
			if (!nextP1Held && !nextP2Held) {
				executeFlip();
				return;
			}

			// One player lifted while locked -> flip after a brief beat so near-simultaneous lifts feel snappy
			if (releaseTimerRef.current === null) {
				releaseTimerRef.current = setTimeout(() => {
					if (isLockedRef.current) {
						executeFlip();
					}
				}, RELEASE_GRACE_MS);
			}
		}
	}, [executeFlip]);

	const handleZonePointerDown = useCallback(
		(player: PlayerId) => (event: ReactPointerEvent<HTMLButtonElement>) => {
			if (
				gameState.matchWinner !== null ||
				gameState.inWar ||
				isWarOverlayOpen ||
				isRulesOpen ||
				isSettingsOpen
			) {
				return;
			}
			event.preventDefault();
			try {
				event.currentTarget.setPointerCapture(event.pointerId);
			} catch {
				// Synthetic pointer events may not support capture
			}
			const set = player === 'player1' ? p1PointersRef.current : p2PointersRef.current;
			set.add(event.pointerId);
			syncHoldState();
		},
		[gameState.matchWinner, gameState.inWar, isWarOverlayOpen, isRulesOpen, isSettingsOpen, syncHoldState],
	);

	const handleZonePointerUpOrCancel = useCallback(
		(player: PlayerId) => (event: ReactPointerEvent<HTMLButtonElement>) => {
			const set = player === 'player1' ? p1PointersRef.current : p2PointersRef.current;
			if (!set.has(event.pointerId)) {
				return;
			}
			set.delete(event.pointerId);
			syncHoldState();
		},
		[syncHoldState],
	);

	// Dual-key hold support: A -> P1 hold, L -> P2 hold (no single-key flip shortcut)
	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (
				gameState.matchWinner !== null ||
				gameState.inWar ||
				isWarOverlayOpen ||
				isRulesOpen ||
				isSettingsOpen
			) {
				return;
			}
			const target = event.target as HTMLElement | null;
			if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
				return;
			}

			const key = event.key.toLowerCase();
			if (key === 'a' && !event.repeat) {
				event.preventDefault();
				p1KeyHeldRef.current = true;
				syncHoldState();
				return;
			}
			if (key === 'l' && !event.repeat) {
				event.preventDefault();
				p2KeyHeldRef.current = true;
				syncHoldState();
			}
		};

		const handleKeyUp = (event: KeyboardEvent) => {
			const key = event.key.toLowerCase();
			if (key === 'a' && p1KeyHeldRef.current) {
				p1KeyHeldRef.current = false;
				syncHoldState();
			} else if (key === 'l' && p2KeyHeldRef.current) {
				p2KeyHeldRef.current = false;
				syncHoldState();
			}
		};

		window.addEventListener('keydown', handleKeyDown);
		window.addEventListener('keyup', handleKeyUp);
		return () => {
			window.removeEventListener('keydown', handleKeyDown);
			window.removeEventListener('keyup', handleKeyUp);
		};
	}, [gameState.matchWinner, gameState.inWar, isWarOverlayOpen, isRulesOpen, isSettingsOpen, syncHoldState]);

	// Clean up timers on unmount
	useEffect(() => {
		return () => {
			if (releaseTimerRef.current !== null) {
				clearTimeout(releaseTimerRef.current);
			}
			if (warIntroTimerRef.current !== null) {
				clearTimeout(warIntroTimerRef.current);
			}
		};
	}, []);

	const handlePlayAgain = useCallback(() => {
		resetHoldState();
		if (warIntroTimerRef.current !== null) {
			clearTimeout(warIntroTimerRef.current);
			warIntroTimerRef.current = null;
		}
		setIsWarOverlayOpen(false);
		setHandFeedbackId(0);
		recordedMatchRef.current = false;
		setElapsedSeconds(0);
		setSrAnnouncement('');
		void clearActiveGame();
		setGameState((prev) => initGame(prev.config));
	}, [resetHoldState]);

	const handleDismissWarOverlay = useCallback(() => {
		setIsWarOverlayOpen(false);
		const current = gameStateRef.current;
		if (
			!current.inWar &&
			(current.lastWinner === 'player1' || current.lastWinner === 'player2') &&
			current.lastPotSize > 0
		) {
			setHandFeedbackId((id) => id + 1);
		}
	}, []);

	const getReadyState = (held: boolean): 'idle' | 'holding' | 'locked' => {
		if (isLocked) return 'locked';
		if (held) return 'holding';
		return 'idle';
	};

	const getReadyLabel = (held: boolean, opponentHeld: boolean): string => {
		if (isLocked) return t('arena.lockedRelease');
		if (held) return t('arena.waitingOpponent');
		if (opponentHeld) return t('arena.holdToReady');
		return t('arena.holdToReady');
	};

	const clashMessage = (() => {
		if (gameState.matchWinner === 'player1') {
			return t('arena.winsMatch', { player: player1Name });
		}
		if (gameState.matchWinner === 'player2') {
			return t('arena.winsMatch', { player: player2Name });
		}
		if (gameState.matchWinner === 'draw') {
			return t('arena.drawMatch');
		}
		if (gameState.inWar) {
			if (gameState.warDepth > 1) {
				return t('arena.chainedWarBanner', { depth: gameState.warDepth, count: gameState.potCards.length });
			}
			if (gameState.player1Card) {
				return t('arena.warTieOnRank', { rank: formatCardShortRank(gameState.player1Card) });
			}
			return t('arena.warBanner', { count: gameState.potCards.length });
		}
		if (gameState.lastWinner === 'player1') {
			return t('arena.winsRound', { player: player1Name, count: gameState.lastPotSize });
		}
		if (gameState.lastWinner === 'player2') {
			return t('arena.winsRound', { player: player2Name, count: gameState.lastPotSize });
		}
		return t('arena.readyPrompt');
	})();

	const renderPlayerZone = (player: PlayerId) => {
		const isP2 = player === 'player2';
		const name = isP2 ? player2Name : player1Name;
		const deck = isP2 ? gameState.player2Deck : gameState.player1Deck;
		const activeCard = isP2 ? gameState.player2Card : gameState.player1Card;
		const burnCards = isP2 ? gameState.player2BurnCards : gameState.player1BurnCards;
		const held = isP2 ? p2Held : p1Held;
		const opponentHeld = isP2 ? p1Held : p2Held;
		const isRoundWinner = gameState.lastWinner === player && !gameState.inWar;
		const isRoundLoser =
			(gameState.lastWinner === 'player1' || gameState.lastWinner === 'player2') &&
			gameState.lastWinner !== player &&
			!gameState.inWar;
		const showDelta =
			handFeedbackId > 0 && !isWarOverlayOpen && gameState.lastPotSize > 0 && (isRoundWinner || isRoundLoser);
		const padState = getReadyState(held);

		return (
			<S.PlayerZone
				data-rotated={isP2 ? 'true' : undefined}
				data-winner={isRoundWinner ? 'true' : undefined}
				data-war={gameState.inWar ? 'true' : undefined}
				aria-label={name}
			>
				<S.PlayerHeaderRow>
					<S.PlayerName>{name}</S.PlayerName>
					<S.StackCountAnchor>
						<S.StackCountPill data-winner={isRoundWinner ? 'true' : undefined}>
							{t('arena.cardsCount', { count: deck.length })}
						</S.StackCountPill>
						{showDelta && (
							<S.StackDeltaBadge
								key={`delta-${player}-${handFeedbackId}`}
								data-delta={isRoundWinner ? 'positive' : 'negative'}
								aria-hidden="true"
							>
								{isRoundWinner ? `+${gameState.lastPotSize}` : `-${gameState.lastPotSize}`}
							</S.StackDeltaBadge>
						)}
					</S.StackCountAnchor>
				</S.PlayerHeaderRow>

				<S.PlayerDeckRow>
					<S.CardFrame data-has-burns={burnCards.length > 0 ? 'true' : undefined}>
						{deck.length > 0 ? (
							<PlayingCard
								faceUp={false}
								as="div"
								ariaLabel={t('arena.deckAriaLabel', { player: name, count: deck.length })}
							/>
						) : (
							<PlayingCardSlot
								as="div"
								ariaLabel={t('arena.deckAriaLabel', { player: name, count: 0 })}
								label="0"
							/>
						)}
					</S.CardFrame>

					<S.CardFrame
						data-winner={isRoundWinner ? 'true' : undefined}
						data-has-burns={burnCards.length > 0 ? 'true' : undefined}
					>
						{activeCard ? (
							<>
								<PlayingCard
									faceUp
									as="div"
									rankLabel={formatCardShortRank(activeCard)}
									suit={activeCard.suit}
									fourColor={settings.fourColor}
									ariaLabel={formatCardSpokenLabel(activeCard)}
									selected={isRoundWinner}
								/>
								{isRoundWinner && handFeedbackId > 0 && !isWarOverlayOpen && (
									<S.WinPulseRing key={`pulse-${player}-${handFeedbackId}`} aria-hidden="true" />
								)}
							</>
						) : (
							<PlayingCardSlot as="div" ariaLabel={t('arena.emptySlotAriaLabel', { player: name })} />
						)}
					</S.CardFrame>

					{burnCards.length > 0 && (
						<S.BurnStackColumn aria-label={t('arena.burnCardsLabel', { count: burnCards.length })}>
							<S.BurnMiniCards>
								{burnCards.map((card) => (
									<S.BurnMiniCardFrame key={card.id}>
										<PlayingCard faceUp={false} as="div" ariaLabel={t('cards.faceDown')} />
									</S.BurnMiniCardFrame>
								))}
							</S.BurnMiniCards>
							<Badge variant="outline" tone="warning" size="sm" tabular>
								+{burnCards.length}
							</Badge>
						</S.BurnStackColumn>
					)}
				</S.PlayerDeckRow>

				<S.ReadyZonePad
					type="button"
					data-ready-pad="true"
					data-state={padState}
					data-war={gameState.inWar ? 'true' : undefined}
					aria-pressed={held}
					disabled={gameState.matchWinner !== null || gameState.inWar || isWarOverlayOpen}
					onPointerDown={handleZonePointerDown(player)}
					onPointerUp={handleZonePointerUpOrCancel(player)}
					onPointerCancel={handleZonePointerUpOrCancel(player)}
					onLostPointerCapture={handleZonePointerUpOrCancel(player)}
				>
					{getReadyLabel(held, opponentHeld)}
				</S.ReadyZonePad>
			</S.PlayerZone>
		);
	};

	const isDraw = gameState.matchWinner === 'draw';
	const winnerDisplayName =
		gameState.matchWinner === 'player1' ? player1Name : gameState.matchWinner === 'player2' ? player2Name : '';

	return (
		<GameLayout
			header={
				<GameHeader
					backHref={`/war/${activeLang}/`}
					backLabel={t('controls.backToLobby')}
					title={t('title')}
					onOpenRules={() => setIsRulesOpen(true)}
					rulesLabel={tCommon('navigation.rules')}
					onOpenSettings={() => setIsSettingsOpen(true)}
					settingsLabel={t('settings.title')}
				/>
			}
		>
			<S.ArenaRoot>
				{renderPlayerZone('player2')}

				<S.ClashDivider data-war={gameState.inWar ? 'true' : undefined}>
					<S.ClashStatusText data-war={gameState.inWar ? 'true' : undefined}>
						{clashMessage}
					</S.ClashStatusText>

					<S.ClashMetaRow>
						<S.RoundSubtleText>{t('arena.roundNumber', { count: gameState.roundCount })}</S.RoundSubtleText>
						{gameState.potCards.length > 0 && (
							<Badge variant="solid" tone="warning" size="sm" tabular>
								{t('arena.potCount', { count: gameState.potCards.length })}
							</Badge>
						)}
					</S.ClashMetaRow>
					<S.KeyboardHint>{t('arena.keyboardHint')}</S.KeyboardHint>
				</S.ClashDivider>

				{renderPlayerZone('player1')}
			</S.ArenaRoot>

			{isWarOverlayOpen && (
				<WarOverlay
					gameState={gameState}
					player1Name={player1Name}
					player2Name={player2Name}
					fourColor={settings.fourColor}
					formatCardShortRank={formatCardShortRank}
					formatCardSpokenLabel={formatCardSpokenLabel}
					onResolveWarFlip={handleResolveWarFlip}
					onDismiss={handleDismissWarOverlay}
				/>
			)}

			<VisuallyHidden>
				<div aria-live="polite" aria-atomic="true">
					{srAnnouncement}
				</div>
			</VisuallyHidden>

			<GameRulesDialog isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} gameTitle={t('title')}>
				{rulesContent}
			</GameRulesDialog>

			<GameSettingsDialog isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} gameTitle={t('title')}>
				<GameSettingsPanel
					config={WAR_SETTINGS_CONFIG}
					lang={activeLang}
					mode="compact"
					onSettingsChange={(nextSettings) => {
						setSettings(nextSettings);
						void saveSettings(nextSettings);
					}}
				/>
			</GameSettingsDialog>

			<VictoryDialog
				isOpen={gameState.matchWinner !== null && !isWarOverlayOpen}
				onClose={handlePlayAgain}
				variant={isDraw ? 'draw' : 'victory'}
				title={isDraw ? t('victory.drawTitle') : t('victory.title', { player: winnerDisplayName })}
				message={
					isDraw
						? t('victory.drawMessage', { rounds: gameState.roundCount })
						: t('victory.winnerMessage', { player: winnerDisplayName, rounds: gameState.roundCount })
				}
				elapsedSeconds={elapsedSeconds}
				timeLabel={t('victory.timeElapsed')}
				movesCount={gameState.roundCount}
				movesLabel={t('victory.roundsPlayed')}
				stats={[
					{ label: t('victory.warsTriggered'), value: gameState.warsTriggered },
					{ label: t('victory.deepestWar'), value: gameState.maxWarDepth },
				]}
				primaryAction="playAgain"
				onPlayAgain={handlePlayAgain}
				playAgainLabel={t('victory.playAgain')}
				lobbyHref={`/war/${activeLang}/`}
				lobbyLabel={t('victory.backToMenu')}
				statsHref={`/war/${activeLang}/stats`}
				medalsHref={`/war/${activeLang}/medals`}
			/>
		</GameLayout>
	);
}

const cardRankShortKeys = {
	'1': true,
	'2': true,
	'3': true,
	'4': true,
	'5': true,
	'6': true,
	'7': true,
	'8': true,
	'9': true,
	'10': true,
	'11': true,
	'12': true,
	'13': true,
} as const;

export function WarGame({ lang, rulesContent }: WarGameProps): JSX.Element {
	const activeLang: SupportedLanguageCode = lang && isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;

	return (
		<I18nProvider language={activeLang}>
			<WarGameContent activeLang={activeLang} rulesContent={rulesContent} />
		</I18nProvider>
	);
}
