import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { type GameStats, getGameStats } from '@arcade/lib-storage';
import { GameSelectionCard } from '@arcade/lib-ui/components/GameSelectionCard';
import { formatTime } from '@arcade/lib-ui/components/Timer';
import { GameLandingTemplate } from '@arcade/lib-ui/layouts/GameLandingTemplate';
import { type JSX, useEffect, useState } from 'react';
import { loadActiveGame, saveLastConfig } from '../../engine/storage';
import { KLONDIKE_DIFFICULTIES, type KlondikeDifficulty, type KlondikeSessionSnapshot } from '../../engine/types';
import * as S from './KlondikeLobby.styles';

export interface KlondikeLobbyProps {
	readonly lang: SupportedLanguageCode;
}

function LobbyContent(): JSX.Element {
	const { t, language } = useI18n('klondike');
	const { t: tCommon } = useI18n('common');
	const [activeGame, setActiveGame] = useState<KlondikeSessionSnapshot | null>(null);
	const [stats, setStats] = useState<GameStats | null>(null);

	useEffect(() => {
		async function init() {
			const [savedGame, gameStats] = await Promise.all([loadActiveGame(), getGameStats('klondike')]);
			if (savedGame && savedGame.status === 'playing') {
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
					seed: activeGame.dealSeed,
					moves: activeGame.moveCount,
				}),
				onResume: () => {
					window.location.href = `/klondike/${language}/game?resume=true`;
				},
				buttonLabel: t('lobby.resumeAction'),
			}
		: undefined;

	const pageFooterLinks = [
		{ label: tCommon('navigation.rules'), href: `/klondike/${language}/rules` },
		{ label: tCommon('navigation.settings'), href: `/klondike/${language}/settings` },
		{ label: tCommon('stats.title'), href: `/klondike/${language}/stats` },
		{ label: tCommon('navigation.medals'), href: `/klondike/${language}/medals` },
	];

	return (
		<GameLandingTemplate
			title={t('title')}
			description={t('description')}
			resumeState={resumeState}
			pageFooterLinks={pageFooterLinks}
			offlineGameId="klondike"
		>
			<S.Section aria-labelledby="klondike-difficulty-title">
				<h2 id="klondike-difficulty-title">{t('lobby.chooseDifficulty')}</h2>
				<S.DifficultyGrid>
					{KLONDIKE_DIFFICULTIES.map((diff: KlondikeDifficulty) => {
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
								href={`/klondike/${language}/game?difficulty=${diff}&new=true`}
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

export function KlondikeLobby({ lang }: KlondikeLobbyProps): JSX.Element {
	return (
		<I18nProvider language={lang}>
			<LobbyContent />
		</I18nProvider>
	);
}
