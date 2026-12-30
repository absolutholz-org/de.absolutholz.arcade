import { DEFAULT_LANGUAGE } from '@arcade/lib-i18n/constants/languages';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { isSupportedLanguage } from '@arcade/lib-i18n/utils/detection';
import { extractRoomCode, generateRoomCode } from '@arcade/lib-multiplayer/roomCode';
import type { CloudRoomDocument } from '@arcade/lib-multiplayer/types';
import { useActiveRooms } from '@arcade/lib-multiplayer/useActiveRooms';
import { Collapsible, useUserProfile } from '@arcade/lib-ui';
import { Badge } from '@arcade/lib-ui/components/Badge';
import { Button } from '@arcade/lib-ui/components/Button';
import { SegmentedControl, type SegmentedControlOption } from '@arcade/lib-ui/components/SegmentedControl';
import { Stack } from '@arcade/lib-ui/components/Stack';
import { Text } from '@arcade/lib-ui/components/Text';
import { TextField } from '@arcade/lib-ui/components/TextField';
import { GameLandingTemplate } from '@arcade/lib-ui/layouts/GameLandingTemplate';
import { type ChangeEvent, type FormEvent, type JSX, useEffect, useMemo, useState } from 'react';
import { loadActiveGame } from '../../engine/storage.ts';
import type { DropFourState } from '../../engine/types.ts';
import * as S from './DropFourLobby.styles.ts';

export interface DropFourLobbyProps {
	readonly lang?: SupportedLanguageCode;
}

type LobbyGameMode = 'local' | 'online';

type RoomGroupKey = 'yourTurn' | 'waitingForInvite' | 'theirTurn' | 'finished';

interface GroupedRooms {
	readonly yourTurn: readonly CloudRoomDocument<DropFourState>[];
	readonly waitingForInvite: readonly CloudRoomDocument<DropFourState>[];
	readonly theirTurn: readonly CloudRoomDocument<DropFourState>[];
	readonly finished: readonly CloudRoomDocument<DropFourState>[];
}

function formatRelativeTime(updatedAt: number, t: (key: string, options?: Record<string, unknown>) => string): string {
	const diffMs = Math.max(0, Date.now() - updatedAt);
	const diffMin = Math.floor(diffMs / 60_000);
	if (diffMin < 1) return t('lobby.timeJustNow');
	if (diffMin < 60) return t('lobby.timeMinutesAgo', { count: diffMin });
	const diffHours = Math.floor(diffMin / 60);
	if (diffHours < 24) return t('lobby.timeHoursAgo', { count: diffHours });
	const diffDays = Math.floor(diffHours / 24);
	return t('lobby.timeDaysAgo', { count: diffDays });
}

