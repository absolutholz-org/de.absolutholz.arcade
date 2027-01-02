import { DEFAULT_LANGUAGE } from '@arcade/lib-i18n/constants/languages';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { isSupportedLanguage } from '@arcade/lib-i18n/utils/detection';
import { recordGameResult } from '@arcade/lib-medals';
import {
	getNotificationPermission,
	notifyTurnIfHidden,
	requestTurnNotificationPermission,
} from '@arcade/lib-multiplayer/notifications';
import { extractRoomCode, generateRoomCode } from '@arcade/lib-multiplayer/roomCode';
import type { PlayerRole, RoomParticipant } from '@arcade/lib-multiplayer/types';
import { type CloudActionContext, useCloudRoom } from '@arcade/lib-multiplayer/useCloudRoom';
import { useUserProfile } from '@arcade/lib-ui';
import { Badge } from '@arcade/lib-ui/components/Badge';
import { Banner } from '@arcade/lib-ui/components/Banner';
import { Button } from '@arcade/lib-ui/components/Button';
import { Dialog } from '@arcade/lib-ui/components/Dialog';
import { GameControlStrip } from '@arcade/lib-ui/components/GameControlStrip';
import { GameHeader } from '@arcade/lib-ui/components/GameHeader';
import { GameRulesDialog } from '@arcade/lib-ui/components/GameRulesDialog';
import { GameSettingsDialog } from '@arcade/lib-ui/components/GameSettingsDialog';
import { GameSettingsPanel } from '@arcade/lib-ui/components/GameSettingsPanel';
import { GameStatusStrip } from '@arcade/lib-ui/components/GameStatusStrip';
import { Icon } from '@arcade/lib-ui/components/Icon';
import { ShareDialog } from '@arcade/lib-ui/components/ShareDialog';
import { Stack } from '@arcade/lib-ui/components/Stack';
import { Text } from '@arcade/lib-ui/components/Text';
import { TextField } from '@arcade/lib-ui/components/TextField';
import { DefeatDialog, VictoryDialog } from '@arcade/lib-ui/components/VictoryDialog';
import { VisuallyHidden } from '@arcade/lib-ui/components/VisuallyHidden';
import { useGameWakeLock } from '@arcade/lib-ui/hooks/useGameWakeLock';
import { GameLayout } from '@arcade/lib-ui/layouts/GameLayout';
import {
	type ChangeEvent,
	type FormEvent,
	type JSX,
	type ReactNode,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { BACKGAMMON_MEDAL_DEFINITIONS } from '../../config/medals.ts';
import {
	BACKGAMMON_SETTINGS_CONFIG,
	type BackgammonSettings,
	DEFAULT_BACKGAMMON_SETTINGS,
} from '../../config/settings.ts';
import {
	acceptDouble,
	applyMove,
	canConfirmTurn,
	canOfferDouble,
	confirmTurn,
	createInitialState,
	declineDouble,
	getLegalDestinationsForSource,
	offerDouble,
	rollDice,
	rollOpeningDice,
	startNextGame,
	startRematch,
	undoMove,
} from '../../engine/backgammonEngine.ts';
import {
	clearActiveGame,
	loadActiveGame,
	loadSettings,
	recordBackgammonRoundResult,
	saveActiveGame,
	saveSettings,
} from '../../engine/storage.ts';
import type {
	BackgammonOnlineAction,
	BackgammonPlayer,
	BackgammonState,
	MatchLength,
	MoveSource,
} from '../../engine/types.ts';
import { BackgammonBoard } from '../BackgammonBoard/BackgammonBoard.tsx';

export interface BackgammonGameProps {
	readonly lang?: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}

interface ResolvedSessionParams {
	readonly isOnlineMode: boolean;
	readonly role: PlayerRole;
	readonly roomId: string;
	readonly player1Name: string;
	readonly player2Name: string;
	readonly localPlayerName: string;
	readonly matchLength: MatchLength;
	readonly useDoublingCube: boolean;
	readonly hasExplicitP1: boolean;
	readonly hasExplicitName: boolean;
}

function parseMatchLength(raw: string | null): MatchLength {
	if (raw === '3') return 3;
	if (raw === '5') return 5;
	if (raw === '7') return 7;
	return 1;
}

function resolveSessionParams(defaultP1Name: string): ResolvedSessionParams {
	if (typeof window !== 'undefined') {
		const params = new URLSearchParams(window.location.search);
		const rawRoom = params.get('room');
		const isOnlineMode = params.get('mode') === 'online' || Boolean(rawRoom && rawRoom.trim().length > 0);
		const role: PlayerRole = params.get('role') === 'host' ? 'host' : 'guest';
		const roomId = rawRoom ? extractRoomCode(rawRoom) : isOnlineMode ? generateRoomCode() : '';
		const explicitName = params.get('name')?.trim();
		const hasExplicitName = Boolean(explicitName && explicitName.length > 0);
		const p1 = params.get('p1');
		const p2 = params.get('p2');
		const hasExplicitP1 = Boolean((p1 && p1.trim().length > 0) || hasExplicitName);
		const localPlayerName = hasExplicitName && explicitName ? explicitName : defaultP1Name;
		const matchLength = parseMatchLength(params.get('match'));
		const useDoublingCube = params.get('cube') === '1';

		if (isOnlineMode) {
			return {
				isOnlineMode: true,
				role,
				roomId,
				player1Name: role === 'host' ? localPlayerName : 'Host',
				player2Name: role === 'guest' ? localPlayerName : 'Player 2',
				localPlayerName,
				matchLength,
				useDoublingCube,
				hasExplicitP1,
				hasExplicitName,
			};
		}

		return {
			isOnlineMode: false,
			role: 'host',
			roomId: '',
			player1Name: hasExplicitP1 && p1 ? p1.trim() : defaultP1Name,
			player2Name: p2 && p2.trim().length > 0 ? p2.trim() : 'Player 2',
			localPlayerName,
			matchLength,
			useDoublingCube,
			hasExplicitP1,
			hasExplicitName: false,
		};
	}

	return {
		isOnlineMode: false,
		role: 'host',
		roomId: '',
		player1Name: defaultP1Name,
		player2Name: 'Player 2',
		localPlayerName: defaultP1Name,
		matchLength: 1,
		useDoublingCube: false,
		hasExplicitP1: false,
		hasExplicitName: false,
	};
}

function reduceOnlineAction(
	prevState: BackgammonState,
	action: BackgammonOnlineAction,
	_context: CloudActionContext,
): BackgammonState {
	switch (action.type) {
		case 'COMMIT_TURN':
			return action.payload.nextState;
		case 'OFFER_DOUBLE':
			return offerDouble(prevState);
		case 'ACCEPT_DOUBLE':
			return acceptDouble(prevState);
		case 'DECLINE_DOUBLE':
			return declineDouble(prevState);
		case 'START_NEXT_GAME':
			return startNextGame(prevState);
		default:
			return prevState;
	}
}

function handleGuestJoinState(prevState: BackgammonState, guest: RoomParticipant): BackgammonState {
	return {
		...prevState,
		player2Name: guest.name.trim() || 'Player 2',
	};
}

function isBackgammonComplete(state: BackgammonState): boolean {
	return state.isComplete;
}

function GameInner({
	lang,
	rulesContent,
}: {
	readonly lang: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}): JSX.Element {
	const { t, language } = useI18n('backgammon');
	const { t: tCommon } = useI18n('common');
	const { isAuthenticated, profile, name: defaultProfileName } = useUserProfile();

	const [sessionParams] = useState(() => resolveSessionParams(defaultProfileName));
	const { isOnlineMode, roomId } = sessionParams;

	useEffect(() => {
		if (!isOnlineMode || !roomId || typeof window === 'undefined') return;
		const url = new URL(window.location.href);
		if (url.searchParams.get('room') !== roomId) {
			url.searchParams.set('room', roomId);
			window.history.replaceState(null, '', url.toString());
		}
	}, [isOnlineMode, roomId]);

	const [isJoinDialogOpen, setIsJoinDialogOpen] = useState<boolean>(
		() => sessionParams.isOnlineMode && sessionParams.role === 'guest' && !sessionParams.hasExplicitName,
	);
	const [guestNameInput, setGuestNameInput] = useState<string>(() =>
		isAuthenticated && profile?.displayName ? profile.displayName.trim() : '',
	);
	const [hasEditedGuestName, setHasEditedGuestName] = useState<boolean>(false);
	const [confirmedGuestName, setConfirmedGuestName] = useState<string>(() => sessionParams.localPlayerName);
	const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
		getNotificationPermission(),
	);

	useEffect(() => {
		const profileName = profile?.displayName?.trim();
		if (isAuthenticated && !hasEditedGuestName && profileName && profileName.length > 0) {
			setGuestNameInput(profileName);
		}
	}, [isAuthenticated, profile?.displayName, hasEditedGuestName]);

	const [localState, setLocalState] = useState<BackgammonState>(() =>
		createInitialState({
			config: {
				mode: sessionParams.isOnlineMode ? 'online' : 'local',
				matchLength: sessionParams.matchLength,
				useDoublingCube: sessionParams.useDoublingCube,
				trackGammons: true,
			},
			player1Name: sessionParams.player1Name,
			player2Name: sessionParams.player2Name,
			skipOpeningRoll: sessionParams.isOnlineMode,
		}),
	);

	const cloudRoom = useCloudRoom<BackgammonState, BackgammonOnlineAction>({
		roomId,
		gameId: 'backgammon',
		playerName: sessionParams.role === 'host' ? sessionParams.player1Name : confirmedGuestName,
		initialGameState: localState,
		reducer: reduceOnlineAction,
		isCompleteCheck: isBackgammonComplete,
		onGuestJoin: handleGuestJoinState,
		roleHint: sessionParams.role,
		canJoin: sessionParams.role === 'host' || !isJoinDialogOpen,
		enabled: isOnlineMode,
	});

	// In online mode, keep an intra-turn draft state while it is our turn so dice rolls & undo stay instant
	const [onlineDraftState, setOnlineDraftState] = useState<BackgammonState | null>(null);
	const remoteVersionRef = useRef<number>(0);

	useEffect(() => {
		if (!isOnlineMode || !cloudRoom.room) return;
		if (cloudRoom.room.version !== remoteVersionRef.current) {
			remoteVersionRef.current = cloudRoom.room.version;
			setOnlineDraftState(null);
		}
	}, [isOnlineMode, cloudRoom.room]);

	const role: PlayerRole = isOnlineMode ? (cloudRoom.myRole ?? sessionParams.role) : 'host';
	const myPlayer: BackgammonPlayer = role === 'host' ? 'player1' : 'player2';

	const activeState: BackgammonState = isOnlineMode
		? (onlineDraftState ?? cloudRoom.room?.gameState ?? localState)
		: localState;

	const [selectedSource, setSelectedSource] = useState<MoveSource | null>(null);
	const [settings, setSettings] = useState<BackgammonSettings>(DEFAULT_BACKGAMMON_SETTINGS);
	const wakeLock = useGameWakeLock(BACKGAMMON_SETTINGS_CONFIG, !activeState.isComplete, settings);

	const [isRulesOpen, setIsRulesOpen] = useState(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [isShareOpen, setIsShareOpen] = useState(false);
	const [isCompletionOpen, setIsCompletionOpen] = useState(false);
	const [srAnnouncement, setSrAnnouncement] = useState<string>('');
	const [completedPlayTime, setCompletedPlayTime] = useState<number>(0);

	const startTimeRef = useRef<number>(Date.now());
	const prevOnlineCompleteRef = useRef<boolean>(false);

	// Load settings and resume active local game
	useEffect(() => {
		void loadSettings().then((persisted) => setSettings(persisted));

		if (!isOnlineMode && typeof window !== 'undefined') {
			const params = new URLSearchParams(window.location.search);
			if (params.get('resume') === 'true' && params.get('new') !== 'true') {
				void loadActiveGame().then((saved) => {
					if (saved && !saved.isComplete) {
						setLocalState(saved);
					}
				});
			}
		}
	}, [isOnlineMode]);

	const recordCompletion = useCallback(
		(finalState: BackgammonState, didWin: boolean) => {
			const playTime = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
			setCompletedPlayTime(playTime);
			const winType = finalState.lastGameResult?.winType ?? 'standard';
			const isGammon = winType === 'gammon';
			const isBackgammon = winType === 'backgammon';
			const playerKey: BackgammonPlayer = isOnlineMode ? myPlayer : (finalState.winner ?? 'player1');
			const hits = finalState.hitsInMatch[playerKey];

			void recordBackgammonRoundResult({
				won: didWin,
				playTimeSeconds: playTime,
				moves: finalState.totalMoves,
				isGammon,
				isBackgammon,
				hitsInMatch: hits,
			});

			void recordGameResult(
				{
					gameId: 'backgammon',
					won: didWin,
					playTimeSeconds: playTime,
					levelKey: 'standard',
					roundContext: {
						moves: finalState.totalMoves,
						isGammon,
						isBackgammon,
						hitsInMatch: hits,
					},
				},
				{ definitions: BACKGAMMON_MEDAL_DEFINITIONS },
			);
		},
		[isOnlineMode, myPlayer],
	);

	// Observe online match completion
	useEffect(() => {
		if (!isOnlineMode) return;
		const remoteState = cloudRoom.room?.gameState;
		if (!remoteState) return;

		if (remoteState.isComplete && !prevOnlineCompleteRef.current) {
			prevOnlineCompleteRef.current = true;
			const didIWin = remoteState.winner === myPlayer;
			setIsCompletionOpen(true);
			const winnerLabel = remoteState.winner === 'player1' ? remoteState.player1Name : remoteState.player2Name;
			setSrAnnouncement(didIWin ? t('victory.youWinTitle') : t('victory.youLoseMessage', { name: winnerLabel }));
			recordCompletion(remoteState, didIWin);
		} else if (!remoteState.isComplete && prevOnlineCompleteRef.current) {
			prevOnlineCompleteRef.current = false;
			setIsCompletionOpen(false);
			startTimeRef.current = Date.now();
		}
	}, [isOnlineMode, cloudRoom.room?.gameState, myPlayer, recordCompletion, t]);

	const isRoomActive = !isOnlineMode || cloudRoom.status === 'active';
	const isMyTurn = isOnlineMode ? cloudRoom.isMyTurn : !activeState.isComplete;
	const isOpponentJoined = isOnlineMode ? Boolean(cloudRoom.room?.guest) : true;
	const opponentName = myPlayer === 'player1' ? activeState.player2Name : activeState.player1Name;
	const activePlayerName = activeState.turn === 'player1' ? activeState.player1Name : activeState.player2Name;

	// Turn notifications when tab is hidden
	const prevIsMyTurnRef = useRef<boolean>(false);
	useEffect(() => {
		if (!isOnlineMode) return;
		if (isMyTurn && !prevIsMyTurnRef.current) {
			return notifyTurnIfHidden({
				title: t('title'),
				body: t('online.yourTurn'),
				tabTitlePrefix: t('lobby.yourTurnBadge'),
			});
		}
		prevIsMyTurnRef.current = isMyTurn;
		return undefined;
	}, [isOnlineMode, isMyTurn, t]);

	const updateCurrentState = useCallback(
		(next: BackgammonState) => {
			if (isOnlineMode) {
				setOnlineDraftState(next);
			} else {
				setLocalState(next);
				if (!next.isComplete) {
					void saveActiveGame(next);
				}
			}
		},
		[isOnlineMode],
	);

	const legalDestinations = useMemo(() => {
		if (selectedSource === null) return [];
		return getLegalDestinationsForSource(activeState, selectedSource);
	}, [activeState, selectedSource]);

	const handleRollDice = useCallback(() => {
		if (activeState.isComplete || (isOnlineMode && (!isMyTurn || !isRoomActive))) return;
		setSelectedSource(null);

		const next = activeState.phase === 'opening_roll' ? rollOpeningDice(activeState) : rollDice(activeState);
		updateCurrentState(next);

		if (next.dice) {
			const roller = next.turn === 'player1' ? next.player1Name : next.player2Name;
			if (activeState.phase === 'opening_roll') {
				setSrAnnouncement(t('game.openingRollWinner', { name: roller, d1: next.dice[0], d2: next.dice[1] }));
			} else {
				setSrAnnouncement(t('game.rolledAnnouncement', { name: roller, d1: next.dice[0], d2: next.dice[1] }));
			}
		}
	}, [activeState, isMyTurn, isOnlineMode, isRoomActive, t, updateCurrentState]);

	const executeMove = useCallback(
		(move: ReturnType<typeof getLegalDestinationsForSource>[number]) => {
			const next = applyMove(activeState, move);
			setSelectedSource(null);
			updateCurrentState(next);

			const moverName = activeState.turn === 'player1' ? activeState.player1Name : activeState.player2Name;
			if (move.to === 'off') {
				setSrAnnouncement(
					t('game.bearOffAnnouncement', {
						name: moverName,
						from: typeof move.from === 'number' ? move.from + 1 : t('game.barLabel'),
					}),
				);
			} else if (move.isHit) {
				setSrAnnouncement(t('game.hitAnnouncement', { name: moverName, point: move.to + 1 }));
			} else {
				setSrAnnouncement(
					t('game.movedAnnouncement', {
						name: moverName,
						from: typeof move.from === 'number' ? move.from + 1 : t('game.barLabel'),
						to: move.to + 1,
					}),
				);
			}
		},
		[activeState, t, updateCurrentState],
	);

	const handleSourceSelection = useCallback(
		(source: MoveSource) => {
			const destinations = getLegalDestinationsForSource(activeState, source);
			if (destinations.length === 0) {
				setSelectedSource(null);
				return;
			}
			// Quick-Tap Shortcut: if only 1 legal destination exists, move directly!
			if (destinations.length === 1 && destinations[0]) {
				executeMove(destinations[0]);
				return;
			}
			setSelectedSource((prev) => (prev === source ? null : source));
		},
		[activeState, executeMove],
	);

	const handlePointClick = useCallback(
		(index: number) => {
			if (activeState.phase !== 'moving' || activeState.isComplete) return;
			if (isOnlineMode && (!isMyTurn || !isRoomActive)) return;

			// Check if clicking a legal destination for the currently selected source
			if (selectedSource !== null) {
				const matchedDest = legalDestinations.find((m) => m.to === index);
				if (matchedDest) {
					executeMove(matchedDest);
					return;
				}
			}

			// Otherwise try selecting this point as a source
			const pt = activeState.points[index];
			if (pt && pt.owner === activeState.turn && pt.count > 0) {
				handleSourceSelection(index);
			} else {
				setSelectedSource(null);
			}
		},
		[
			activeState,
			executeMove,
			handleSourceSelection,
			isMyTurn,
			isOnlineMode,
			isRoomActive,
			legalDestinations,
			selectedSource,
		],
	);

	const handleBarClick = useCallback(() => {
		if (activeState.phase !== 'moving' || activeState.isComplete) return;
		if (isOnlineMode && (!isMyTurn || !isRoomActive)) return;
		if (activeState.bar[activeState.turn] === 0) return;

		handleSourceSelection('bar');
	}, [activeState, handleSourceSelection, isMyTurn, isOnlineMode, isRoomActive]);

	const handleBearOffClick = useCallback(() => {
		if (selectedSource === null) return;
		const bearOffMove = legalDestinations.find((m) => m.to === 'off');
		if (bearOffMove) {
			executeMove(bearOffMove);
		}
	}, [executeMove, legalDestinations, selectedSource]);

	const handleUndoMove = useCallback(() => {
		if (activeState.turnHistory.length === 0) return;
		setSelectedSource(null);
		updateCurrentState(undoMove(activeState));
	}, [activeState, updateCurrentState]);

	const handleConfirmTurn = useCallback(() => {
		if (!canConfirmTurn(activeState)) return;
		setSelectedSource(null);
		const next = confirmTurn(activeState);

		if (isOnlineMode) {
			setOnlineDraftState(null);
			void cloudRoom.dispatchAction({
				type: 'COMMIT_TURN',
				payload: { nextState: next },
			});
			return;
		}

		setLocalState(next);
		if (next.isComplete) {
			void clearActiveGame();
			setIsCompletionOpen(true);
			const winnerLabel = next.winner === 'player1' ? next.player1Name : next.player2Name;
			setSrAnnouncement(t('victory.winnerWins', { name: winnerLabel }));
			recordCompletion(next, true);
		} else {
			void saveActiveGame(next);
			const nextName = next.turn === 'player1' ? next.player1Name : next.player2Name;
			setSrAnnouncement(t('game.turn', { name: nextName }));
		}
	}, [activeState, cloudRoom, isOnlineMode, recordCompletion, t]);

	const handleOfferDouble = useCallback(() => {
		if (!canOfferDouble(activeState)) return;
		if (isOnlineMode) {
			void cloudRoom.dispatchAction({ type: 'OFFER_DOUBLE' });
			return;
		}
		updateCurrentState(offerDouble(activeState));
	}, [activeState, cloudRoom, isOnlineMode, updateCurrentState]);

	const handleAcceptDouble = useCallback(() => {
		if (isOnlineMode) {
			void cloudRoom.dispatchAction({ type: 'ACCEPT_DOUBLE' });
			return;
		}
		const next = acceptDouble(activeState);
		updateCurrentState(next);
		const responder = activeState.cubeOfferedBy === 'player1' ? activeState.player2Name : activeState.player1Name;
		setSrAnnouncement(t('game.cube.acceptedAnnouncement', { name: responder, value: next.cubeValue }));
	}, [activeState, cloudRoom, isOnlineMode, t, updateCurrentState]);

	const handleDeclineDouble = useCallback(() => {
		if (isOnlineMode) {
			void cloudRoom.dispatchAction({ type: 'DECLINE_DOUBLE' });
			return;
		}
		const next = declineDouble(activeState);
		setLocalState(next);
		if (next.isComplete) {
			void clearActiveGame();
			setIsCompletionOpen(true);
			recordCompletion(next, true);
		} else {
			void saveActiveGame(next);
		}
	}, [activeState, cloudRoom, isOnlineMode, recordCompletion]);

	const handleStartNextGame = useCallback(() => {
		if (isOnlineMode) {
			void cloudRoom.dispatchAction({ type: 'START_NEXT_GAME' });
			return;
		}
		updateCurrentState(startNextGame(activeState));
	}, [activeState, cloudRoom, isOnlineMode, updateCurrentState]);

	const handlePlayAgain = useCallback(() => {
		if (isOnlineMode && role !== 'host') return;
		setIsCompletionOpen(false);
		setSelectedSource(null);
		startTimeRef.current = Date.now();

		const next = startRematch(activeState);
		if (isOnlineMode) {
			const nextStarterRole: PlayerRole = next.startingPlayer === 'player1' ? 'host' : 'guest';
			void cloudRoom.acceptRematch(next, nextStarterRole);
			return;
		}

		setLocalState(next);
		void saveActiveGame(next);
	}, [activeState, cloudRoom, isOnlineMode, role]);

	const handleBackToMenu = useCallback(() => {
		if (!isOnlineMode) {
			void clearActiveGame();
		}
		window.location.href = `/backgammon/${lang}/`;
	}, [isOnlineMode, lang]);

	const handleLeaveRoom = useCallback(async () => {
		await cloudRoom.leaveRoom();
		window.location.href = `/backgammon/${lang}/`;
	}, [cloudRoom, lang]);

	const handleConfirmGuestJoin = useCallback(() => {
		const fallbackName =
			(isAuthenticated && profile?.displayName?.trim()) || defaultProfileName || t('lobby.player2Default');
		setConfirmedGuestName(guestNameInput.trim() || fallbackName);
		setIsJoinDialogOpen(false);
	}, [defaultProfileName, guestNameInput, isAuthenticated, profile?.displayName, t]);

	const inviteUrl =
		typeof window !== 'undefined' && roomId
			? `${window.location.origin}/backgammon/${lang}/game?room=${roomId}`
			: '';

	const winnerName =
		activeState.winner === 'player1'
			? activeState.player1Name
			: activeState.winner === 'player2'
				? activeState.player2Name
				: '';

	const didIWin = activeState.winner === myPlayer;
	const isLocalVictory = !isOnlineMode && activeState.isComplete;
	const isOnlineVictory = isOnlineMode && activeState.isComplete && didIWin;
	const isOnlineDefeat = isOnlineMode && activeState.isComplete && !didIWin;

	const statusText = useMemo(() => {
		if (isOnlineMode) {
			if (cloudRoom.status === 'error') return cloudRoom.error ?? t('online.roomNotFound');
			if (cloudRoom.status === 'abandoned') return t('online.roomClosedBy', { name: opponentName });
			if (cloudRoom.status === 'not-found') return t('online.roomNotFound');
			if (cloudRoom.status === 'room-full') return t('online.roomFull');
			if (cloudRoom.status === 'initializing' || cloudRoom.status === 'idle') return t('online.connecting');
			if (cloudRoom.status === 'waiting' || !isOpponentJoined) return t('online.waitingForOpponent');
		}
		if (activeState.isComplete) {
			if (isOnlineMode) {
				return didIWin ? t('victory.youWinTitle') : t('victory.youLoseTitle');
			}
			return t('victory.winnerWins', { name: winnerName });
		}
		if (activeState.phase === 'no_moves') {
			return t('game.noLegalMoves');
		}
		if (isOnlineMode) {
			return isMyTurn ? t('online.yourTurn') : t('online.opponentTurn', { name: activePlayerName });
		}
		return t('game.turn', { name: activePlayerName });
	}, [
		activePlayerName,
		activeState.isComplete,
		activeState.phase,
		cloudRoom.error,
		cloudRoom.status,
		didIWin,
		isMyTurn,
		isOnlineMode,
		isOpponentJoined,
		opponentName,
		t,
		winnerName,
	]);

	const statusState =
		isOnlineMode && cloudRoom.status === 'abandoned'
			? 'danger'
			: activeState.isComplete
				? isOnlineDefeat
					? 'danger'
					: 'solved'
				: activeState.phase === 'no_moves'
					? 'warning'
					: 'default';

	const isBoardDisabled = activeState.isComplete || (isOnlineMode && (!isMyTurn || !isRoomActive));
	const canDoubleNow = canOfferDouble(activeState) && !isBoardDisabled;
	const showCubeDecision = activeState.phase === 'cube_offered' && (!isOnlineMode || isMyTurn);

	const winTypeLabel = (type: string) => {
		if (type === 'gammon') return t('game.winTypes.gammon');
		if (type === 'backgammon') return t('game.winTypes.backgammon');
		if (type === 'resign_cube') return t('game.winTypes.resignCube');
		return t('game.winTypes.standard');
	};

	return (
		<GameLayout
			header={
				<GameHeader
					backHref={`/backgammon/${lang}/`}
					backLabel={t('controls.backToLobby')}
					title={isOnlineMode ? t('online.roomCode', { code: roomId.toUpperCase() }) : t('title')}
					onOpenRules={() => setIsRulesOpen(true)}
					rulesLabel={tCommon('navigation.rules')}
					onOpenSettings={() => setIsSettingsOpen(true)}
					settingsLabel={t('settings.title')}
					actions={
						isOnlineMode ? (
							<Button
								type="button"
								variant="ghost"
								size="md"
								isIconOnly
								onClick={() => setIsShareOpen(true)}
								aria-label={tCommon('share.shareRoom')}
								title={tCommon('share.shareRoom')}
								leadingIcon={<Icon name="share" size="sm" />}
							/>
						) : undefined
					}
				/>
			}
			status={
				<Stack direction="column" spacing="xs">
					{isOnlineMode && cloudRoom.status === 'waiting' && (
						<Banner
							variant="info"
							statusLabel={t('online.waitingForOpponent')}
							message={t('online.waitingBannerMessage', { code: roomId.toUpperCase() })}
							action={
								<Button
									variant="outline"
									size="sm"
									type="button"
									leadingIcon={<Icon name="share" size="xs" />}
									onClick={() => setIsShareOpen(true)}
								>
									{tCommon('share.shareRoom')}
								</Button>
							}
						/>
					)}

					{isOnlineMode && cloudRoom.status === 'abandoned' && (
						<Banner
							variant="danger"
							statusLabel={t('lobby.closedBadge')}
							message={t('online.roomClosedBy', { name: opponentName })}
							action={
								<Button variant="outline" size="sm" type="button" onClick={handleBackToMenu}>
									{t('controls.backToLobby')}
								</Button>
							}
						/>
					)}

					{activeState.phase === 'game_over' && activeState.lastGameResult && (
						<Banner
							variant="success"
							statusLabel={t('game.matchScore', { target: activeState.config.matchLength })}
							message={t('game.gameWonBanner', {
								name:
									activeState.lastGameResult.winner === 'player1'
										? activeState.player1Name
										: activeState.player2Name,
								type: winTypeLabel(activeState.lastGameResult.winType),
								points: activeState.lastGameResult.pointsAwarded,
							})}
							action={
								!isOnlineMode || isMyTurn ? (
									<Button type="button" variant="primary" size="sm" onClick={handleStartNextGame}>
										{t('game.nextGame')}
									</Button>
								) : undefined
							}
						/>
					)}

					{showCubeDecision && (
						<Banner
							variant="warning"
							statusLabel={t('game.cube.label', { value: activeState.cubeValue * 2 })}
							message={t('game.cube.offeredMessage', {
								name:
									activeState.cubeOfferedBy === 'player1'
										? activeState.player1Name
										: activeState.player2Name,
								value: activeState.cubeValue * 2,
							})}
							action={
								<Stack direction="row" spacing="xs">
									<Button type="button" variant="primary" size="sm" onClick={handleAcceptDouble}>
										{t('game.cube.accept', { value: activeState.cubeValue * 2 })}
									</Button>
									<Button type="button" variant="outline" size="sm" onClick={handleDeclineDouble}>
										{t('game.cube.decline')}
									</Button>
								</Stack>
							}
						/>
					)}

					<Stack direction="row" spacing="sm" align="center" justify="center" wrap>
						<Badge
							variant={!activeState.isComplete && activeState.turn === 'player1' ? 'subtle' : 'outline'}
							tone={!activeState.isComplete && activeState.turn === 'player1' ? 'accent' : 'neutral'}
							size="md"
						>
							{activeState.player1Name} · {activeState.matchScore.player1}/
							{activeState.config.matchLength}
						</Badge>
						<Text as="span" variant="small">
							vs
						</Text>
						<Badge
							variant={!activeState.isComplete && activeState.turn === 'player2' ? 'subtle' : 'outline'}
							tone={!activeState.isComplete && activeState.turn === 'player2' ? 'accent' : 'neutral'}
							size="md"
						>
							{activeState.player2Name} · {activeState.matchScore.player2}/
							{activeState.config.matchLength}
						</Badge>

						{canDoubleNow && (
							<Button type="button" variant="outline" size="sm" onClick={handleOfferDouble}>
								{t('game.cube.offerDouble', { value: activeState.cubeValue * 2 })}
							</Button>
						)}

						{isOnlineMode && notifPermission === 'default' && (
							<Button
								variant="ghost"
								size="sm"
								type="button"
								onClick={() => {
									void requestTurnNotificationPermission().then((perm) => setNotifPermission(perm));
								}}
							>
								{t('online.enableNotifications')}
							</Button>
						)}

						{isOnlineMode && cloudRoom.status !== 'abandoned' && (
							<Button variant="ghost" size="sm" type="button" onClick={() => void handleLeaveRoom()}>
								{t('online.leaveRoom')}
							</Button>
						)}
					</Stack>

					<GameStatusStrip statusText={statusText} statusState={statusState} hideTimer />
				</Stack>
			}
			toolbar={
				<GameControlStrip
					onUndo={handleUndoMove}
					canUndo={activeState.turnHistory.length > 0 && !isBoardDisabled}
					onRestart={handlePlayAgain}
					canRestart={
						isOnlineMode
							? role === 'host' && activeState.isComplete
							: activeState.totalMoves > 0 || activeState.isComplete
					}
					onNewGame={handleBackToMenu}
					canNewGame={true}
					newGameLabel={t('controls.backToLobby')}
					hasActiveProgress={activeState.totalMoves > 0}
					isComplete={activeState.isComplete}
				/>
			}
		>
			<VisuallyHidden>
				<output aria-live="polite">{srAnnouncement}</output>
			</VisuallyHidden>

			<BackgammonBoard
				state={activeState}
				selectedSource={selectedSource}
				legalDestinations={legalDestinations}
				disabled={isBoardDisabled}
				checkerSymbols={settings.checkerSymbols}
				showPipCount={settings.showPipCount}
				showPointNumbers={settings.showPointNumbers}
				isLocalMode={!isOnlineMode}
				onPointClick={handlePointClick}
				onBarClick={handleBarClick}
				onBearOffClick={handleBearOffClick}
				onRollDice={handleRollDice}
				onConfirmTurn={handleConfirmTurn}
				onUndoMove={handleUndoMove}
				canConfirm={canConfirmTurn(activeState)}
				canUndo={activeState.turnHistory.length > 0}
			/>

			<GameRulesDialog isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} gameTitle={t('title')}>
				{rulesContent}
			</GameRulesDialog>

			<GameSettingsDialog isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} gameTitle={t('title')}>
				<GameSettingsPanel
					config={BACKGAMMON_SETTINGS_CONFIG}
					lang={lang}
					mode="compact"
					onSettingsChange={(newSettings) => {
						setSettings(newSettings as BackgammonSettings);
						void saveSettings(newSettings as BackgammonSettings);
					}}
					wakeLockActive={wakeLock.isActive}
				/>
			</GameSettingsDialog>

			<VictoryDialog
				isOpen={isCompletionOpen && (isLocalVictory || isOnlineVictory)}
				onClose={() => setIsCompletionOpen(false)}
				title={isOnlineMode ? t('victory.youWinTitle') : t('victory.winnerWins', { name: winnerName })}
				message={
					activeState.lastGameResult
						? t('victory.pointsAwarded', {
								points: activeState.lastGameResult.pointsAwarded,
								type: winTypeLabel(activeState.lastGameResult.winType),
							})
						: isOnlineMode
							? t('victory.youWinMessage', { name: opponentName })
							: t('victory.winnerWins', { name: winnerName })
				}
				elapsedSeconds={completedPlayTime}
				movesCount={activeState.totalMoves}
				onPlayAgain={!isOnlineMode || role === 'host' ? handlePlayAgain : undefined}
				playAgainLabel={t('victory.playAgain')}
				statsHref={`/backgammon/${language}/stats`}
				medalsHref={`/backgammon/${language}/medals`}
				onLobby={handleBackToMenu}
				lobbyLabel={t('victory.backToMenu')}
			>
				{isOnlineMode && role === 'guest' && (
					<Text as="p" variant="small">
						{t('online.waitingForHostNewGame', { name: activeState.player1Name })}
					</Text>
				)}
			</VictoryDialog>

			<DefeatDialog
				isOpen={isCompletionOpen && isOnlineDefeat}
				onClose={() => setIsCompletionOpen(false)}
				title={t('victory.youLoseTitle')}
				message={t('victory.youLoseMessage', { name: winnerName })}
				elapsedSeconds={completedPlayTime}
				movesCount={activeState.totalMoves}
				onPlayAgain={role === 'host' ? handlePlayAgain : undefined}
				playAgainLabel={t('victory.playAgain')}
				statsHref={`/backgammon/${language}/stats`}
				medalsHref={`/backgammon/${language}/medals`}
				onLobby={handleBackToMenu}
				lobbyLabel={t('victory.backToMenu')}
			>
				{role === 'guest' && (
					<Text as="p" variant="small">
						{t('online.waitingForHostNewGame', { name: activeState.player1Name })}
					</Text>
				)}
			</DefeatDialog>

			{isOnlineMode && (
				<ShareDialog
					id="backgammon-share-room-dialog"
					isOpen={isShareOpen}
					onClose={() => setIsShareOpen(false)}
					title={tCommon('share.shareRoom')}
					shareUrl={inviteUrl}
					shareText={t('online.waitingBannerMessage', { code: roomId.toUpperCase() })}
					roomCode={roomId.toUpperCase()}
					copySuccessMessage={t('online.inviteLinkCopied')}
				/>
			)}

			{isOnlineMode && role === 'guest' && (
				<Dialog
					id="backgammon-join-room-dialog"
					isOpen={isJoinDialogOpen}
					title={t('lobby.joinSession')}
					message={t('online.roomCode', { code: roomId.toUpperCase() })}
					confirmText={t('lobby.joinSession')}
					cancelText={t('controls.backToLobby')}
					onConfirm={handleConfirmGuestJoin}
					onCancel={handleBackToMenu}
				>
					<form
						onSubmit={(e: FormEvent) => {
							e.preventDefault();
							handleConfirmGuestJoin();
						}}
					>
						<TextField
							label={t('lobby.yourNameLabel')}
							placeholder={defaultProfileName || t('lobby.player2Default')}
							value={guestNameInput}
							onChange={(e: ChangeEvent<HTMLInputElement>) => {
								setHasEditedGuestName(true);
								setGuestNameInput(e.target.value);
							}}
							maxLength={24}
							autoFocus
							fullWidth
						/>
					</form>
				</Dialog>
			)}
		</GameLayout>
	);
}

export function BackgammonGame(props: BackgammonGameProps): JSX.Element {
	const activeLang: SupportedLanguageCode =
		props.lang && isSupportedLanguage(props.lang) ? props.lang : DEFAULT_LANGUAGE;

	return (
		<I18nProvider language={activeLang}>
			<GameInner lang={activeLang} rulesContent={props.rulesContent} />
		</I18nProvider>
	);
}
