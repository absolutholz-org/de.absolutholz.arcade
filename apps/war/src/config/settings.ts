import type { GameSettingsConfig } from '@arcade/lib-ui/components/GameSettingsPanel';
import { DEFAULT_WAR_SETTINGS, type WarSettings } from '../engine/types';

export const WAR_SETTINGS_CONFIG: GameSettingsConfig<WarSettings> = {
	gameId: 'war',
	defaults: DEFAULT_WAR_SETTINGS,
	wakeLock: { supported: true, defaultEnabled: false },
	fields: [
		{
			key: 'fourColor',
			control: 'boolean',
			defaultValue: false,
			availableInGame: true,
			i18n: {
				labelKey: 'war.settings.fourColor.label',
				descriptionKey: 'war.settings.fourColor.description',
			},
		},
	],
};
