import type { GameSettingsConfig } from '@arcade/lib-ui/components/GameSettingsPanel';
import { DEFAULT_FREECELL_SETTINGS, type FreeCellSettings } from '../engine/types';

export const FREECELL_SETTINGS_CONFIG: GameSettingsConfig<FreeCellSettings> = {
	gameId: 'freecell',
	defaults: DEFAULT_FREECELL_SETTINGS,
	wakeLock: { supported: true, defaultEnabled: false },
	fields: [
		{
			key: 'autoMoveToFoundation',
			control: 'boolean',
			defaultValue: true,
			availableInGame: true,
			i18n: {
				labelKey: 'freecell.settings.autoMoveToFoundation.label',
				descriptionKey: 'freecell.settings.autoMoveToFoundation.description',
			},
		},
		{
			key: 'tapToAutoMove',
			control: 'boolean',
			defaultValue: false,
			availableInGame: true,
			i18n: {
				labelKey: 'freecell.settings.tapToAutoMove.label',
				descriptionKey: 'freecell.settings.tapToAutoMove.description',
			},
		},
		{
			key: 'confirmDealAbandon',
			control: 'boolean',
			defaultValue: true,
			availableInGame: false,
			i18n: {
				labelKey: 'freecell.settings.confirmDealAbandon.label',
				descriptionKey: 'freecell.settings.confirmDealAbandon.description',
			},
		},
	],
};
