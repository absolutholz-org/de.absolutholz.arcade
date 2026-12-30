import { playDrop, playRegression, playVictoryFanfare } from '@arcade/lib-audio';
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
import { TurnDialog } from '@arcade/lib-ui/components/TurnDialog';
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
import { DROP_FOUR_MEDAL_DEFINITIONS } from '../../config/medals.ts';
import { DEFAULT_DROP_FOUR_SETTINGS, DROP_FOUR_SETTINGS_CONFIG, type DropFourSettings } from '../../config/settings.ts';
import { createInitialState, reduceDropFour } from '../../engine/dropFourEngine.ts';
import { loadSettings, recordDropFourRoundResult, saveSettings } from '../../engine/storage.ts';
import type { DiscColor, DropFourAction, DropFourState } from '../../engine/types.ts';
import { useLocalDropFour } from '../../hooks/useLocalDropFour.ts';
import { DropFourBoard, MiniDisc } from '../DropFourBoard/DropFourBoard.tsx';

export interface DropFourGameProps {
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
	readonly hasExplicitP1: boolean;
	readonly hasExplicitName: boolean;
}

function resolveSessionParams(defaultP1Name: string): ResolvedSessionParams {
	const fallbackP1 = defaultP1Name.trim() || 'Player 1';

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
		const localPlayerName = hasExplicitName && explicitName ? explicitName : fallbackP1;

		if (isOnlineMode) {
			return {
				isOnlineMode: true,
				role,
				roomId,
				player1Name: role === 'host' ? localPlayerName : 'Host',
				player2Name: role === 'guest' ? localPlayerName : 'Player 2',
				localPlayerName,
				hasExplicitP1,
				hasExplicitName,
			};
		}

		return {
			isOnlineMode: false,
			role: 'host',
			roomId: '',
			player1Name: hasExplicitP1 && p1 ? p1.trim() : fallbackP1,
			player2Name: p2 && p2.trim().length > 0 ? p2.trim() : 'Player 2',
			localPlayerName,
			hasExplicitP1,
			hasExplicitName: false,
		};
	}

	return {
		isOnlineMode: false,
		role: 'host',
		roomId: '',
		player1Name: fallbackP1,
		player2Name: 'Player 2',
		localPlayerName: fallbackP1,
		hasExplicitP1: false,
		hasExplicitName: false,
	};
}

function reduceOnlineAction(
	prevState: DropFourState,
	action: DropFourAction,
	context: CloudActionContext,
): DropFourState {
	if (action.type === 'DROP_DISC') {
		const senderDisc: DiscColor = context.senderRole === 'host' ? 'red' : 'yellow';
		return reduceDropFour(prevState, {
			type: 'DROP_DISC',
			payload: {
				col: action.payload.col,
				senderDisc,
			},
		});
	}
	return reduceDropFour(prevState, action);
}

function handleGuestJoinState(prevState: DropFourState, guest: RoomParticipant): DropFourState {
	return {
		...prevState,
		player2Name: guest.name.trim() || 'Player 2',
	};
}

function isDropFourComplete(state: DropFourState): boolean {
	return state.isComplete;
}

