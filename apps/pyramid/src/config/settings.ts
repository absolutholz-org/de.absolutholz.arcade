import type { GameSettingsConfig } from '@arcade/lib-ui/components/GameSettingsPanel';
import { DEFAULT_PYRAMID_SETTINGS, type PyramidSettings } from '../engine/types';

export const PYRAMID_SETTINGS_CONFIG: GameSettingsConfig<PyramidSettings> = {
	gameId: 'pyramid',
	defaults: DEFAULT_PYRAMID_SETTINGS,
	wakeLock: { supported: true, defaultEnabled: false },
	fields: [
		{
			key: 'tapToRemoveKings',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'pyramid.settings.tapToRemoveKings.label',
				descriptionKey: 'pyramid.settings.tapToRemoveKings.description',
			},
		},
		{
			key: 'highlightPairableCards',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'pyramid.settings.highlightPairableCards.label',
				descriptionKey: 'pyramid.settings.highlightPairableCards.description',
			},
		},
		{
			key: 'confirmDealAbandon',
			control: 'boolean',
			defaultValue: true,
			availableInGame: false,
			i18n: {
				labelKey: 'pyramid.settings.confirmDealAbandon.label',
				descriptionKey: 'pyramid.settings.confirmDealAbandon.description',
			},
		},
	],
};
