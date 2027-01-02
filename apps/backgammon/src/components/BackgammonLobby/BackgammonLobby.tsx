import { DEFAULT_LANGUAGE } from '@arcade/lib-i18n/constants/languages';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { isSupportedLanguage } from '@arcade/lib-i18n/utils/detection';
import { extractRoomCode, generateRoomCode } from '@arcade/lib-multiplayer/roomCode';
import { useActiveRooms } from '@arcade/lib-multiplayer/useActiveRooms';
import { useUserProfile } from '@arcade/lib-ui';
import { Badge } from '@arcade/lib-ui/components/Badge';
import { Button } from '@arcade/lib-ui/components/Button';
import { SegmentedControl, type SegmentedControlOption } from '@arcade/lib-ui/components/SegmentedControl';
import { Stack } from '@arcade/lib-ui/components/Stack';
import { Switch } from '@arcade/lib-ui/components/Switch';
import { Text } from '@arcade/lib-ui/components/Text';
import { TextField } from '@arcade/lib-ui/components/TextField';
import { GameLandingTemplate } from '@arcade/lib-ui/layouts/GameLandingTemplate';
import { type ChangeEvent, type FormEvent, type JSX, useEffect, useState } from 'react';
import { loadActiveGame } from '../../engine/storage.ts';
import type { BackgammonMode, BackgammonState, MatchLength } from '../../engine/types.ts';
import * as S from './BackgammonLobby.styles.ts';

export interface BackgammonLobbyProps {
	readonly lang?: SupportedLanguageCode;
}

