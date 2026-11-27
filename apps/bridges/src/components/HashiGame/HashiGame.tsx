import { DEFAULT_LANGUAGE } from '@arcade/lib-i18n/constants/languages';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { isSupportedLanguage } from '@arcade/lib-i18n/utils/detection';
import { GameControls } from '@arcade/lib-ui';
import { GameHeader } from '@arcade/lib-ui/components/GameHeader';
import { GameRulesDialog } from '@arcade/lib-ui/components/GameRulesDialog';
import { GameSettingsDialog } from '@arcade/lib-ui/components/GameSettingsDialog';
import { GameSettingsPanel } from '@arcade/lib-ui/components/GameSettingsPanel';
import { PauseDialog } from '@arcade/lib-ui/components/PauseDialog';
import { Timer } from '@arcade/lib-ui/components/Timer';
import { VisuallyHidden } from '@arcade/lib-ui/components/VisuallyHidden';
import { useGameWakeLock } from '@arcade/lib-ui/hooks/useGameWakeLock';
import { GameLayout } from '@arcade/lib-ui/layouts/GameLayout';
import { type JSX, useState } from 'react';
import { BRIDGES_SETTINGS_CONFIG } from '../../config/settings.js';
import { HashiBoard } from '../HashiBoard/index.js';
import { VictoryDialog } from '../VictoryDialog/index.js';
import { useHashiGame } from './HashiGame.hooks.js';
import * as S from './HashiGame.styles.js';
import type { HashiGameProps } from './HashiGame.types.js';

function BridgeStatusIcon(): JSX.Element {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<circle cx="6" cy="12" r="3" />
			<circle cx="18" cy="12" r="3" />
			<line x1="9" y1="12" x2="15" y2="12" />
		</svg>
	);
}

export function HashiGame({
	initialDifficulty = 'easy',
	initialPuzzleId,
	lang,
	rulesContent,
}: HashiGameProps): JSX.Element {
	const [activeLang] = useState<SupportedLanguageCode>(() => {
		if (lang && isSupportedLanguage(lang)) return lang;
		if (typeof window !== 'undefined') {
			const match = window.location.pathname.match(/\/bridges\/([a-z]{2})(\/|$)/);
			if (match && isSupportedLanguage(match[1])) {
				return match[1] as SupportedLanguageCode;
			}
		}
		return DEFAULT_LANGUAGE;
	});

	const { t } = useI18n('bridges');
	const { t: tCommon } = useI18n('common');
	const game = useHashiGame(initialDifficulty, initialPuzzleId);
	const wakeLock = useGameWakeLock(BRIDGES_SETTINGS_CONFIG, !game.isPaused && !game.isComplete, game.settings);

	const difficultyLabel = t(`difficulty.${game.board.difficulty}`);

	const content = (
		<GameLayout
			header={
				<GameHeader
					backHref={`/bridges/${activeLang}/`}
					backLabel={t('controls.backToLobby')}
					onBackClick={() => game.recordSurrender()}
					difficulty={difficultyLabel}
					onOpenRules={game.openRules}
					rulesLabel={tCommon('navigation.rules')}
					onOpenSettings={game.openSettings}
					settingsLabel={t('settings.title')}
				/>
			}
			status={
				<div className={S.statusBar}>
					<span className={S.statusMetric}>
						<BridgeStatusIcon />
						<VisuallyHidden>{t('status.satisfiedIslands')}: </VisuallyHidden>
						<span>
							{game.satisfiedCount} / {game.board.islands.length}
						</span>
					</span>
					{game.settings.gameMode === 'standard' && (
						<Timer
							variant="inline"
							seconds={game.elapsedSeconds}
							isPaused={game.isPaused}
							onTogglePause={game.handleTogglePause}
							size="sm"
							showIcon={true}
							aria-label={t('status.timer')}
						/>
					)}
				</div>
			}
			toolbar={
				<GameControls
					canUndo={game.canUndo && !game.isPaused && !game.isComplete}
					onUndo={game.handleUndo}
					canRedo={game.canRedo && !game.isPaused && !game.isComplete}
					onRedo={game.handleRedo}
					canRestart={!game.isPaused && !game.isComplete}
					onRestart={game.handleReset}
					canNewGame={!game.isPaused}
					onNewGame={game.handleNewGame}
					hasActiveProgress={game.elapsedSeconds > 0 || game.canUndo}
					isComplete={game.isComplete}
				/>
			}
		>
			<div className={S.boardArea}>
				<HashiBoard
					board={game.board}
					selectedIslandId={game.selectedIslandId}
					focusedIslandId={game.focusedIslandId}
					highlightSatisfied={game.settings.highlightSatisfied}
					highlightOverflow={game.settings.highlightOverflow}
					getIslandEvaluation={game.getIslandEvaluation}
					onIslandClick={game.handleIslandClick}
					onIslandFocus={game.handleIslandFocus}
					onIslandKeyDown={game.handleIslandKeyDown}
					onBridgeClick={game.handleBridgeClick}
				/>
			</div>

			<PauseDialog
				isOpen={game.isPaused && !game.isComplete && !game.isSettingsOpen && !game.isRulesOpen}
				onResume={game.handleTogglePause}
				onRestart={game.handlePlayAgain}
			/>

			{/* In-game Rules Modal */}
			<GameRulesDialog isOpen={game.isRulesOpen} onClose={game.closeRules} gameTitle={t('title')}>
				{rulesContent}
			</GameRulesDialog>

			{/* In-game Settings Modal (compact mode) */}
			<GameSettingsDialog isOpen={game.isSettingsOpen} onClose={game.closeSettings} gameTitle={t('title')}>
				<GameSettingsPanel
					config={BRIDGES_SETTINGS_CONFIG}
					lang={activeLang}
					mode="compact"
					onSettingsChange={game.handleUpdateSettings}
					wakeLockActive={wakeLock.isActive}
				/>
			</GameSettingsDialog>

			<VictoryDialog
				isOpen={game.isVictoryOpen}
				elapsedSeconds={game.elapsedSeconds}
				isNewBestTime={game.isNewBestTime}
				hasNextPuzzle={game.hasNextPuzzle}
				onNextPuzzle={game.handleNextPuzzle}
				onPlayAgain={game.handlePlayAgain}
				onClose={game.closeVictory}
				gameMode={game.settings.gameMode}
				difficulty={game.board.difficulty}
			/>
		</GameLayout>
	);

	return <I18nProvider language={activeLang}>{content}</I18nProvider>;
}
