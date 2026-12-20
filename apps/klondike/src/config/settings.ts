import type { GameSettingsConfig } from '@arcade/lib-ui/components/GameSettingsPanel';
import { DEFAULT_KLONDIKE_SETTINGS, type KlondikeSettings } from '../engine/types';

export const KLONDIKE_SETTINGS_CONFIG: GameSettingsConfig<KlondikeSettings> = {
	gameId: 'klondike',
	defaults: DEFAULT_KLONDIKE_SETTINGS,
	wakeLock: { supported: true, defaultEnabled: false },
	fields: [
		{
			key: 'autoMoveToFoundation',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'klondike.settings.autoMoveToFoundation.label',
				descriptionKey: 'klondike.settings.autoMoveToFoundation.description',
			},
		},
		{
			key: 'tapToAutoMove',
			control: 'boolean',
			defaultValue: false,
			availableInGame: true,
			i18n: {
				labelKey: 'klondike.settings.tapToAutoMove.label',
				descriptionKey: 'klondike.settings.tapToAutoMove.description',
			},
		},
		{
			key: 'confirmDealAbandon',
			control: 'boolean',
			defaultValue: true,
			availableInGame: false,
			i18n: {
				labelKey: 'klondike.settings.confirmDealAbandon.label',
				descriptionKey: 'klondike.settings.confirmDealAbandon.description',
			},
		},
	],
};
