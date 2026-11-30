import { DEFAULT_LANGUAGE } from '@arcade/lib-i18n/constants/languages';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { isSupportedLanguage } from '@arcade/lib-i18n/utils/detection';
import { Badge } from '@arcade/lib-ui/components/Badge';
import { GameControlStrip } from '@arcade/lib-ui/components/GameControlStrip';
import { GameHeader } from '@arcade/lib-ui/components/GameHeader';
import { GameRulesDialog } from '@arcade/lib-ui/components/GameRulesDialog';
import { GameSettingsDialog } from '@arcade/lib-ui/components/GameSettingsDialog';
import { GameSettingsPanel } from '@arcade/lib-ui/components/GameSettingsPanel';
import { GameStatusStrip } from '@arcade/lib-ui/components/GameStatusStrip';
import { PauseDialog } from '@arcade/lib-ui/components/PauseDialog';
import { VisuallyHidden } from '@arcade/lib-ui/components/VisuallyHidden';
import { useGameWakeLock } from '@arcade/lib-ui/hooks/useGameWakeLock';
import { GameLayout } from '@arcade/lib-ui/layouts/GameLayout';
import { type JSX, type ReactNode, useCallback, useState } from 'react';
import { NET_SETTINGS_CONFIG } from '../../config/settings.ts';
import type { Cell, Difficulty } from '../../engine/types.ts';
import { NetCanvas } from '../NetCanvas/NetCanvas.tsx';
import { VictoryDialog } from '../VictoryDialog/index.ts';
import { useNetGame } from './NetGame.hooks.ts';
import * as S from './NetGame.styles.ts';

export interface NetGameProps {
	initialDifficulty?: Difficulty;
	lang?: SupportedLanguageCode;
	rulesContent?: ReactNode;
}

