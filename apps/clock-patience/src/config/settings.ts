import type { GameSettingsConfig } from '@arcade/lib-ui/components/GameSettingsPanel';
import { type ClockSettings, DEFAULT_CLOCK_SETTINGS } from '../engine/types';

export const CLOCK_PATIENCE_SETTINGS_CONFIG: GameSettingsConfig<ClockSettings> = {
	gameId: 'clock-patience',
	defaults: DEFAULT_CLOCK_SETTINGS,
	wakeLock: { supported: true, defaultEnabled: false },
	fields: [
		{
			key: 'autoPlace',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'clock-patience.settings.autoPlace.label',
				descriptionKey: 'clock-patience.settings.autoPlace.description',
			},
		},
		{
			key: 'highlightTarget',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'clock-patience.settings.highlightTarget.label',
				descriptionKey: 'clock-patience.settings.highlightTarget.description',
			},
		},
		{
			key: 'confirmDealAbandon',
			control: 'boolean',
			defaultValue: true,
			availableInGame: false,
			i18n: {
				labelKey: 'clock-patience.settings.confirmDealAbandon.label',
				descriptionKey: 'clock-patience.settings.confirmDealAbandon.description',
			},
		},
	],
};