function LobbyContent({ lang }: { readonly lang: SupportedLanguageCode }): JSX.Element {
	const { t } = useI18n('backgammon');
	const { t: tCommon } = useI18n('common');
	const { profile, name: defaultProfileName } = useUserProfile();

	const profileDisplayName = profile?.displayName?.trim() || defaultProfileName?.trim() || '';
	const defaultPlayer1Name =
		profileDisplayName.length > 0 && profileDisplayName !== 'Guest'
			? profileDisplayName
			: t('lobby.player1Default');
	const defaultPlayer2Name = t('lobby.player2Default');

	const [selectedMode, setSelectedMode] = useState<BackgammonMode>('local');
	const [matchLength, setMatchLength] = useState<MatchLength>(1);
	const [useDoublingCube, setUseDoublingCube] = useState<boolean>(false);
	const [activeGame, setActiveGame] = useState<BackgammonState | null>(null);
	const [hasCustomP1Name, setHasCustomP1Name] = useState(false);
	const [player1Name, setPlayer1Name] = useState<string>(() =>
		profileDisplayName.length > 0 && profileDisplayName !== 'Guest' ? profileDisplayName : '',
	);
	const [player2Name, setPlayer2Name] = useState<string>('');
	const [showJoinByCode, setShowJoinByCode] = useState<boolean>(false);
	const [roomCode, setRoomCode] = useState<string>('');

	const { rooms: onlineRooms, myUid, closeOrRemoveRoom } = useActiveRooms<BackgammonState>('backgammon');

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
				window.location.replace(`/backgammon/${lang}/game?room=${encodeURIComponent(extracted)}`);
				return;
			}
		}

		void loadActiveGame().then((saved) => {
			if (saved && !saved.isComplete) {
				setActiveGame(saved);
			}
		});
	}, [lang]);

	const getResolvedPlayerName = (): string => {
		return player1Name.trim() || defaultPlayer1Name;
	};

	const buildOptionsQuery = (): string => {
		return `&match=${matchLength}&cube=${useDoublingCube ? '1' : '0'}`;
	};

	const handleHostSession = () => {
		const finalName = getResolvedPlayerName();
		const generatedCode = generateRoomCode();
		window.location.href = `/backgammon/${lang}/game?mode=online&role=host&room=${encodeURIComponent(generatedCode)}&name=${encodeURIComponent(finalName)}${buildOptionsQuery()}`;
	};

	const handleJoinSession = () => {
		const cleanRoomCode = extractRoomCode(roomCode);
		if (cleanRoomCode.length === 0) return;
		const finalName = getResolvedPlayerName();
		window.location.href = `/backgammon/${lang}/game?mode=online&role=guest&room=${encodeURIComponent(cleanRoomCode)}&name=${encodeURIComponent(finalName)}`;
	};

	const handleStartGame = (e: FormEvent) => {
		e.preventDefault();
		const finalName = getResolvedPlayerName();

		if (selectedMode === 'online') {
			if (showJoinByCode && extractRoomCode(roomCode).length > 0) {
				handleJoinSession();
			} else {
				handleHostSession();
			}
			return;
		}

		const p1 = encodeURIComponent(finalName);
		const p2 = encodeURIComponent(player2Name.trim() || defaultPlayer2Name);
		window.location.href = `/backgammon/${lang}/game?p1=${p1}&p2=${p2}${buildOptionsQuery()}&new=true`;
	};

	const handleRoomCodeChange = (e: ChangeEvent<HTMLInputElement>) => {
		const rawValue = e.target.value;
		if (rawValue.includes('room=') || rawValue.includes('/room/') || rawValue.startsWith('http')) {
			setRoomCode(extractRoomCode(rawValue).toUpperCase());
		} else {
			setRoomCode(rawValue.toUpperCase());
		}
	};

	const modeOptions: readonly SegmentedControlOption<BackgammonMode>[] = [
		{ value: 'local', label: t('lobby.passAndPlay') },
		{ value: 'online', label: t('lobby.playOnline') },
	];

	const matchOptions: readonly SegmentedControlOption<string>[] = [
		{ value: '1', label: t('lobby.singleGame') },
		{ value: '3', label: t('lobby.firstTo', { points: 3 }) },
		{ value: '5', label: t('lobby.firstTo', { points: 5 }) },
		{ value: '7', label: t('lobby.firstTo', { points: 7 }) },
	];

	const resumeState = activeGame
		? {
				message: `${activeGame.player1Name} (${activeGame.matchScore.player1}) vs ${activeGame.player2Name} (${activeGame.matchScore.player2})`,
				onResume: () => {
					window.location.href = `/backgammon/${lang}/game?resume=true`;
				},
			}
		: undefined;

	const pageFooterLinks = [
		{ label: tCommon('navigation.rules'), href: `/backgammon/${lang}/rules` },
		{ label: tCommon('navigation.settings'), href: `/backgammon/${lang}/settings` },
		{ label: tCommon('stats.title'), href: `/backgammon/${lang}/stats` },
		{ label: tCommon('navigation.medals'), href: `/backgammon/${lang}/medals` },
	];

	const isJoiningWithCode = showJoinByCode && extractRoomCode(roomCode).length > 0;

	return (
		<GameLandingTemplate
			title={t('title')}
			description={t('description')}
			resumeState={resumeState}
			pageFooterLinks={pageFooterLinks}
			offlineGameId="backgammon"
		>
			<S.FormContainer aria-labelledby="backgammon-mode-section-title">
				<Text as="h2" variant="h3" id="backgammon-mode-section-title">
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

				<Stack as="form" direction="column" spacing="md" onSubmit={handleStartGame}>
					{selectedMode === 'local' ? (
						<>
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

							<S.OptionGroup>
								<S.OptionLabel>{t('lobby.matchLengthLabel')}</S.OptionLabel>
								<SegmentedControl
									options={matchOptions}
									value={String(matchLength)}
									onChange={(val) => setMatchLength(Number(val) as MatchLength)}
									ariaLabel={t('lobby.matchLengthLabel')}
								/>
							</S.OptionGroup>

							<S.SwitchRow>
								<S.SwitchText>
									<S.OptionLabel>{t('lobby.doublingCubeLabel')}</S.OptionLabel>
									<Text as="span" variant="small">
										{t('lobby.doublingCubeDesc')}
									</Text>
								</S.SwitchText>
								<Switch
									checked={useDoublingCube}
									onChange={(e: ChangeEvent<HTMLInputElement>) =>
										setUseDoublingCube(e.target.checked)
									}
									aria-label={t('lobby.doublingCubeLabel')}
								/>
							</S.SwitchRow>

							<Button type="submit" variant="primary" size="lg">
								{t('lobby.startGame')}
							</Button>
						</>
					) : (
						<>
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

							{!showJoinByCode && (
								<>
									<S.OptionGroup>
										<S.OptionLabel>{t('lobby.matchLengthLabel')}</S.OptionLabel>
										<SegmentedControl
											options={matchOptions}
											value={String(matchLength)}
											onChange={(val) => setMatchLength(Number(val) as MatchLength)}
											ariaLabel={t('lobby.matchLengthLabel')}
										/>
									</S.OptionGroup>

									<S.SwitchRow>
										<S.SwitchText>
											<S.OptionLabel>{t('lobby.doublingCubeLabel')}</S.OptionLabel>
											<Text as="span" variant="small">
												{t('lobby.doublingCubeDesc')}
											</Text>
										</S.SwitchText>
										<Switch
											checked={useDoublingCube}
											onChange={(e: ChangeEvent<HTMLInputElement>) =>
												setUseDoublingCube(e.target.checked)
											}
											aria-label={t('lobby.doublingCubeLabel')}
										/>
									</S.SwitchRow>
								</>
							)}

							<S.SwitchRow>
								<S.OptionLabel>{t('lobby.joinViaRoomCode')}</S.OptionLabel>
								<Switch
									checked={showJoinByCode}
									onChange={(e: ChangeEvent<HTMLInputElement>) => setShowJoinByCode(e.target.checked)}
									aria-label={t('lobby.joinViaRoomCode')}
								/>
							</S.SwitchRow>

							{showJoinByCode && (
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
							)}

							<Button
								type="submit"
								variant="primary"
								size="lg"
								disabled={showJoinByCode && !isJoiningWithCode}
							>
								{showJoinByCode ? t('lobby.joinSession') : t('lobby.hostSession')}
							</Button>
						</>
					)}
				</Stack>

				{selectedMode === 'online' && onlineRooms.length > 0 && (
					<Stack direction="column" spacing="sm">
						<Text as="h3" variant="h3">
							{t('lobby.activeGamesTitle')}
						</Text>
						{onlineRooms.map((room) => {
							const isMyTurn = room.phase === 'active' && room.currentTurnUid === myUid;
							const opponentName =
								room.host.uid === myUid
									? (room.guest?.name ?? t('online.waitingForOpponent'))
									: room.host.name;
							const badgeLabel =
								room.phase === 'abandoned'
									? t('lobby.closedBadge')
									: isMyTurn
										? t('lobby.yourTurnBadge')
										: t('lobby.waitingBadge');

							return (
								<Stack
									key={room.roomId}
									direction="row"
									spacing="sm"
									align="center"
									justify="between"
									wrap
								>
									<Stack direction="row" spacing="xs" align="center" wrap>
										<Text as="span" variant="small">
											{room.roomId.toUpperCase()} · {opponentName}
										</Text>
										<Badge
											variant={isMyTurn ? 'subtle' : 'outline'}
											tone={isMyTurn ? 'accent' : 'neutral'}
											size="sm"
										>
											{badgeLabel}
										</Badge>
									</Stack>
									<Stack direction="row" spacing="xs" align="center">
										<Button
											type="button"
											variant="outline"
											size="sm"
											onClick={() => {
												window.location.href = `/backgammon/${lang}/game?room=${encodeURIComponent(room.roomId)}`;
											}}
										>
											{t('lobby.resumeGame')}
										</Button>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onClick={() => {
												void closeOrRemoveRoom(room);
											}}
										>
											{t('lobby.deleteGame')}
										</Button>
									</Stack>
								</Stack>
							);
						})}
					</Stack>
				)}
			</S.FormContainer>
		</GameLandingTemplate>
	);
}

export function BackgammonLobby({ lang }: BackgammonLobbyProps): JSX.Element {
	const activeLang: SupportedLanguageCode = lang && isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;

	return (
		<I18nProvider language={activeLang}>
			<LobbyContent lang={activeLang} />
		</I18nProvider>
	);
}
