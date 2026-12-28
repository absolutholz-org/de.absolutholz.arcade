import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
	type ArcadeManifest,
	generateManifestsForDistDir,
} from '../../libraries/astro-config/src/plugins/astroIntegrationArcadeManifest.ts';

function writeTree(rootDir: string, files: Record<string, string>) {
	for (const [relPath, content] of Object.entries(files)) {
		const absPath = join(rootDir, relPath);
		mkdirSync(join(absPath, '..'), { recursive: true });
		writeFileSync(absPath, content, 'utf8');
	}
}

describe('Offline Manifest Integration & PWA Conformance', () => {
	it('indexes 100% of emitted game HTML routes and Astro CSS/JS bundles with deterministic versioning', () => {
		const tempDir = mkdtempSync(join(tmpdir(), 'arcade-manifest-game-'));
		try {
			const files = {
				'index.html': '<!doctype html><meta http-equiv="refresh" content="0;url=/sudoku/en/">',
				'en/index.html':
					'<!doctype html><link rel="stylesheet" href="/sudoku/_astro/BaseLayout.abc123.css"><script type="module" src="/sudoku/_astro/index.def456.js"></script>',
				'en/game/index.html': '<!doctype html><div>Game</div>',
				'de/index.html': '<!doctype html><div>DE</div>',
				'_astro/BaseLayout.abc123.css': 'body{margin:0}',
				'_astro/Hero.xyz789.css': ':root{--bg:#000}',
				'_astro/index.def456.js': 'console.log("sudoku");',
			};
			writeTree(tempDir, files);

			const first = generateManifestsForDistDir(tempDir, { base: '/sudoku', appVersion: '1.2.3' });
			const second = generateManifestsForDistDir(tempDir, { base: '/sudoku', appVersion: '1.2.3' });

			assert.equal(first.mainManifest.appId, 'sudoku');
			assert.equal(first.mainManifest.kind, 'game');
			assert.equal(first.mainManifest.appVersion, '1.2.3');
			assert.equal(first.mainManifest.version, second.mainManifest.version, 'version hash must be deterministic');

			// Must exclude bare redirect gateway /sudoku/ and include all real localized routes
			assert.deepEqual(first.mainManifest.routes, ['/sudoku/de/', '/sudoku/en/', '/sudoku/en/game/']);

			// Must include ALL Astro-emitted CSS and JS files
			const assetUrls = first.mainManifest.assets.map((a) => a.url);
			assert.ok(assetUrls.includes('/sudoku/_astro/BaseLayout.abc123.css'));
			assert.ok(assetUrls.includes('/sudoku/_astro/Hero.xyz789.css'));
			assert.ok(assetUrls.includes('/sudoku/_astro/index.def456.js'));

			// Modifying 1 byte of CSS must change the deterministic version hash
			writeFileSync(join(tempDir, '_astro/Hero.xyz789.css'), ':root{--bg:#111}', 'utf8');
			const third = generateManifestsForDistDir(tempDir, { base: '/sudoku', appVersion: '1.2.3' });
			assert.notEqual(third.mainManifest.version, first.mainManifest.version);
		} finally {
			rmSync(tempDir, { recursive: true, force: true });
		}
	});

	it('splits Hub shared root assets, registers games/tools, and extracts isolated per-tool manifests', () => {
		const tempDir = mkdtempSync(join(tmpdir(), 'arcade-manifest-hub-'));
		try {
			writeTree(tempDir, {
				'index.html': '<!doctype html>redirect',
				'sw.js': '// service worker',
				'site.webmanifest': '{"name":"Arcade"}',
				'favicon.svg': '<svg></svg>',
				'themes/retro.css': ':root[data-themeset="retro"]{}',
				'en/index.html':
					'<!doctype html><link rel="stylesheet" href="/_astro/HubLayout.111.css"><script type="module" src="/_astro/HubCatalog.222.js"></script>',
				'en/offline/index.html':
					'<!doctype html><link rel="stylesheet" href="/_astro/HubLayout.111.css"><script type="module" src="/_astro/OfflineManager.333.js"></script>',
				'en/tools/dice/index.html':
					'<!doctype html><link rel="stylesheet" href="/_astro/HubLayout.111.css"><script type="module" src="/_astro/DiceRoller.444.js"></script>',
				'de/tools/dice/index.html':
					'<!doctype html><link rel="stylesheet" href="/_astro/HubLayout.111.css"><script type="module" src="/_astro/DiceRoller.444.js"></script>',
				'_astro/HubLayout.111.css': 'body{color:white}',
				'_astro/HubCatalog.222.js': 'export const catalog = true;',
				'_astro/OfflineManager.333.js': 'export const offline = true;',
				'_astro/DiceRoller.444.js': 'import "./diceMath.555.js"; export const dice = 6;',
				'_astro/diceMath.555.js': 'export const roll = () => 4;',
			});

			const { mainManifest, toolManifests } = generateManifestsForDistDir(tempDir, {
				base: '/',
				appVersion: '2.0.0',
				registeredGames: ['sudoku', 'klondike'],
				registeredTools: ['dice'],
			});

			// Hub registry metadata
			assert.equal(mainManifest.kind, 'hub');
			assert.deepEqual(mainManifest.registeredGames, ['sudoku', 'klondike']);
			assert.deepEqual(mainManifest.registeredTools, ['dice']);

			// Shared root assets separated from Hub core assets
			const sharedUrls = (mainManifest.sharedAssets || []).map((a) => a.url);
			assert.ok(sharedUrls.includes('/themes/retro.css'));
			assert.ok(sharedUrls.includes('/favicon.svg'));
			assert.ok(sharedUrls.includes('/site.webmanifest'));
			assert.ok(mainManifest.sharedVersion && mainManifest.sharedVersion.length === 12);

			// Hub routes exclude individual tool pages
			assert.deepEqual(mainManifest.routes, ['/en/', '/en/offline/']);

			// Hub assets exclude tool-only chunks (DiceRoller & diceMath) while retaining shared HubLayout
			const hubAssetUrls = mainManifest.assets.map((a) => a.url);
			assert.ok(hubAssetUrls.includes('/_astro/HubLayout.111.css'));
			assert.ok(hubAssetUrls.includes('/_astro/HubCatalog.222.js'));
			assert.ok(!hubAssetUrls.includes('/_astro/DiceRoller.444.js'));
			assert.ok(!hubAssetUrls.includes('/_astro/diceMath.555.js'));
			assert.ok(!hubAssetUrls.includes('/sw.js'));

			// Per-tool manifest emitted on disk with transitive JS chunk included
			const diceManifestPath = join(tempDir, 'tools/dice/arcade-manifest.json');
			assert.ok(existsSync(diceManifestPath));
			const diceManifest = JSON.parse(readFileSync(diceManifestPath, 'utf8')) as ArcadeManifest;
			assert.equal(diceManifest.kind, 'tool');
			assert.equal(diceManifest.appId, 'dice');
			assert.deepEqual(diceManifest.routes, ['/de/tools/dice/', '/en/tools/dice/']);
			const diceAssets = diceManifest.assets.map((a) => a.url);
			assert.ok(diceAssets.includes('/_astro/HubLayout.111.css'));
			assert.ok(diceAssets.includes('/_astro/DiceRoller.444.js'));
			assert.ok(diceAssets.includes('/_astro/diceMath.555.js'));
			assert.equal(toolManifests.dice.version, diceManifest.version);
		} finally {
			rmSync(tempDir, { recursive: true, force: true });
		}
	});

	it('enforces registry-driven SW routing and non-immutable cache headers for sw.js and manifests', () => {
		const swSource = readFileSync(join(process.cwd(), 'apps/hub/public/sw.js'), 'utf8');
		assert.ok(!swSource.includes('KNOWN_GAMES'), 'sw.js must not hardcode KNOWN_GAMES');
		assert.ok(swSource.includes("SHARED_CACHE_PREFIX = 'arcade-shared-v'"));
		assert.ok(swSource.includes("HUB_CACHE_PREFIX = 'arcade-hub-v'"));
		assert.ok(swSource.includes("GAME_CACHE_PREFIX = 'arcade-game-'"));
		assert.ok(swSource.includes("TOOL_CACHE_PREFIX = 'arcade-tool-'"));

		const htaccess = readFileSync(join(process.cwd(), 'deploy/.htaccess'), 'utf8');
		assert.ok(htaccess.includes('sw\\.js'), 'deploy/.htaccess must explicitly configure no-cache for sw.js');
		assert.ok(
			!htaccess.includes('<FilesMatch "\\.(js|css|'),
			'deploy/.htaccess must not mark all .js/.css files immutable globally',
		);
	});
});
