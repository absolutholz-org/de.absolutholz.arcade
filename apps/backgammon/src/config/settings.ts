import type { GameSettingsConfig } from '@arcade/lib-ui/components/GameSettingsPanel';

export interface BackgammonSettings extends Record<string, unknown> {
	checkerSymbols: boolean;
	showPipCount: boolean;
	showPointNumbers: boolean;
}

export const DEFAULT_BACKGAMMON_SETTINGS: BackgammonSettings = {
	checkerSymbols: false,
	showPipCount: true,
	showPointNumbers: true,
};

export const BACKGAMMON_SETTINGS_CONFIG: GameSettingsConfig<BackgammonSettings> = {
	gameId: 'backgammon',
	defaults: DEFAULT_BACKGAMMON_SETTINGS,
	wakeLock: { supported: true, defaultEnabled: false },
	fields: [
		{
			key: 'checkerSymbols',
			control: 'boolean',
			defaultValue: false,
			availableInGame: true,
			i18n: {
				labelKey: 'backgammon.settings.checkerSymbols.label',
				descriptionKey: 'backgammon.settings.checkerSymbols.description',
			},
		},
		{
			key: 'showPipCount',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'backgammon.settings.showPipCount.label',
				descriptionKey: 'backgammon.settings.showPipCount.description',
			},
		},
		{
			key: 'showPointNumbers',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'backgammon.settings.showPointNumbers.label',
				descriptionKey: 'backgammon.settings.showPointNumbers.description',
			},
		},
	],
};
