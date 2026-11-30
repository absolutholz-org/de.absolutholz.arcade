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
import { UntangleCanvas } from '../UntangleCanvas/UntangleCanvas.js';
import { VictoryDialog } from '../VictoryDialog/index.js';
import { type DifficultyLevel, UNTANGLE_SETTINGS_CONFIG, useUntangleGame } from './UntangleGame.hooks.js';
import * as S from './UntangleGame.styles.js';

export interface UntangleGameProps {
	initialDifficulty?: DifficultyLevel;
	initialSeed?: string | number;
	lang?: SupportedLanguageCode;
	rulesContent?: ReactNode;
}

function UntangleGameInner({
	initialDifficulty = 'easy',
	initialSeed,
	activeLang,
	rulesContent,
}: {
	initialDifficulty: DifficultyLevel;
	initialSeed?: string | number;
	activeLang: SupportedLanguageCode;
	rulesContent?: ReactNode;
}): JSX.Element {
	const { t } = useI18n('untangle');
	const { t: tCommon } = useI18n('common');

	const formatLiveCrossings = useCallback(
		(count: number, moves: number) => t('status.liveCrossings', { count, moves }),
		[t],
	);

	const formatSolvedAnnouncement = useCallback(() => t('status.solvedAnnouncement'), [t]);

	const game = useUntangleGame({
		initialDifficulty,
		initialSeed,
		formatLiveCrossings,
		formatSolvedAnnouncement,
	});
	const wakeLock = useGameWakeLock(UNTANGLE_SETTINGS_CONFIG, !game.isPaused && !game.isComplete, game.settings);

	const getNodeAriaLabel = useCallback(
		(index: number, connections: number, crossings: number, pinned = false) =>
			t(pinned ? 'status.nodePinnedAriaLabel' : 'status.nodeAriaLabel', {
				index,
				connections,
				crossings,
			}),
		[t],
	);

	const difficultyLabel = t(`difficulty.${game.board.difficulty}` as 'difficulty.easy');
	const isDualLayer = Boolean(game.board.dualLayer);
	const hasPinnedVertices = Boolean(game.board.pinnedVertices);
	const crossingCount = game.intersectionSummary.intersectionCount;
	const crossingsLabel =
		crossingCount === 0 ? t('status.crossingsZero') : t('status.crossings', { count: crossingCount });
	const boardAriaLabel = t('aria.board');

	return (
		<GameLayout
			header={
				<GameHeader
					backHref={`/untangle/${activeLang}/`}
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
					statusText={game.settings.showCrossingCounter ? crossingsLabel : undefined}
					statusState={game.isComplete ? 'solved' : crossingCount > 0 ? 'danger' : 'default'}
					elapsedSeconds={game.elapsedSeconds}
					isPaused={game.isPaused}
					onTogglePause={game.handleTogglePause}
					timerAriaLabel={t('status.timer')}
				>
					{isDualLayer && (
						<Badge as="span" size="sm" variant="subtle" tone="info">
							{t('modes.dualLayerShort')}
						</Badge>
					)}
					{hasPinnedVertices && (
						<Badge as="span" size="sm" variant="subtle" tone="neutral">
							{t('twists.pinnedShort')}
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
					canRestart={game.board.moveCount > 0}
					onNewGame={() => game.handleNewPuzzle()}
					canNewGame={true}
					hasActiveProgress={game.board.moveCount > 0}
					isComplete={game.isComplete}
				/>
			}
		>
			<VisuallyHidden aria-live="polite" aria-atomic="true">
				{game.liveAnnouncement}
			</VisuallyHidden>

			<div className={S.boardArea}>
				<UntangleCanvas
					vertices={game.board.vertices}
					edges={game.board.edges}
					dualLayer={isDualLayer}
					intersectingEdgeKeys={game.intersectingEdgeKeys}
					nodeCrossingCounts={game.intersectionSummary.nodeCrossingCounts}
					nodeDegreeCounts={game.intersectionSummary.nodeDegreeCounts}
					selectedVertexId={game.selectedVertexId}
					draggingVertexId={game.draggingVertexId}
					highlightCrossings={game.settings.highlightIntersectingEdges}
					disabled={game.isPaused || game.isComplete}
					ariaLabel={boardAriaLabel}
					getNodeAriaLabel={getNodeAriaLabel}
					onSelectVertex={game.handleSelectVertex}
					onDragStart={game.handleDragStart}
					onDragMove={game.handleDragMove}
					onDragEnd={game.handleDragEnd}
					onKeyNudge={game.handleKeyNudge}
				/>
			</div>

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
					config={UNTANGLE_SETTINGS_CONFIG}
					lang={activeLang}
					mode="compact"
					onSettingsChange={game.handleUpdateSettings}
					wakeLockActive={wakeLock.isActive}
				/>
			</GameSettingsDialog>

			<VictoryDialog
				isOpen={game.isVictoryOpen}
				elapsedSeconds={game.elapsedSeconds}
				movesCount={game.board.moveCount}
				isNewBestTime={game.isNewBestTime}
				hasNextPuzzle={true}
				onNextPuzzle={() => game.handleNewPuzzle()}
				onPlayAgain={game.handleReset}
				onClose={game.closeVictory}
				difficulty={game.board.difficulty}
			/>
		</GameLayout>
	);
}

export function UntangleGame({
	initialDifficulty = 'easy',
	initialSeed,
	lang,
	rulesContent,
}: UntangleGameProps): JSX.Element {
	const [activeLang] = useState<SupportedLanguageCode>(() => {
		if (lang && isSupportedLanguage(lang)) return lang;
		if (typeof window !== 'undefined') {
			const match = window.location.pathname.match(/\/untangle\/([a-z]{2})(\/|$)/);
			if (match && isSupportedLanguage(match[1])) {
				return match[1] as SupportedLanguageCode;
			}
		}
		return DEFAULT_LANGUAGE;
	});

	return (
		<I18nProvider language={activeLang}>
			<UntangleGameInner
				initialDifficulty={initialDifficulty}
				initialSeed={initialSeed}
				activeLang={activeLang}
				rulesContent={rulesContent}
			/>
		</I18nProvider>
	);
}
