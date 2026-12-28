import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from '@arcade/lib-i18n/constants/languages';
import react from '@astrojs/react';
import wyw from '@wyw-in-js/vite';
import type { AstroUserConfig } from 'astro';
import browserslist from 'browserslist';
import browserslistToEsbuild from 'browserslist-to-esbuild';
import { browserslistToTargets } from 'lightningcss';
import { astroIntegrationArcadeManifest } from './plugins/astroIntegrationArcadeManifest.js';
import { type ThemesModule, vitePluginArcadeThemes } from './plugins/vitePluginArcadeThemes.js';

type VitePluginOption = NonNullable<NonNullable<AstroUserConfig['vite']>['plugins']>[number];

export interface ArcadeBaseConfigOptions extends AstroUserConfig {
	themes?: ThemesModule;
	registeredGames?: readonly string[];
	registeredTools?: readonly string[];
}

function resolveAppVersion(rootEnvDir: string): string {
	const candidates = [join(process.cwd(), 'package.json'), join(rootEnvDir, 'package.json')];
	for (const pkgPath of candidates) {
		if (!existsSync(pkgPath)) continue;
		try {
			const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { version?: string };
			if (pkg.version) return pkg.version;
		} catch {
			// Fall through to next candidate
		}
	}
	return '1.0.0';
}

export function createBaseConfig(overrides: ArcadeBaseConfigOptions = {}): AstroUserConfig {
	const rootEnvDir = fileURLToPath(new URL('../../../', import.meta.url));
	const appVersion = resolveAppVersion(rootEnvDir);
	const browserList = browserslist(undefined, { path: rootEnvDir });
	const lightningTargets = browserslistToTargets(browserList);
	const {
		vite: overrideVite,
		themes,
		registeredGames,
		registeredTools,
		integrations: overrideIntegrations,
		...restOverrides
	} = overrides;
	const wywPlugin = typeof wyw === 'function' ? wyw : (wyw as unknown as { default: typeof wyw }).default;

	return {
		output: 'static',
		integrations: [
			react(),
			astroIntegrationArcadeManifest({
				base: restOverrides.base,
				appVersion,
				registeredGames,
				registeredTools,
			}),
			...(overrideIntegrations || []),
		],
		i18n: {
			defaultLocale: DEFAULT_LANGUAGE,
			locales: SUPPORTED_LANGUAGES.map((item) => item.code),
			routing: {
				prefixDefaultLocale: true,
				redirectToDefaultLocale: false,
			},
		},
		...restOverrides,
		vite: {
			envDir: overrideVite?.envDir ?? rootEnvDir,
			envPrefix: overrideVite?.envPrefix ?? ['PUBLIC_', 'VITE_'],
			...overrideVite,
			define: {
				'import.meta.env.PUBLIC_APP_VERSION': JSON.stringify(appVersion),
				...(overrideVite?.define || {}),
			},
			css: {
				transformer: 'lightningcss',
				lightningcss: {
					targets: lightningTargets,
					...(overrideVite?.css?.lightningcss || {}),
				},
				...(overrideVite?.css || {}),
			},
			build: {
				target: browserslistToEsbuild(browserList),
				...(overrideVite?.build || {}),
			},
			ssr: {
				noExternal: [/@arcade\/.*/],
				...(overrideVite?.ssr || {}),
			},
			plugins: [
				wywPlugin({
					include: ['**/*.{ts,tsx,js,jsx}'],
				}) as VitePluginOption,
				vitePluginArcadeThemes({ themes, targets: lightningTargets }) as VitePluginOption,
				...(overrideVite?.plugins || []),
			],
		},
	};
}

export type {
	ArcadeManifest,
	ArcadeManifestAsset,
	ArcadeManifestIntegrationOptions,
} from './plugins/astroIntegrationArcadeManifest.js';
export {
	astroIntegrationArcadeManifest,
	generateManifestsForDistDir,
} from './plugins/astroIntegrationArcadeManifest.js';
export type { ArcadeThemesPluginOptions, ThemesModule } from './plugins/vitePluginArcadeThemes.js';
export { vitePluginArcadeThemes } from './plugins/vitePluginArcadeThemes.js';
