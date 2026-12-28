import type { ToolId } from '@arcade/lib-games';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { OfflineToggle } from '@arcade/lib-ui/components/OfflineToggle';
import { useOfflineGame } from '@arcade/lib-ui/hooks/useOfflineGame';

export interface ToolOfflineToggleProps {
	toolId: ToolId;
	lang: SupportedLanguageCode;
}

function ToolOfflineToggleContent({ toolId }: { toolId: ToolId }) {
	const { status, installGame, uninstallGame } = useOfflineGame(toolId, 'tool');

	return (
		<OfflineToggle
			gameId={toolId}
			status={status}
			onToggle={status === 'installed' ? uninstallGame : installGame}
			onUninstall={uninstallGame}
		/>
	);
}

export function ToolOfflineToggle({ toolId, lang }: ToolOfflineToggleProps) {
	return (
		<I18nProvider language={lang}>
			<ToolOfflineToggleContent toolId={toolId} />
		</I18nProvider>
	);
}
