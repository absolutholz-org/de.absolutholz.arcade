import type { GameSettingsConfig } from '@arcade/lib-ui/components/GameSettingsPanel';

export interface NetSettings extends Record<string, unknown> {
	highlightPowered: boolean;
	wrapGrid: boolean;
}

export const DEFAULT_NET_SETTINGS: NetSettings = {
	highlightPowered: true,
	wrapGrid: false,
};

export const NET_SETTINGS_CONFIG: GameSettingsConfig<NetSettings> = {
	gameId: 'net',
	defaults: DEFAULT_NET_SETTINGS,
	wakeLock: { supported: true, defaultEnabled: false },
	fields: [
		{
			key: 'highlightPowered',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'net.settings.highlightPowered.label',
				descriptionKey: 'net.settings.highlightPowered.description',
			},
		},
		{
			key: 'wrapGrid',
			control: 'boolean',
			defaultValue: false,
			availableInGame: true,
			i18n: {
				labelKey: 'net.settings.wrapGrid.label',
				descriptionKey: 'net.settings.wrapGrid.description',
			},
		},
	],
};