function GameInner({
	lang,
	rulesContent,
}: {
	readonly lang: SupportedLanguageCode;
	readonly rulesContent?: ReactNode;
}): JSX.Element {
	const { t, language } = useI18n('drop-four');
	const { t: tCommon } = useI18n('common');
	const { isAuthenticated, profile, name: defaultProfileName } = useUserProfile();

	const [sessionParams] = useState(() => resolveSessionParams(defaultProfileName));
	const { isOnlineMode, roomId } = sessionParams;

	// Persist ?room=<code> in URL so refreshing never spawns a duplicate room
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

	const localGame = useLocalDropFour({
		enabled: !isOnlineMode,
		initialPlayer1Name: sessionParams.player1Name,
		initialPlayer2Name: sessionParams.player2Name,
		profileDisplayName: profile?.displayName?.trim() || defaultProfileName,
		hasExplicitPlayer1: sessionParams.hasExplicitP1,
	});

	const [initialOnlineState] = useState<DropFourState>(() =>
		createInitialState('red', sessionParams.player1Name, sessionParams.player2Name),
	);

	const cloudRoom = useCloudRoom<DropFourState, DropFourAction>({
		roomId,
		gameId: 'drop-four',
		playerName: sessionParams.role === 'host' ? sessionParams.player1Name : confirmedGuestName,
		initialGameState: initialOnlineState,
		reducer: reduceOnlineAction,
		isCompleteCheck: isDropFourComplete,
		onGuestJoin: handleGuestJoinState,
		roleHint: sessionParams.role,
		canJoin: sessionParams.role === 'host' || !isJoinDialogOpen,
		enabled: isOnlineMode,
	});

	const role: PlayerRole = isOnlineMode ? (cloudRoom.myRole ?? sessionParams.role) : 'host';
	const activeState: DropFourState = isOnlineMode
		? (cloudRoom.room?.gameState ?? initialOnlineState)
		: localGame.state;

	const [settings, setSettings] = useState<DropFourSettings>(DEFAULT_DROP_FOUR_SETTINGS);
	const wakeLock = useGameWakeLock(DROP_FOUR_SETTINGS_CONFIG, !activeState.isComplete, settings);

	const [isRulesOpen, setIsRulesOpen] = useState(false);
	const [isSettingsOpen, setIsSettingsOpen] = useState(false);
	const [isShareOpen, setIsShareOpen] = useState(false);
	const [isCompletionOpen, setIsCompletionOpen] = useState(false);
	const [isTurnDialogOpen, setIsTurnDialogOpen] = useState(false);
	const [isAbandonDialogOpen, setIsAbandonDialogOpen] = useState(false);
	const [srAnnouncement, setSrAnnouncement] = useState<string>('');
	const [completedPlayTime, setCompletedPlayTime] = useState<number>(0);

	const startTimeRef = useRef<number>(Date.now());
	const prevOnlineCompleteRef = useRef<boolean>(false);
	const prevOnlineMoveCountRef = useRef<number>(0);

	useEffect(() => {
		void loadSettings().then((persistedSettings) => {
			setSettings(persistedSettings);
		});
	}, []);

	const getDiscLabel = useCallback(
		(disc: DiscColor): string => (disc === 'red' ? t('discs.red') : t('discs.yellow')),
		[t],
	);

	// Observe online state transitions for both Host and Guest
	useEffect(() => {
		if (!isOnlineMode) return;

		if (activeState.moveCount > prevOnlineMoveCountRef.current && activeState.lastMove) {
			if (!activeState.isComplete) {
				playDrop();
			}
		}
		prevOnlineMoveCountRef.current = activeState.moveCount;

		if (activeState.isComplete && !prevOnlineCompleteRef.current) {
			prevOnlineCompleteRef.current = true;
			const playTime = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
			setCompletedPlayTime(playTime);

			const myDisc: DiscColor = role === 'host' ? 'red' : 'yellow';
			const didIWin = activeState.winner === myDisc;
			const isDraw = activeState.winner === 'draw';
			const isDiagonalWin = activeState.winAxis === 'diagonal-down' || activeState.winAxis === 'diagonal-up';

			if (didIWin) {
				playVictoryFanfare();
				setSrAnnouncement(t('victory.youWinTitle'));
			} else if (isDraw) {
				playDrop();
				setSrAnnouncement(t('victory.drawTitle'));
			} else {
				playRegression();
				const winnerLabel = activeState.winner === 'red' ? activeState.player1Name : activeState.player2Name;
				const winnerDiscLabel = activeState.winner === 'red' ? getDiscLabel('red') : getDiscLabel('yellow');
				setSrAnnouncement(t('victory.youLoseMessage', { name: winnerLabel, disc: winnerDiscLabel }));
			}

			setIsCompletionOpen(true);

			void recordDropFourRoundResult({
				won: didIWin,
				isDraw,
				isDiagonalWin,
				playTimeSeconds: playTime,
				moves: activeState.moveCount,
			});

			void recordGameResult(
				{
					gameId: 'drop-four',
					won: didIWin,
					playTimeSeconds: playTime,
					levelKey: 'standard',
					roundContext: {
						moves: activeState.moveCount,
						discsDropped: activeState.moveCount,
						isDiagonalWin,
						isDraw,
					},
				},
				{ definitions: DROP_FOUR_MEDAL_DEFINITIONS },
			);
		} else if (!activeState.isComplete && prevOnlineCompleteRef.current) {
			prevOnlineCompleteRef.current = false;
			setIsCompletionOpen(false);
			startTimeRef.current = Date.now();
		}
	}, [isOnlineMode, activeState, role, t, getDiscLabel]);

	const activePlayerName = useMemo(() => {
		return activeState.currentTurn === 'red' ? activeState.player1Name : activeState.player2Name;
	}, [activeState.currentTurn, activeState.player1Name, activeState.player2Name]);

	const winnerName = useMemo(() => {
		if (activeState.winner === 'red') return activeState.player1Name;
		if (activeState.winner === 'yellow') return activeState.player2Name;
		return null;
	}, [activeState.winner, activeState.player1Name, activeState.player2Name]);

	const myDisc: DiscColor = role === 'host' ? 'red' : 'yellow';
	const opponentDisc: DiscColor = myDisc === 'red' ? 'yellow' : 'red';
	const opponentName = myDisc === 'red' ? activeState.player2Name : activeState.player1Name;
	const didIWin = activeState.winner === myDisc;
	const isRoomActive = !isOnlineMode || cloudRoom.status === 'active';
	const isMyTurn = isOnlineMode ? cloudRoom.isMyTurn : !activeState.isComplete;
	const isOpponentJoined = isOnlineMode ? Boolean(cloudRoom.room?.guest) : true;

	// Notify when it becomes the player's turn while the tab is hidden
	const prevIsMyTurnRef = useRef<boolean>(false);
	useEffect(() => {
		if (!isOnlineMode) return;
		if (isMyTurn && !prevIsMyTurnRef.current) {
			prevIsMyTurnRef.current = true;
			return notifyTurnIfHidden({
				title: t('title'),
				body: t('online.yourTurn', { disc: getDiscLabel(myDisc) }),
				tabTitlePrefix: t('lobby.yourTurnBadge'),
			});
		}
		prevIsMyTurnRef.current = isMyTurn;
		return undefined;
	}, [isOnlineMode, isMyTurn, myDisc, getDiscLabel, t]);

	const inviteUrl =
		typeof window !== 'undefined' && roomId
			? `${window.location.origin}/drop-four/${lang}/game?room=${roomId}`
			: '';

	const handleConfirmGuestJoin = useCallback(() => {
		const fallbackName =
			(isAuthenticated && profile?.displayName?.trim()) || defaultProfileName || t('lobby.player2Default');
		const resolvedName = guestNameInput.trim() || fallbackName;
		setConfirmedGuestName(resolvedName);
		setIsJoinDialogOpen(false);
	}, [defaultProfileName, guestNameInput, isAuthenticated, profile?.displayName, t]);

	const handleFullColumnAttempt = useCallback(
		(col: number) => {
			playRegression();
			setSrAnnouncement(t('game.columnFullAnnouncement', { col: col + 1 }));
		},
		[t],
	);

	const handleDropColumn = useCallback(
		(col: number) => {
			if (activeState.isComplete) return;

			if (isOnlineMode) {
				if (!isMyTurn || !isRoomActive) return;
				playDrop();
				void cloudRoom.dispatchAction({
					type: 'DROP_DISC',
					payload: { col, senderDisc: myDisc },
				});
				return;
			}

			const droppingPlayerName = activePlayerName;
			const droppingDisc = localGame.state.currentTurn;
			const nextState = localGame.dropDisc(col);
			if (!nextState) {
				handleFullColumnAttempt(col);
				return;
			}

			if (nextState.isComplete) {
				const playTime = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
				setCompletedPlayTime(playTime);
				const won = nextState.winner === 'red' || nextState.winner === 'yellow';
				const isDraw = nextState.winner === 'draw';
				const isDiagonalWin = nextState.winAxis === 'diagonal-down' || nextState.winAxis === 'diagonal-up';

				if (won) {
					playVictoryFanfare();
					const winnerLabel = nextState.winner === 'red' ? nextState.player1Name : nextState.player2Name;
					setSrAnnouncement(t('victory.winnerWins', { name: winnerLabel }));
				} else {
					playDrop();
					setSrAnnouncement(t('victory.drawTitle'));
				}

				setIsCompletionOpen(true);

				void recordDropFourRoundResult({
					won,
					isDraw,
					isDiagonalWin,
					playTimeSeconds: playTime,
					moves: nextState.moveCount,
				});

				void recordGameResult(
					{
						gameId: 'drop-four',
						won,
						playTimeSeconds: playTime,
						levelKey: 'standard',
						roundContext: {
							moves: nextState.moveCount,
							discsDropped: nextState.moveCount,
							isDiagonalWin,
							isDraw,
						},
					},
					{ definitions: DROP_FOUR_MEDAL_DEFINITIONS },
				);
			} else {
				playDrop();
				const placedRow = nextState.lastMove ? nextState.lastMove.row + 1 : 1;
				setSrAnnouncement(
					t('game.dropDiscAnnouncement', {
						name: droppingPlayerName,
						disc: getDiscLabel(droppingDisc),
						col: col + 1,
						row: placedRow,
					}),
				);
				if (settings.confirmTurnPass) {
					setIsTurnDialogOpen(true);
				}
			}
		},
		[
			activePlayerName,
			activeState.isComplete,
			cloudRoom,
			getDiscLabel,
			handleFullColumnAttempt,
			isMyTurn,
			isOnlineMode,
			isRoomActive,
			localGame,
			myDisc,
			settings.confirmTurnPass,
			t,
		],
	);

	const rematchRequester = cloudRoom.room?.rematchRequestedBy ?? null;
	const isRematchRequestedByOpponent = Boolean(
		isOnlineMode && activeState.isComplete && rematchRequester && rematchRequester !== cloudRoom.myUid,
	);
	const isRematchWaitingForOpponent = Boolean(
		isOnlineMode && activeState.isComplete && rematchRequester && rematchRequester === cloudRoom.myUid,
	);

	const handleLocalRematch = useCallback(() => {
		setIsCompletionOpen(false);
		setIsTurnDialogOpen(false);
		startTimeRef.current = Date.now();
		localGame.resetGame();
	}, [localGame]);

	const handleOnlineRematchAction = useCallback(() => {
		if (!isOnlineMode || !activeState.isComplete) return;

		if (isRematchRequestedByOpponent) {
			setIsCompletionOpen(false);
			startTimeRef.current = Date.now();
			const nextState = reduceDropFour(activeState, { type: 'RESET_GAME' });
			const nextStarterRole: PlayerRole = nextState.startingPlayer === 'red' ? 'host' : 'guest';
			void cloudRoom.acceptRematch(nextState, nextStarterRole);
			return;
		}

		if (!isRematchWaitingForOpponent) {
			void cloudRoom.requestRematch();
		}
	}, [activeState, cloudRoom, isOnlineMode, isRematchRequestedByOpponent, isRematchWaitingForOpponent]);

	const handleBackToLobby = useCallback(() => {
		setIsTurnDialogOpen(false);
		if (!isOnlineMode) {
			void localGame.clearSaved();
		}
		window.location.href = `/drop-four/${lang}/`;
	}, [isOnlineMode, lang, localGame]);

	const handleConfirmAbandon = useCallback(async () => {
		setIsAbandonDialogOpen(false);
		await cloudRoom.leaveRoom();
		window.location.href = `/drop-four/${lang}/`;
	}, [cloudRoom, lang]);

	const closedByName = useMemo(() => {
		const closedBy = cloudRoom.room?.closedBy;
		if (!closedBy || !cloudRoom.room) return opponentName;
		if (closedBy === cloudRoom.room.host.uid) return cloudRoom.room.host.name;
		if (closedBy === cloudRoom.room.guest?.uid) return cloudRoom.room.guest.name;
		return opponentName;
	}, [cloudRoom.room, opponentName]);

	const isOnlineMatchInProgress = isOnlineMode && (cloudRoom.status === 'active' || cloudRoom.status === 'waiting');
	const isOnlineMatchFinished =
		isOnlineMode &&
		(cloudRoom.status === 'completed' ||
			cloudRoom.status === 'abandoned' ||
			cloudRoom.status === 'not-found' ||
			cloudRoom.status === 'room-full' ||
			cloudRoom.status === 'error');

	const statusText = useMemo(() => {
		if (isOnlineMode) {
			if (cloudRoom.status === 'error') return cloudRoom.error ?? t('online.roomNotFound');
			if (cloudRoom.status === 'abandoned') return t('online.roomClosedBy', { name: closedByName });
			if (cloudRoom.status === 'not-found') return t('online.roomNotFound');
			if (cloudRoom.status === 'room-full') return t('online.roomFull');
			if (cloudRoom.status === 'initializing' || cloudRoom.status === 'idle') return t('online.connecting');
			if (cloudRoom.status === 'waiting' || !isOpponentJoined) return t('online.waitingForOpponent');
		}

		if (activeState.isComplete) {
			if (isRematchWaitingForOpponent) {
				return t('online.rematchWaitingForOpponent', { name: opponentName });
			}
			if (isRematchRequestedByOpponent) {
				return t('online.rematchRequestedByOpponent', { name: opponentName });
			}
			if (activeState.winner === 'draw') {
				return t('game.draw');
			}
			if (isOnlineMode) {
				return didIWin ? t('victory.youWinTitle') : t('victory.youLoseTitle');
			}
			return t('game.winner', { name: winnerName ?? '' });
		}

		if (isOnlineMode) {
			return isMyTurn
				? t('online.yourTurn', { disc: getDiscLabel(myDisc) })
				: t('online.opponentTurn', {
						name: activePlayerName,
						disc: getDiscLabel(activeState.currentTurn),
					});
		}

		return t('game.turn', {
			name: activePlayerName,
			disc: getDiscLabel(activeState.currentTurn),
		});
	}, [
		activePlayerName,
		activeState.currentTurn,
		activeState.isComplete,
		activeState.winner,
		closedByName,
		cloudRoom.error,
		cloudRoom.status,
		didIWin,
		getDiscLabel,
		isMyTurn,
		isOnlineMode,
		isOpponentJoined,
		isRematchRequestedByOpponent,
		isRematchWaitingForOpponent,
		myDisc,
		opponentName,
		t,
		winnerName,
	]);

	const isPlayerWinner = activeState.isComplete && (activeState.winner === 'red' || activeState.winner === 'yellow');
	const isLocalVictory = !isOnlineMode && isPlayerWinner;
	const isOnlineVictory = isOnlineMode && isPlayerWinner && didIWin;
	const isOnlineDefeat = isOnlineMode && isPlayerWinner && !didIWin;
	const isDrawMatch = activeState.isComplete && activeState.winner === 'draw';

	const statusState =
		isOnlineMode && cloudRoom.status === 'abandoned'
			? 'danger'
			: activeState.isComplete
				? activeState.winner === 'draw'
					? 'warning'
					: isOnlineDefeat
						? 'danger'
						: 'solved'
				: 'default';

	const isBoardDisabled = activeState.isComplete || (isOnlineMode && (!isMyTurn || !isRoomActive));

	const onlineRematchButtonLabel = isRematchRequestedByOpponent
		? t('online.acceptRematch')
		: isRematchWaitingForOpponent
			? t('online.rematchWaitingForOpponent', { name: opponentName })
			: t('online.requestRematch');

	return (
		<GameLayout
			header={
				<GameHeader
					backHref={`/drop-four/${lang}/`}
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
				<Stack direction="column" spacing="sm">
					{isOnlineMode && cloudRoom.status === 'error' && (
						<Banner
							variant="danger"
							statusLabel="ERROR"
							message={cloudRoom.error ?? t('online.roomNotFound')}
						/>
					)}

					{isOnlineMode && cloudRoom.status === 'not-found' && (
						<Banner variant="danger" statusLabel="ERROR" message={t('online.roomNotFound')} />
					)}

					{isOnlineMode && cloudRoom.status === 'room-full' && (
						<Banner variant="danger" statusLabel="ERROR" message={t('online.roomFull')} />
					)}

					{isOnlineMode && cloudRoom.status === 'abandoned' && (
						<Banner
							variant="danger"
							statusLabel={t('lobby.closedBadge')}
							message={t('online.roomClosedBy', { name: closedByName })}
							action={
								<Button variant="outline" size="sm" type="button" onClick={handleBackToLobby}>
									{t('controls.backToLobby')}
								</Button>
							}
						/>
					)}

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

					{isRematchRequestedByOpponent && (
						<Banner
							variant="info"
							statusLabel={t('victory.playAgain')}
							message={t('online.rematchRequestedByOpponent', { name: opponentName })}
							action={
								<Button variant="primary" size="sm" type="button" onClick={handleOnlineRematchAction}>
									{t('online.acceptRematch')}
								</Button>
							}
						/>
					)}

					{isRematchWaitingForOpponent && (
						<Banner
							variant="info"
							statusLabel={t('victory.playAgain')}
							message={t('online.rematchWaitingForOpponent', { name: opponentName })}
						/>
					)}

					<Stack direction="column" spacing="xs" align="center">
						<Stack direction="row" spacing="sm" align="center" justify="center" wrap>
							<Badge
								variant={
									!activeState.isComplete && activeState.currentTurn === 'red' ? 'subtle' : 'outline'
								}
								tone={
									!activeState.isComplete && activeState.currentTurn === 'red' ? 'danger' : 'neutral'
								}
								size="md"
							>
								<Stack direction="row" spacing="xs" align="center" as="span">
									<MiniDisc disc="red" showSymbol={settings.showSymbols} />
									<span>
										{activeState.player1Name} · {activeState.player1Wins}
									</span>
								</Stack>
							</Badge>
							<Text as="span" variant="small">
								vs
							</Text>
							<Badge
								variant={
									!activeState.isComplete && activeState.currentTurn === 'yellow'
										? 'subtle'
										: 'outline'
								}
								tone={
									!activeState.isComplete && activeState.currentTurn === 'yellow'
										? 'warning'
										: 'neutral'
								}
								size="md"
							>
								<Stack direction="row" spacing="xs" align="center" as="span">
									<MiniDisc disc="yellow" showSymbol={settings.showSymbols} />
									<span>
										{activeState.player2Name} · {activeState.player2Wins}
									</span>
								</Stack>
							</Badge>

							{isOnlineMode && notifPermission === 'default' && (
								<Button
									variant="ghost"
									size="sm"
									type="button"
									onClick={() => {
										void requestTurnNotificationPermission().then((perm) =>
											setNotifPermission(perm),
										);
									}}
								>
									{t('online.enableNotifications')}
								</Button>
							)}

							{isOnlineMatchInProgress && (
								<Button
									variant="ghost"
									size="sm"
									type="button"
									onClick={() => setIsAbandonDialogOpen(true)}
								>
									{t('online.abandonMatch')}
								</Button>
							)}

							{isOnlineMatchFinished && (
								<Button variant="ghost" size="sm" type="button" onClick={handleBackToLobby}>
									{t('online.dismissMatch')}
								</Button>
							)}
						</Stack>

						<GameStatusStrip
							statusText={
								!activeState.isComplete && isRoomActive ? (
									<Stack direction="row" spacing="xs" align="center" as="span">
										<MiniDisc disc={activeState.currentTurn} showSymbol={settings.showSymbols} />
										<span>{statusText.replace(/\s*\([^)]+\)\s*$/, '')}</span>
									</Stack>
								) : (
									statusText
								)
							}
							statusAriaLabel={statusText}
							statusState={statusState}
							hideTimer
						/>
					</Stack>
				</Stack>
			}
			toolbar={
				<GameControlStrip
					onRestart={isOnlineMode ? handleOnlineRematchAction : handleLocalRematch}
					canRestart={
						isOnlineMode
							? activeState.isComplete && !isRematchWaitingForOpponent
							: activeState.moveCount > 0 || activeState.isComplete
					}
					restartLabel={isOnlineMode ? onlineRematchButtonLabel : t('controls.restart')}
					onNewGame={isOnlineMatchInProgress ? () => setIsAbandonDialogOpen(true) : handleBackToLobby}
					canNewGame={true}
					newGameLabel={t('controls.backToLobby')}
					hasActiveProgress={!isOnlineMode && activeState.moveCount > 0}
					isComplete={activeState.isComplete}
				/>
			}
		>
			<VisuallyHidden>
				<output aria-live="polite">{srAnnouncement}</output>
			</VisuallyHidden>

			<DropFourBoard
				board={activeState.board}
				currentTurn={activeState.currentTurn}
				winningCells={activeState.winningCells}
				lastMove={activeState.lastMove}
				disabled={isBoardDisabled}
				showSymbols={settings.showSymbols}
				highlightWinningLine={settings.highlightWinningLine}
				showLastMove={settings.showLastMove}
				boardLabel={t('game.boardLabel')}
				getColumnLabel={(col, available, isFull) =>
					isFull ? t('game.columnFullLabel', { col }) : t('game.columnLabel', { col, available })
				}
				onDropColumn={handleDropColumn}
				onFullColumnAttempt={handleFullColumnAttempt}
			/>

			<GameRulesDialog isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} gameTitle={t('title')}>
				{rulesContent}
			</GameRulesDialog>

			<GameSettingsDialog isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} gameTitle={t('title')}>
				<GameSettingsPanel
					config={DROP_FOUR_SETTINGS_CONFIG}
					lang={lang}
					mode="compact"
					onSettingsChange={(newSettings) => {
						setSettings(newSettings as DropFourSettings);
						void saveSettings(newSettings as DropFourSettings);
					}}
					wakeLockActive={wakeLock.isActive}
				/>
			</GameSettingsDialog>

			{/* Strictly local Pass & Play TurnDialog — NEVER rendered when isOnlineMode === true */}
			{!isOnlineMode && (
				<TurnDialog
					isOpen={isTurnDialogOpen}
					isWaiting={false}
					playerName={activePlayerName}
					playerMark={getDiscLabel(activeState.currentTurn)}
					title={t('game.turnDialog.title', {
						name: activePlayerName,
						disc: getDiscLabel(activeState.currentTurn),
					})}
					message={t('game.turnDialog.passDevice', { name: activePlayerName })}
					confirmText={t('game.turnDialog.ok')}
					onConfirm={() => setIsTurnDialogOpen(false)}
				/>
			)}

			<VictoryDialog
				isOpen={isCompletionOpen && (isLocalVictory || isOnlineVictory)}
				onClose={() => setIsCompletionOpen(false)}
				title={isOnlineMode ? t('victory.youWinTitle') : t('game.winner', { name: winnerName ?? '' })}
				message={
					isOnlineMode
						? t('victory.youWinMessage', { name: opponentName, disc: getDiscLabel(opponentDisc) })
						: t('victory.winnerWins', { name: winnerName ?? '' })
				}
				elapsedSeconds={completedPlayTime}
				movesCount={activeState.moveCount}
				onPlayAgain={
					isOnlineMode
						? isRematchWaitingForOpponent
							? undefined
							: handleOnlineRematchAction
						: handleLocalRematch
				}
				playAgainLabel={isOnlineMode ? onlineRematchButtonLabel : t('victory.playAgain')}
				statsHref={`/drop-four/${language}/stats`}
				medalsHref={`/drop-four/${language}/medals`}
				onLobby={handleBackToLobby}
				lobbyLabel={t('victory.backToMenu')}
			>
				{isRematchWaitingForOpponent && (
					<Text as="p" variant="small">
						{t('online.rematchWaitingForOpponent', { name: opponentName })}
					</Text>
				)}
			</VictoryDialog>

			<DefeatDialog
				isOpen={isCompletionOpen && isOnlineDefeat}
				onClose={() => setIsCompletionOpen(false)}
				title={t('victory.youLoseTitle')}
				message={t('victory.youLoseMessage', {
					name: winnerName ?? opponentName,
					disc: getDiscLabel(opponentDisc),
				})}
				elapsedSeconds={completedPlayTime}
				movesCount={activeState.moveCount}
				onPlayAgain={isRematchWaitingForOpponent ? undefined : handleOnlineRematchAction}
				playAgainLabel={onlineRematchButtonLabel}
				statsHref={`/drop-four/${language}/stats`}
				medalsHref={`/drop-four/${language}/medals`}
				onLobby={handleBackToLobby}
				lobbyLabel={t('victory.backToMenu')}
			>
				{isRematchWaitingForOpponent && (
					<Text as="p" variant="small">
						{t('online.rematchWaitingForOpponent', { name: opponentName })}
					</Text>
				)}
			</DefeatDialog>

			<Dialog
				isOpen={isCompletionOpen && isDrawMatch}
				title={t('victory.drawTitle')}
				message={t('victory.drawDescription')}
				confirmText={
					isOnlineMode
						? isRematchWaitingForOpponent
							? undefined
							: onlineRematchButtonLabel
						: t('victory.playAgain')
				}
				cancelText={t('victory.backToMenu')}
				onConfirm={
					isOnlineMode
						? isRematchWaitingForOpponent
							? undefined
							: handleOnlineRematchAction
						: handleLocalRematch
				}
				onCancel={handleBackToLobby}
			>
				{isRematchWaitingForOpponent && (
					<Text as="p" variant="small">
						{t('online.rematchWaitingForOpponent', { name: opponentName })}
					</Text>
				)}
			</Dialog>

			{isOnlineMode && (
				<Dialog
					id="drop-four-abandon-dialog"
					isOpen={isAbandonDialogOpen}
					title={t('online.abandonConfirmTitle')}
					message={t('online.abandonConfirmMessage')}
					confirmText={t('online.abandonConfirmAction')}
					cancelText={t('online.cancelAction')}
					onConfirm={() => void handleConfirmAbandon()}
					onCancel={() => setIsAbandonDialogOpen(false)}
				/>
			)}

			{isOnlineMode && (
				<ShareDialog
					id="drop-four-share-room-dialog"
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
					id="drop-four-join-room-dialog"
					isOpen={isJoinDialogOpen}
					title={t('lobby.joinSession')}
					message={t('online.roomCode', { code: roomId.toUpperCase() })}
					confirmText={t('lobby.joinSession')}
					cancelText={t('controls.backToLobby')}
					onConfirm={handleConfirmGuestJoin}
					onCancel={handleBackToLobby}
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

export function DropFourGame(props: DropFourGameProps): JSX.Element {
	const activeLang: SupportedLanguageCode =
		props.lang && isSupportedLanguage(props.lang) ? props.lang : DEFAULT_LANGUAGE;

	return (
		<I18nProvider language={activeLang}>
			<GameInner lang={activeLang} rulesContent={props.rulesContent} />
		</I18nProvider>
	);
}
