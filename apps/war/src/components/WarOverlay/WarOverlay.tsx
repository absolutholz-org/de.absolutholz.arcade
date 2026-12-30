import { playCardFlip, playRegression, playTap, playVictoryFanfare, triggerHaptic } from '@arcade/lib-audio';
import type { FrenchCard } from '@arcade/lib-cards/french';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { PlayingCard, PlayingCardSlot } from '@arcade/lib-ui';
import { Badge } from '@arcade/lib-ui/components/Badge';
import { Button } from '@arcade/lib-ui/components/Button';
import { type JSX, type PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import type { PlayerId, WarState } from '../../engine/types.ts';
import * as ArenaStyles from '../WarGame/WarGame.styles.ts';
import * as S from './WarOverlay.styles.ts';

export interface WarOverlayProps {
	readonly gameState: WarState;
	readonly player1Name: string;
	readonly player2Name: string;
	readonly fourColor: boolean;
	readonly formatCardShortRank: (card: FrenchCard) => string;
	readonly formatCardSpokenLabel: (card: FrenchCard) => string;
	readonly onResolveWarFlip: () => WarState;
	readonly onDismiss: () => void;
}

type OverlayPhase = 'countdown' | 'ready' | 'chained-tie' | 'resolved';

const RELEASE_GRACE_MS = 180;
const COUNTDOWN_TICK_MS = 620;
const COUNTDOWN_REDUCED_MS = 380;
const CHAINED_TIE_PAUSE_MS = 1100;
const RESOLVED_AUTO_DISMISS_MS = 2200;

function prefersReducedMotion(): boolean {
	if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
		return false;
	}
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getBurnTargetCount(deckLength: number, warBurnCount: 1 | 3, shortDeckRule: 'all-in' | 'lose'): number {
	if (shortDeckRule === 'all-in') {
		return Math.min(warBurnCount, Math.max(0, deckLength - 1));
	}
	return Math.min(warBurnCount, deckLength);
}

export function WarOverlay({
	gameState,
	player1Name,
	player2Name,
	fourColor,
	formatCardShortRank,
	formatCardSpokenLabel,
	onResolveWarFlip,
	onDismiss,
}: WarOverlayProps): JSX.Element {
	const { t } = useI18n('war');

	const [phase, setPhase] = useState<OverlayPhase>('countdown');
	const [warCycle, setWarCycle] = useState<number>(1);
	const [countdownStep, setCountdownStep] = useState<number>(3);
	const [p1DealtBurns, setP1DealtBurns] = useState<number>(0);
	const [p2DealtBurns, setP2DealtBurns] = useState<number>(0);

	// Archived corner piles (populated when chained ties repeat inside the same overlay)
	const [p1ArchivedCount, setP1ArchivedCount] = useState<number>(0);
	const [p2ArchivedCount, setP2ArchivedCount] = useState<number>(0);

	// Revealed deciding cards for the current cycle
	const [p1Decider, setP1Decider] = useState<FrenchCard | null>(null);
	const [p2Decider, setP2Decider] = useState<FrenchCard | null>(null);
	const [resolvedWinner, setResolvedWinner] = useState<PlayerId | 'draw' | null>(null);
	const [resolvedPotSize, setResolvedPotSize] = useState<number>(0);

	// Simultaneous Hold & Lift inside the overlay
	const [p1Held, setP1Held] = useState(false);
	const [p2Held, setP2Held] = useState(false);
	const [isLocked, setIsLocked] = useState(false);

	const p1PointersRef = useRef<Set<number>>(new Set());
	const p2PointersRef = useRef<Set<number>>(new Set());
	const p1KeyHeldRef = useRef(false);
	const p2KeyHeldRef = useRef(false);
	const isLockedRef = useRef(false);
	const releaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const p1BurnTarget = getBurnTargetCount(
		gameState.player1Deck.length,
		gameState.config.warBurnCount,
		gameState.config.shortDeckRule,
	);
	const p2BurnTarget = getBurnTargetCount(
		gameState.player2Deck.length,
		gameState.config.warBurnCount,
		gameState.config.shortDeckRule,
	);

	// Store targets for the active countdown cycle so deck updates don't re-trigger mid-cycle
	const cycleTargetsRef = useRef({ p1BurnTarget, p2BurnTarget, warBurnCount: gameState.config.warBurnCount });
	if (phase === 'countdown' && p1DealtBurns === 0 && p2DealtBurns === 0) {
		cycleTargetsRef.current = { p1BurnTarget, p2BurnTarget, warBurnCount: gameState.config.warBurnCount };
	}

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

	// Countdown 3 -> 2 -> 1 synced with one-by-one burn card dealing
	useEffect(() => {
		if (phase !== 'countdown') {
			return;
		}

		const tickMs = prefersReducedMotion() ? COUNTDOWN_REDUCED_MS : COUNTDOWN_TICK_MS;
		const { p1BurnTarget: target1, p2BurnTarget: target2, warBurnCount } = cycleTargetsRef.current;

		const applyTick = (step: number) => {
			setCountdownStep(step);
			const dealIndex = 4 - step; // step 3 -> 1st, step 2 -> 2nd, step 1 -> 3rd
			let dealtAny = false;

			if (warBurnCount === 3) {
				if (dealIndex <= target1) {
					setP1DealtBurns(dealIndex);
					dealtAny = true;
				}
				if (dealIndex <= target2) {
					setP2DealtBurns(dealIndex);
					dealtAny = true;
				}
			} else if (step === 1) {
				if (target1 >= 1) {
					setP1DealtBurns(1);
					dealtAny = true;
				}
				if (target2 >= 1) {
					setP2DealtBurns(1);
					dealtAny = true;
				}
			}

			if (dealtAny) {
				playCardFlip();
				triggerHaptic('light');
			} else {
				playTap();
			}
		};

		applyTick(3);

		const t2 = window.setTimeout(() => applyTick(2), tickMs);
		const t1 = window.setTimeout(() => applyTick(1), tickMs * 2);
		const tReady = window.setTimeout(() => {
			setPhase('ready');
		}, tickMs * 3);

		return () => {
			window.clearTimeout(t2);
			window.clearTimeout(t1);
			window.clearTimeout(tReady);
		};
	}, [phase, warCycle]);

	// Chained tie transition: archive current center pile to each player's relative top-right corner and restart countdown
	useEffect(() => {
		if (phase !== 'chained-tie') {
			return;
		}

		const pauseMs = prefersReducedMotion() ? 700 : CHAINED_TIE_PAUSE_MS;
		const timer = window.setTimeout(() => {
			setP1ArchivedCount((prev) => prev + 1 + p1DealtBurns);
			setP2ArchivedCount((prev) => prev + 1 + p2DealtBurns);
			setP1DealtBurns(0);
			setP2DealtBurns(0);
			setP1Decider(null);
			setP2Decider(null);
			setWarCycle((prev) => prev + 1);
			setPhase('countdown');
		}, pauseMs);

		return () => window.clearTimeout(timer);
	}, [phase, p1DealtBurns, p2DealtBurns]);

	// Auto-dismiss after resolution pause
	useEffect(() => {
		if (phase !== 'resolved') {
			return;
		}

		const timer = window.setTimeout(() => {
			onDismiss();
		}, RESOLVED_AUTO_DISMISS_MS);

		return () => window.clearTimeout(timer);
	}, [phase, onDismiss]);

	const triggerDeciderFlip = useCallback(() => {
		if (phase !== 'ready') {
			return;
		}
		resetHoldState();

		const nextState = onResolveWarFlip();
		setP1Decider(nextState.player1Card);
		setP2Decider(nextState.player2Card);

		if (nextState.inWar) {
			playRegression();
			triggerHaptic('warning');
			setPhase('chained-tie');
			return;
		}

		const winner: PlayerId | 'draw' =
			nextState.matchWinner === 'draw'
				? 'draw'
				: nextState.lastWinner === 'player1' || nextState.lastWinner === 'player2'
					? nextState.lastWinner
					: nextState.matchWinner === 'player1' || nextState.matchWinner === 'player2'
						? nextState.matchWinner
						: 'draw';

		setResolvedWinner(winner);
		setResolvedPotSize(nextState.lastPotSize);
		setPhase('resolved');

		if (nextState.matchWinner !== null) {
			playVictoryFanfare();
			triggerHaptic('success');
		} else {
			playCardFlip();
			triggerHaptic('success');
		}
	}, [onResolveWarFlip, phase, resetHoldState]);

	const syncHoldState = useCallback(() => {
		if (phase !== 'ready') {
			return;
		}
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
			if (!nextP1Held && !nextP2Held) {
				triggerDeciderFlip();
				return;
			}

			if (releaseTimerRef.current === null) {
				releaseTimerRef.current = setTimeout(() => {
					if (isLockedRef.current) {
						triggerDeciderFlip();
					}
				}, RELEASE_GRACE_MS);
			}
		}
	}, [phase, triggerDeciderFlip]);

	const handleZonePointerDown = useCallback(
		(player: PlayerId) => (event: ReactPointerEvent<HTMLButtonElement>) => {
			if (phase !== 'ready') {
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
		[phase, syncHoldState],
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

	// Dual-key hold support (A for Player 1, L for Player 2) inside overlay — no single-key shortcut
	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (phase !== 'ready') {
				return;
			}
			const key = event.key.toLowerCase();
			if (key === 'a' && !event.repeat) {
				event.preventDefault();
				p1KeyHeldRef.current = true;
				syncHoldState();
			} else if (key === 'l' && !event.repeat) {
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
	}, [phase, syncHoldState]);

	useEffect(() => {
		return () => {
			if (releaseTimerRef.current !== null) {
				clearTimeout(releaseTimerRef.current);
			}
		};
	}, []);

	const getReadyState = (held: boolean): 'idle' | 'holding' | 'locked' => {
		if (isLocked) return 'locked';
		if (held) return 'holding';
		return 'idle';
	};

	const getReadyLabel = (held: boolean): string => {
		if (phase === 'countdown') return t('warOverlay.dealingBurn');
		if (isLocked) return t('arena.lockedRelease');
		if (held) return t('arena.waitingOpponent');
		return t('arena.holdToReady');
	};

	const renderHalf = (player: PlayerId) => {
		const isP2 = player === 'player2';
		const name = isP2 ? player2Name : player1Name;
		const dealtBurns = isP2 ? p2DealtBurns : p1DealtBurns;
		const archivedCount = isP2 ? p2ArchivedCount : p1ArchivedCount;
		const deciderCard = isP2 ? p2Decider : p1Decider;
		const held = isP2 ? p2Held : p1Held;
		const isWinner = phase === 'resolved' && resolvedWinner === player;
		const burnIndices = Array.from({ length: dealtBurns }, (_, i) => i);

		return (
			<S.OverlayHalf
				data-rotated={isP2 ? 'true' : undefined}
				data-winner={isWinner ? 'true' : undefined}
				aria-label={name}
			>
				<S.HalfTopBar>
					<S.HalfPlayerMeta>
						<S.HalfPlayerName>{name}</S.HalfPlayerName>
					</S.HalfPlayerMeta>

					{archivedCount > 0 && (
						<S.ArchivedCornerPile
							key={`archive-${player}-${archivedCount}`}
							aria-label={t('warOverlay.archivedPileLabel', { count: archivedCount })}
						>
							<S.ArchivedMiniCard>
								<PlayingCard faceUp={false} as="div" ariaLabel={t('cards.faceDown')} />
							</S.ArchivedMiniCard>
							<Badge variant="solid" tone="warning" size="sm" tabular>
								+{archivedCount}
							</Badge>
						</S.ArchivedCornerPile>
					)}
				</S.HalfTopBar>

				<S.WarCardsStage>
					{burnIndices.length > 0 && (
						<S.BurnRow aria-label={t('arena.burnCardsLabel', { count: burnIndices.length })}>
							{burnIndices.map((idx) => (
								<S.DealtBurnCard key={`war-${warCycle}-${player}-burn-${idx}`}>
									<PlayingCard faceUp={false} as="div" ariaLabel={t('cards.faceDown')} />
								</S.DealtBurnCard>
							))}
						</S.BurnRow>
					)}

					<S.DeciderCardFrame
						data-revealed={deciderCard ? 'true' : undefined}
						data-winner={isWinner ? 'true' : undefined}
					>
						{deciderCard ? (
							<>
								<PlayingCard
									faceUp
									as="div"
									rankLabel={formatCardShortRank(deciderCard)}
									suit={deciderCard.suit}
									fourColor={fourColor}
									ariaLabel={formatCardSpokenLabel(deciderCard)}
									selected={isWinner}
								/>
								{isWinner && (
									<ArenaStyles.WinPulseRing
										key={`war-pulse-${player}-${warCycle}`}
										aria-hidden="true"
									/>
								)}
							</>
						) : (
							<PlayingCardSlot
								as="div"
								highlighted={phase === 'ready'}
								ariaLabel={t('warOverlay.deciderSlotLabel', { player: name })}
							/>
						)}
					</S.DeciderCardFrame>
				</S.WarCardsStage>

				<ArenaStyles.ReadyZonePad
					type="button"
					data-ready-pad="true"
					data-state={getReadyState(held)}
					data-war="true"
					aria-pressed={held}
					disabled={phase !== 'ready'}
					onPointerDown={handleZonePointerDown(player)}
					onPointerUp={handleZonePointerUpOrCancel(player)}
					onPointerCancel={handleZonePointerUpOrCancel(player)}
					onLostPointerCapture={handleZonePointerUpOrCancel(player)}
				>
					{getReadyLabel(held)}
				</ArenaStyles.ReadyZonePad>
			</S.OverlayHalf>
		);
	};

	const activeDepth = Math.max(warCycle, gameState.warDepth);
	const currentPotCount =
		phase === 'resolved' ? resolvedPotSize : gameState.potCards.length + p1DealtBurns + p2DealtBurns;

	const resolvedWinnerName =
		resolvedWinner === 'player1' ? player1Name : resolvedWinner === 'player2' ? player2Name : '';

	return (
		<S.OverlayBackdrop role="dialog" aria-modal="true" aria-label={t('warOverlay.ariaLabel')}>
			<S.OverlayGrid>
				{renderHalf('player2')}

				<S.CenterBanner data-phase={phase}>
					<S.CenterHeaderRow>
						<S.WarHeadline>
							{activeDepth > 1
								? t('warOverlay.chainedTitle', { depth: activeDepth })
								: t('warOverlay.title')}
						</S.WarHeadline>
						<Badge variant="solid" tone={phase === 'resolved' ? 'success' : 'warning'} size="md" tabular>
							{t('arena.potCount', { count: currentPotCount })}
						</Badge>
					</S.CenterHeaderRow>

					{phase === 'countdown' && (
						<S.CountdownNumber key={`tick-${warCycle}-${countdownStep}`}>{countdownStep}</S.CountdownNumber>
					)}

					{phase === 'ready' && <S.CenterMessage>{t('warOverlay.holdDecider')}</S.CenterMessage>}

					{phase === 'chained-tie' && (
						<S.CenterMessage>{t('warOverlay.chainedTie', { depth: activeDepth + 1 })}</S.CenterMessage>
					)}

					{phase === 'resolved' && (
						<>
							<S.CenterMessage>
								{resolvedWinner === 'draw'
									? t('warOverlay.drawBanner')
									: t('warOverlay.winnerBanner', {
											player: resolvedWinnerName,
											count: resolvedPotSize,
										})}
							</S.CenterMessage>
							<Button type="button" variant="primary" size="sm" onClick={onDismiss}>
								{t('warOverlay.continueButton')}
							</Button>
						</>
					)}
				</S.CenterBanner>

				{renderHalf('player1')}
			</S.OverlayGrid>
		</S.OverlayBackdrop>
	);
}