function NetGameInner({
	initialDifficulty,
	activeLang,
	rulesContent,
}: {
	initialDifficulty?: Difficulty;
	activeLang: SupportedLanguageCode;
	rulesContent?: ReactNode;
}): JSX.Element {
	const { t } = useI18n('net');
	const { t: tCommon } = useI18n('common');

	const formatLiveStatus = useCallback(
		(powered: number, total: number, moves: number) =>
			`${t('status.powered', { count: powered, total })}. ${t('status.moves', { moves })}`,
		[t],
	);

	const formatSolvedAnnouncement = useCallback(() => t('status.solved'), [t]);

	const game = useNetGame({
		initialDifficulty,
		formatLiveStatus,
		formatSolvedAnnouncement,
	});
	const wakeLock = useGameWakeLock(NET_SETTINGS_CONFIG, !game.isPaused && !game.isComplete, game.settings);

	const getCellAriaLabel = useCallback(
		(cell: Cell) =>
			t('aria.cellLabel', {
				row: cell.row + 1,
				col: cell.col + 1,
				type: cell.isRoot ? 'Server' : 'Wire',
				powered: cell.isPowered
					? t('status.powered', { count: 1, total: 1 })
					: t('status.unconnected', { count: 1 }),
				locked: cell.isLocked ? t('status.locked') : t('status.unlocked'),
			}),
		[t],
	);

	const difficultyLabel = t(`difficulty.${game.difficulty}` as 'difficulty.easy');
	const totalCells = game.board.rows * game.board.cols;
	const poweredCount = game.validation.poweredCount;

	return (
		<GameLayout
			header={
				<GameHeader
					backHref={`/net/${activeLang}/`}
					backLabel={t('controls.backToLobby')}
					title={difficultyLabel}
					onOpenRules={game.openRules}
					rulesLabel={tCommon('navigation.rules')}
					onOpenSettings={game.openSettings}
					settingsLabel={t('settings.title')}
				/>
			}
			status={
				<GameStatusStrip
					metrics={[
						{
							id: 'powered',
							label: t('status.poweredLabel'),
							value: `${poweredCount}/${totalCells}`,
							highlight: game.isComplete,
						},
						{
							id: 'rotations',
							label: t('status.rotationsLabel'),
							value: game.movesCount,
						},
					]}
					statusState={game.isComplete ? 'solved' : 'default'}
					elapsedSeconds={game.elapsedSeconds}
					isPaused={game.isPaused}
					onTogglePause={game.handleTogglePause}
					timerAriaLabel={t('status.timer')}
				>
					{game.board.wrapGrid && (
						<Badge tone="accent" variant="dashed" size="sm">
							∞ {t('status.wrapActive')}
						</Badge>
					)}
				</GameStatusStrip>
			}
			toolbar={
				<GameControlStrip
					onUndo={game.handleUndo}
					canUndo={game.canUndo}
					onRedo={game.handleRedo}
					canRedo={game.canRedo}
					onRestart={game.handleReset}
					canRestart={game.movesCount > 0}
					onNewGame={() => game.handleNewPuzzle()}
					canNewGame={true}
					hasActiveProgress={game.movesCount > 0}
					isComplete={game.isComplete}
				/>
			}
		>
			<VisuallyHidden aria-live="polite" aria-atomic="true">
				{game.liveAnnouncement}
			</VisuallyHidden>

			<NetCanvas
				board={game.board}
				disabled={game.isPaused || game.isComplete}
				highlightPowered={game.settings.highlightPowered}
				ariaLabel={game.board.wrapGrid ? t('aria.boardWrap') : t('aria.board')}
				getCellAriaLabel={getCellAriaLabel}
				onRotateCW={game.handleRotateCW}
				onRotateCCW={game.handleRotateCCW}
				onToggleLock={game.handleToggleLock}
			/>

			<PauseDialog
				isOpen={game.isPaused && !game.isComplete && !game.isSettingsOpen && !game.isRulesOpen}
				onResume={game.handleTogglePause}
				onRestart={() => game.handleNewPuzzle()}
			/>

			<GameRulesDialog isOpen={game.isRulesOpen} onClose={game.closeRules} gameTitle={t('title')}>
				{rulesContent ?? (
					<S.RulesContainer>
						<p>{t('description')}</p>
					</S.RulesContainer>
				)}
			</GameRulesDialog>

			<GameSettingsDialog isOpen={game.isSettingsOpen} onClose={game.closeSettings} gameTitle={t('title')}>
				<GameSettingsPanel
					config={NET_SETTINGS_CONFIG}
					lang={activeLang}
					mode="compact"
					onSettingsChange={game.handleUpdateSettings}
					wakeLockActive={wakeLock.isActive}
				/>
			</GameSettingsDialog>

			<VictoryDialog
				isOpen={game.isVictoryOpen}
				elapsedSeconds={game.elapsedSeconds}
				movesCount={game.movesCount}
				isNewBestTime={game.isNewBestTime}
				hasNextPuzzle={true}
				onNextPuzzle={() => game.handleNewPuzzle()}
				onPlayAgain={game.handleReset}
				onClose={game.closeVictory}
				difficulty={game.difficulty}
			/>
		</GameLayout>
	);
}

export function NetGame({ initialDifficulty, lang, rulesContent }: NetGameProps): JSX.Element {
	const [activeLang] = useState<SupportedLanguageCode>(() => {
		if (lang && isSupportedLanguage(lang)) return lang;
		if (typeof window !== 'undefined') {
			const match = window.location.pathname.match(/\/net\/([a-z]{2})(\/|$)/);
			if (match && isSupportedLanguage(match[1])) {
				return match[1] as SupportedLanguageCode;
			}
		}
		return DEFAULT_LANGUAGE;
	});

	return (
		<I18nProvider language={activeLang}>
			<NetGameInner initialDifficulty={initialDifficulty} activeLang={activeLang} rulesContent={rulesContent} />
		</I18nProvider>
	);
}
