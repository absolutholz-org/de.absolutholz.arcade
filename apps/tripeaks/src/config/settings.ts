import type { GameSettingsConfig } from '@arcade/lib-ui/components/GameSettingsPanel';
import { DEFAULT_TRIPEAKS_SETTINGS, type TriPeaksSettings } from '../engine/types';

export const TRIPEAKS_SETTINGS_CONFIG: GameSettingsConfig<TriPeaksSettings> = {
	gameId: 'tripeaks',
	defaults: DEFAULT_TRIPEAKS_SETTINGS,
	wakeLock: { supported: true, defaultEnabled: false },
	fields: [
		{
			key: 'confirmDealAbandon',
			control: 'boolean',
			defaultValue: true,
			availableInGame: false,
			i18n: {
				labelKey: 'tripeaks.settings.confirmDealAbandon.label',
				descriptionKey: 'tripeaks.settings.confirmDealAbandon.description',
			},
		},
	],
};
