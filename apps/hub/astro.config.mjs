import { createBaseConfig } from '@arcade/lib-astro-config';
import { GAME_IDS, TOOL_IDS } from '@arcade/lib-games';
import * as arcadeThemes from '@arcade/lib-ui/styles/themes';
import { defineConfig } from 'astro/config';

export default defineConfig(
	createBaseConfig({
		themes: arcadeThemes,
		registeredGames: GAME_IDS,
		registeredTools: TOOL_IDS,
	}),
);