function LobbyContent({ lang }: { readonly lang: SupportedLanguageCode }): JSX.Element {
	const { t } = useI18n('drop-four');
	const { t: tCommon } = useI18n('common');
	const { profile, name: defaultProfileName } = useUserProfile();

	const profileDisplayName = profile?.displayName?.trim() || defaultProfileName?.trim() || '';
	const defaultPlayer1Name =
		profileDisplayName.length > 0 && profileDisplayName !== 'Guest'
			? profileDisplayName
			: t('lobby.player1Default');
	const defaultPlayer2Name = t('lobby.player2Default');

	const [selectedMode, setSelectedMode] = useState<LobbyGameMode>('local');
	const [activeGame, setActiveGame] = useState<DropFourState | null>(null);
	const [hasCustomP1Name, setHasCustomP1Name] = useState(false);
	const [player1Name, setPlayer1Name] = useState<string>(() =>
		profileDisplayName.length > 0 && profileDisplayName !== 'Guest' ? profileDisplayName : '',
	);
	const [player2Name, setPlayer2Name] = useState<string>('');
	const [roomCode, setRoomCode] = useState<string>('');

	const { rooms: onlineRooms, myUid, closeOrRemoveRoom } = useActiveRooms<DropFourState>('drop-four');

	useEffect(() => {
		const displayName = profile?.displayName?.trim();
		if (!hasCustomP1Name && displayName && displayName.length > 0) {
			setPlayer1Name(displayName);
		}
	}, [profile?.displayName, hasCustomP1Name]);

	useEffect(() => {
		if (typeof window !== 'undefined') {
			const params = new URLSearchParams(window.location.search);
			const urlRoom = params.get('room');
			if (urlRoom && urlRoom.trim().length > 0) {
				const extracted = extractRoomCode(urlRoom);
				window.location.replace(`/drop-four/${lang}/game?room=${encodeURIComponent(extracted)}`);
				return;
			}
		}

		void loadActiveGame().then((saved) => {
			if (saved && !saved.isComplete) {
				setActiveGame(saved);
			}
		});
	}, [lang]);

	const groupedRooms: GroupedRooms = useMemo(() => {
		const yourTurn: CloudRoomDocument<DropFourState>[] = [];
		const waitingForInvite: CloudRoomDocument<DropFourState>[] = [];
		const theirTurn: CloudRoomDocument<DropFourState>[] = [];
		const finished: CloudRoomDocument<DropFourState>[] = [];

		for (const room of onlineRooms) {
			if (room.phase === 'completed' || room.phase === 'abandoned') {
				finished.push(room);
			} else if (room.phase === 'waiting') {
				waitingForInvite.push(room);
			} else if (room.phase === 'active' && room.currentTurnUid === myUid) {
				yourTurn.push(room);
			} else {
				theirTurn.push(room);
			}
		}

		return { yourTurn, waitingForInvite, theirTurn, finished };
	}, [onlineRooms, myUid]);

	const getResolvedPlayerName = (): string => {
		return player1Name.trim() || defaultPlayer1Name;
	};

	const handleHostSession = () => {
		const finalName = getResolvedPlayerName();
		const generatedCode = generateRoomCode();
		window.location.href = `/drop-four/${lang}/game?mode=online&role=host&room=${encodeURIComponent(generatedCode)}&name=${encodeURIComponent(finalName)}`;
	};

	const handleJoinSession = () => {
		const cleanRoomCode = extractRoomCode(roomCode);
		if (cleanRoomCode.length === 0) return;
		const finalName = getResolvedPlayerName();
		window.location.href = `/drop-four/${lang}/game?mode=online&role=guest&room=${encodeURIComponent(cleanRoomCode)}&name=${encodeURIComponent(finalName)}`;
	};

	const handleStartLocalGame = (e: FormEvent) => {
		e.preventDefault();
		const p1 = encodeURIComponent(getResolvedPlayerName());
		const p2 = encodeURIComponent(player2Name.trim() || defaultPlayer2Name);
		window.location.href = `/drop-four/${lang}/game?p1=${p1}&p2=${p2}&new=true`;
	};

	const handleRoomCodeChange = (e: ChangeEvent<HTMLInputElement>) => {
		const rawValue = e.target.value;
		if (rawValue.includes('room=') || rawValue.includes('/room/') || rawValue.startsWith('http')) {
			setRoomCode(extractRoomCode(rawValue).toUpperCase());
		} else {
			setRoomCode(rawValue.toUpperCase());
		}
	};

	const modeOptions: readonly SegmentedControlOption<LobbyGameMode>[] = [
		{ value: 'local', label: t('lobby.passAndPlay') },
		{ value: 'online', label: t('lobby.playOnline') },
	];

	const resumeState = activeGame
		? {
				message: `${activeGame.player1Name} vs ${activeGame.player2Name}`,
				onResume: () => {
					window.location.href = `/drop-four/${lang}/game?resume=true`;
				},
			}
		: undefined;

	const pageFooterLinks = [
		{ label: `📖 ${tCommon('navigation.rules')}`, href: `/drop-four/${lang}/rules` },
		{ label: `⚙️ ${tCommon('navigation.settings')}`, href: `/drop-four/${lang}/settings` },
		{ label: `📊 ${tCommon('stats.title')}`, href: `/drop-four/${lang}/stats` },
		{ label: `🏅 ${tCommon('navigation.medals')}`, href: `/drop-four/${lang}/medals` },
	];

	const isJoiningRoom = extractRoomCode(roomCode).length > 0;

	const renderRoomGroup = (
		groupKey: RoomGroupKey,
		title: string,
		items: readonly CloudRoomDocument<DropFourState>[],
	) => {
		if (items.length === 0) return null;

		return (
			<S.MatchGroup key={groupKey}>
				<S.MatchGroupTitle>{title}</S.MatchGroupTitle>
				{items.map((room) => {
					const isYourTurn = groupKey === 'yourTurn';
					const isFinished = groupKey === 'finished';
					const isActive = room.phase === 'active';
					const opponentName =
						room.host.uid === myUid ? (room.guest?.name ?? t('online.waitingForOpponent')) : room.host.name;

					const badgeLabel =
						room.phase === 'abandoned'
							? t('lobby.closedBadge')
							: isYourTurn
								? t('lobby.yourTurnBadge')
								: groupKey === 'waitingForInvite'
									? t('lobby.waitingForInviteBadge')
									: isFinished
										? t('lobby.finishedBadge')
										: t('lobby.theirTurnBadge');

					const relativeTime = formatRelativeTime(room.updatedAt, (k, opts) =>
						t(k as Parameters<typeof t>[0], opts),
					);

					return (
						<S.MatchCard key={room.roomId} data-your-turn={isYourTurn ? 'true' : undefined}>
							<S.MatchMeta>
								<Stack direction="row" spacing="xs" align="center" wrap>
									<Text as="span" variant="small">
										<strong>{opponentName}</strong> · {room.roomId.toUpperCase()}
									</Text>
									<Badge
										variant={isYourTurn ? 'subtle' : 'outline'}
										tone={isYourTurn ? 'accent' : 'neutral'}
										size="sm"
									>
										{badgeLabel}
									</Badge>
								</Stack>
								<S.MatchTimestamp>{relativeTime}</S.MatchTimestamp>
							</S.MatchMeta>

							<Stack direction="row" spacing="xs" align="center">
								<Button
									type="button"
									variant={isYourTurn ? 'primary' : 'outline'}
									size="sm"
									onClick={() => {
										window.location.href = `/drop-four/${lang}/game?room=${encodeURIComponent(room.roomId)}`;
									}}
								>
									{isFinished ? t('lobby.viewMatch') : t('lobby.resumeGame')}
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="sm"
									onClick={() => {
										void closeOrRemoveRoom(room);
									}}
								>
									{isActive ? t('lobby.abandonMatch') : t('lobby.dismissMatch')}
								</Button>
							</Stack>
						</S.MatchCard>
					);
				})}
			</S.MatchGroup>
		);
	};

	return (
		<GameLandingTemplate
			title={t('title')}
			description={t('description')}
			resumeState={resumeState}
			pageFooterLinks={pageFooterLinks}
			offlineGameId="drop-four"
		>
			<S.FormContainer aria-labelledby="drop-four-mode-section-title">
				<Text as="h2" variant="h3" id="drop-four-mode-section-title">
					{t('lobby.modeSelect')}
				</Text>

				<S.ControlWrapper>
					<SegmentedControl
						options={modeOptions}
						value={selectedMode}
						onChange={setSelectedMode}
						ariaLabel={t('lobby.modeSelect')}
					/>
				</S.ControlWrapper>

				{selectedMode === 'local' ? (
					<Stack as="form" direction="column" spacing="md" onSubmit={handleStartLocalGame}>
						<TextField
							label={t('lobby.player1Label')}
							placeholder={defaultPlayer1Name}
							value={player1Name}
							onChange={(e: ChangeEvent<HTMLInputElement>) => {
								setHasCustomP1Name(true);
								setPlayer1Name(e.target.value);
							}}
							maxLength={24}
							fullWidth
						/>
						<TextField
							label={t('lobby.player2Label')}
							placeholder={defaultPlayer2Name}
							value={player2Name}
							onChange={(e: ChangeEvent<HTMLInputElement>) => setPlayer2Name(e.target.value)}
							maxLength={24}
							fullWidth
						/>
						<Button type="submit" variant="primary" size="lg">
							{t('lobby.startGame')}
						</Button>
					</Stack>
				) : (
					<Stack direction="column" spacing="md">
						<TextField
							label={t('lobby.yourNameLabel')}
							placeholder={defaultPlayer1Name}
							value={player1Name}
							onChange={(e: ChangeEvent<HTMLInputElement>) => {
								setHasCustomP1Name(true);
								setPlayer1Name(e.target.value);
							}}
							maxLength={24}
							fullWidth
						/>

						<Button type="button" variant="primary" size="lg" onClick={handleHostSession}>
							{t('lobby.hostSession')}
						</Button>

						<Collapsible title={t('lobby.joinViaCodeTitle')} variant="bordered">
							<Stack
								as="form"
								direction="column"
								spacing="sm"
								onSubmit={(e: FormEvent) => {
									e.preventDefault();
									handleJoinSession();
								}}
							>
								<TextField
									label={t('lobby.roomCodeLabel')}
									placeholder={t('lobby.roomCodePlaceholder')}
									helperText={t('lobby.joinAssistive')}
									value={roomCode}
									onChange={handleRoomCodeChange}
									autoCapitalize="characters"
									maxLength={128}
									fullWidth
								/>
								<Button type="submit" variant="outline" size="md" disabled={!isJoiningRoom}>
									{t('lobby.joinSession')}
								</Button>
							</Stack>
						</Collapsible>

						{onlineRooms.length > 0 && (
							<Stack direction="column" spacing="md">
								<Text as="h3" variant="h3">
									{t('lobby.activeGamesTitle')}
								</Text>
								{renderRoomGroup('yourTurn', t('lobby.groupYourTurn'), groupedRooms.yourTurn)}
								{renderRoomGroup(
									'waitingForInvite',
									t('lobby.groupWaitingForInvite'),
									groupedRooms.waitingForInvite,
								)}
								{renderRoomGroup('theirTurn', t('lobby.groupTheirTurn'), groupedRooms.theirTurn)}
								{renderRoomGroup('finished', t('lobby.groupFinished'), groupedRooms.finished)}
							</Stack>
						)}
					</Stack>
				)}
			</S.FormContainer>
		</GameLandingTemplate>
	);
}

export function DropFourLobby({ lang }: DropFourLobbyProps): JSX.Element {
	const activeLang: SupportedLanguageCode = lang && isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;

	return (
		<I18nProvider language={activeLang}>
			<LobbyContent lang={activeLang} />
		</I18nProvider>
	);
}
