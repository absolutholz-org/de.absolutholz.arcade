import { ALL_GAMES, ALL_TOOLS, type GameDefinition, type ToolDefinition } from '@arcade/lib-games';
import { useGameTitle } from '@arcade/lib-i18n/hooks/useGameTitle';
import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { OfflineToggle } from '@arcade/lib-ui/components/OfflineToggle';
import { useOfflineGame } from '@arcade/lib-ui/hooks/useOfflineGame';

function GameRow({ game }: { game: GameDefinition }) {
	const { status, installGame, uninstallGame } = useOfflineGame(game.id, 'game');
	const displayName = useGameTitle(game.id);

	return (
		<div className="offline-game-item">
			<div className="game-meta">
				<span className="game-icon" aria-hidden="true">
					{game.assets.icon}
				</span>
				<span className="game-name">{displayName}</span>
			</div>
			<OfflineToggle
				gameId={game.id}
				status={status}
				onToggle={status === 'installed' ? uninstallGame : installGame}
				onUninstall={uninstallGame}
			/>
		</div>
	);
}

function ToolRow({ tool }: { tool: ToolDefinition }) {
	const { t } = useI18n('common');
	const { status, installGame, uninstallGame } = useOfflineGame(tool.id, 'tool');
	const displayName = t(`tools.${tool.id}.title` as Parameters<typeof t>[0]) || tool.name;

	return (
		<div className="offline-game-item">
			<div className="game-meta">
				<span className="game-icon" aria-hidden="true">
					{tool.assets.icon}
				</span>
				<span className="game-name">{displayName}</span>
			</div>
			<OfflineToggle
				gameId={tool.id}
				status={status}
				onToggle={status === 'installed' ? uninstallGame : installGame}
				onUninstall={uninstallGame}
			/>
		</div>
	);
}

function OfflineManagerContent() {
	const { t } = useI18n('common');

	return (
		<div className="offline-manager-container">
			<h2>{t('offline.allGamesTitle')}</h2>
			<p className="section-desc">{t('offline.allGamesDescription')}</p>
			<div className="games-list">
				{ALL_GAMES.map((game) => (
					<GameRow key={game.id} game={game} />
				))}
			</div>

			<h2 className="tools-heading">{t('offline.allToolsTitle')}</h2>
			<p className="section-desc">{t('offline.allToolsDescription')}</p>
			<div className="games-list">
				{ALL_TOOLS.map((tool) => (
					<ToolRow key={tool.id} tool={tool} />
				))}
			</div>
		</div>
	);
}

export function OfflineManager({ lang }: { lang: SupportedLanguageCode }) {
	return (
		<I18nProvider language={lang}>
			<OfflineManagerContent />
		</I18nProvider>
	);
}
