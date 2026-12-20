import type { GameSettingsConfig } from '@arcade/lib-ui/components/GameSettingsPanel';
import { DEFAULT_SPIDER_SETTINGS, type SpiderSettings } from '../engine/types';

export const SPIDER_SETTINGS_CONFIG: GameSettingsConfig<SpiderSettings> = {
	gameId: 'spider',
	defaults: DEFAULT_SPIDER_SETTINGS,
	wakeLock: { supported: true, defaultEnabled: false },
	fields: [
		{
			key: 'tapToAutoMove',
			control: 'boolean',
			defaultValue: false,
			availableInGame: true,
			i18n: {
				labelKey: 'spider.settings.tapToAutoMove.label',
				descriptionKey: 'spider.settings.tapToAutoMove.description',
			},
		},
		{
			key: 'requireNonEmptyToDeal',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'spider.settings.requireNonEmptyToDeal.label',
				descriptionKey: 'spider.settings.requireNonEmptyToDeal.description',
			},
		},
		{
			key: 'confirmDealAbandon',
			control: 'boolean',
			defaultValue: true,
			availableInGame: false,
			i18n: {
				labelKey: 'spider.settings.confirmDealAbandon.label',
				descriptionKey: 'spider.settings.confirmDealAbandon.description',
			},
		},
	],
};
