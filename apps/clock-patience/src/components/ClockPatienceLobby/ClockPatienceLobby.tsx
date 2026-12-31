import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { type GameStats, getGameStats } from '@arcade/lib-storage';
import { GameSelectionCard } from '@arcade/lib-ui/components/GameSelectionCard';
import { formatTime } from '@arcade/lib-ui/components/Timer';
import { GameLandingTemplate } from '@arcade/lib-ui/layouts/GameLandingTemplate';
import { type JSX, useEffect, useState } from 'react';
import { loadActiveGame, saveLastConfig } from '../../engine/storage';
import { CLOCK_DIFFICULTIES, type ClockDifficulty, type ClockSessionSnapshot } from '../../engine/types';
import * as S from './ClockPatienceLobby.styles';

export interface ClockPatienceLobbyProps {
	readonly lang: SupportedLanguageCode;
}

function LobbyContent(): JSX.Element {
	const { t, language } = useI18n('clock-patience');
	const { t: tCommon } = useI18n('common');
	const [activeGame, setActiveGame] = useState<ClockSessionSnapshot | null>(null);
	const [stats, setStats] = useState<GameStats | null>(null);

	useEffect(() => {
		async function init() {
			const [savedGame, gameStats] = await Promise.all([loadActiveGame(), getGameStats('clock-patience')]);
			if (savedGame && savedGame.board.phase === 'playing') {
				setActiveGame(savedGame);
			}
			setStats(gameStats);
		}
		void init();
	}, []);

	const resumeState = activeGame
		? {
				message: t('lobby.resumeSubtitle', {
					difficulty: t(`difficulty.${activeGame.difficulty}`),
					remaining: activeGame.board.totalFaceDown,
				}),
				onResume: () => {
					window.location.href = `/clock-patience/${language}/game?resume=true`;
				},
				buttonLabel: t('lobby.resumeAction'),
			}
		: undefined;

	const pageFooterLinks = [
		{ label: tCommon('navigation.rules'), href: `/clock-patience/${language}/rules` },
		{ label: tCommon('navigation.settings'), href: `/clock-patience/${language}/settings` },
		{ label: tCommon('stats.title'), href: `/clock-patience/${language}/stats` },
		{ label: tCommon('navigation.medals'), href: `/clock-patience/${language}/medals` },
	];

	return (
		<GameLandingTemplate
			title={t('title')}
			description={t('description')}
			resumeState={resumeState}
			pageFooterLinks={pageFooterLinks}
			offlineGameId="clock-patience"
		>
			<S.Section aria-labelledby="clock-difficulty-title">
				<h2 id="clock-difficulty-title">{t('lobby.chooseDifficulty')}</h2>
				<S.DifficultyGrid>
					{CLOCK_DIFFICULTIES.map((diff: ClockDifficulty) => {
						const bucketStats = stats?.byBucket[diff];
						const gamesPlayed = bucketStats?.gamesPlayed ?? 0;
						const gamesWon = bucketStats?.gamesWon ?? 0;
						const winRate = gamesPlayed > 0 ? Math.round((gamesWon / gamesPlayed) * 100) : null;
						const bestTime = bucketStats?.bestTimeSeconds;
						const bestMoves = bucketStats?.bestMoves;

						return (
							<GameSelectionCard
								key={diff}
								as="a"
								href={`/clock-patience/${language}/game?difficulty=${diff}&new=true`}
								onClick={() => {
									void saveLastConfig({ difficulty: diff });
								}}
								title={t(`difficulty.${diff}`)}
								metadata={[
									gamesWon > 0 && `${gamesWon} ${t('stats.gamesWon')}`,
									winRate !== null && `${winRate}% ${t('stats.winRate')}`,
									bestTime !== null &&
										bestTime !== undefined &&
										`${t('stats.bestTime')}: ${formatTime(bestTime)}`,
									bestMoves !== null &&
										bestMoves !== undefined &&
										`${t('stats.bestMoves')}: ${bestMoves}`,
								]}
							>
								{t(`difficulty.${diff}Desc` as 'difficulty.easyDesc')}
							</GameSelectionCard>
						);
					})}
				</S.DifficultyGrid>
			</S.Section>
		</GameLandingTemplate>
	);
}

export function ClockPatienceLobby({ lang }: ClockPatienceLobbyProps): JSX.Element {
	return (
		<I18nProvider language={lang}>
			<LobbyContent />
		</I18nProvider>
	);
}
