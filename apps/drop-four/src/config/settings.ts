import type { GameSettingsConfig } from '@arcade/lib-ui/components/GameSettingsPanel';

export interface DropFourSettings extends Record<string, unknown> {
	showSymbols: boolean;
	highlightWinningLine: boolean;
	showLastMove: boolean;
	confirmTurnPass: boolean;
}

export const DEFAULT_DROP_FOUR_SETTINGS: DropFourSettings = {
	showSymbols: false,
	highlightWinningLine: true,
	showLastMove: true,
	confirmTurnPass: false,
};

export const DROP_FOUR_SETTINGS_CONFIG: GameSettingsConfig<DropFourSettings> = {
	gameId: 'drop-four',
	defaults: DEFAULT_DROP_FOUR_SETTINGS,
	wakeLock: { supported: true, defaultEnabled: false },
	fields: [
		{
			key: 'showSymbols',
			control: 'boolean',
			defaultValue: false,
			availableInGame: true,
			i18n: {
				labelKey: 'drop-four.settings.showSymbols.label',
				descriptionKey: 'drop-four.settings.showSymbols.description',
			},
		},
		{
			key: 'highlightWinningLine',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'drop-four.settings.highlightWinningLine.label',
				descriptionKey: 'drop-four.settings.highlightWinningLine.description',
			},
		},
		{
			key: 'showLastMove',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'drop-four.settings.showLastMove.label',
				descriptionKey: 'drop-four.settings.showLastMove.description',
			},
		},
		{
			key: 'confirmTurnPass',
			control: 'boolean',
			defaultValue: false,
			availableInGame: true,
			i18n: {
				labelKey: 'drop-four.settings.confirmTurnPass.label',
				descriptionKey: 'drop-four.settings.confirmTurnPass.description',
			},
		},
	],
};
