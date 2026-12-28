import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';

export interface ArcadeManifestAsset {
	url: string;
	bytes: number;
}

export interface ArcadeManifest {
	appId: string;
	/** @deprecated Alias of appId kept for backward compatibility with older clients. */
	gameId: string;
	kind: 'hub' | 'game' | 'tool';
	base: string;
	appVersion: string;
	version: string;
	totalBytes: number;
	routes: string[];
	assets: ArcadeManifestAsset[];
	sharedVersion?: string;
	sharedAssets?: ArcadeManifestAsset[];
	registeredGames?: string[];
	registeredTools?: string[];
}

export interface ArcadeManifestIntegrationOptions {
	base?: string;
	appId?: string;
	appVersion?: string;
	registeredGames?: readonly string[];
	registeredTools?: readonly string[];
}

interface ScannedFile {
	relPath: string;
	absPath: string;
	content: Buffer;
	bytes: number;
}

const SHARED_ROOT_FILES = new Set([
	'site.webmanifest',
	'favicon.ico',
	'favicon.svg',
	'favicon-96x96.png',
	'apple-touch-icon.png',
	'web-app-manifest-192x192.png',
	'web-app-manifest-512x512.png',
]);

const IGNORED_BASENAMES = new Set(['sw.js', 'arcade-manifest.json', '.htaccess', '.DS_Store']);

function normalizeBase(base?: string): string {
	if (!base || base === '/') return '';
	const trimmed = base.endsWith('/') ? base.slice(0, -1) : base;
	return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function toPosix(filePath: string): string {
	return filePath.split(sep).join(posix.sep);
}

function walkDistDir(rootDir: string, currentDir = rootDir, acc: ScannedFile[] = []): ScannedFile[] {
	if (!existsSync(currentDir)) return acc;
	const entries = readdirSync(currentDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));

	for (const entry of entries) {
		const absPath = join(currentDir, entry.name);
		if (entry.isDirectory()) {
			walkDistDir(rootDir, absPath, acc);
			continue;
		}
		if (!entry.isFile()) continue;
		if (IGNORED_BASENAMES.has(entry.name) || entry.name.endsWith('.map')) continue;

		const relPath = toPosix(relative(rootDir, absPath));
		if (relPath.endsWith('/arcade-manifest.json')) continue;

		const content = readFileSync(absPath);
		acc.push({
			relPath,
			absPath,
			content,
			bytes: content.byteLength,
		});
	}

	return acc;
}

function isSharedRootAsset(relPath: string): boolean {
	if (SHARED_ROOT_FILES.has(relPath)) return true;
	return relPath.startsWith('themes/') && relPath.endsWith('.css');
}

function htmlRelPathToRoute(relPath: string, cleanBase: string): string | null {
	// Exclude bare root gateway index.html because Apache 302-redirects / and /<game>/ to /<lang>/
	if (relPath === 'index.html') return null;

	if (relPath.endsWith('/index.html')) {
		const dirPart = relPath.slice(0, -'/index.html'.length);
		return `${cleanBase}/${dirPart}/`.replace(/\/+/g, '/');
	}

	return `${cleanBase}/${relPath}`.replace(/\/+/g, '/');
}

function computeContentVersion(files: readonly ScannedFile[]): string {
	const hash = createHash('sha256');
	const sorted = [...files].sort((a, b) => a.relPath.localeCompare(b.relPath));
	for (const file of sorted) {
		hash.update(file.relPath);
		hash.update('\0');
		hash.update(file.content);
		hash.update('\0');
	}
	return hash.digest('hex').slice(0, 12);
}

/**
 * Extracts /_astro/* asset relative paths referenced by an HTML file
 * and recursively resolves relative ESM imports and CSS url() imports.
 */
function collectReferencedAstroFiles(
	htmlFiles: readonly ScannedFile[],
	fileByRelPath: ReadonlyMap<string, ScannedFile>,
): Set<string> {
	const referenced = new Set<string>();
	const queue: string[] = [];

	const enqueue = (relPath: string) => {
		const normalized = posix.normalize(relPath).replace(/^\/+/, '');
		if (!referenced.has(normalized) && fileByRelPath.has(normalized)) {
			referenced.add(normalized);
			queue.push(normalized);
		}
	};

	const htmlAssetRegex = /(?:href|src|component-url|renderer-url)=["']([^"']*\/_astro\/[^"'?#]+)/g;
	for (const htmlFile of htmlFiles) {
		const text = htmlFile.content.toString('utf8');
		for (const match of text.matchAll(htmlAssetRegex)) {
			const rawUrl = match[1];
			const astroIdx = rawUrl.indexOf('_astro/');
			if (astroIdx !== -1) {
				enqueue(rawUrl.slice(astroIdx));
			}
		}
	}

	// Transitively follow relative JS imports and CSS imports/urls inside _astro/
	const jsImportRegex =
		/(?:import|export)\s*(?:[^'"]*?\s+from\s+)?["'](\.[^"']+)["']|import\(\s*["'](\.[^"']+)["']\s*\)/g;
	const cssUrlRegex = /url\(\s*["']?([^"')]+)["']?\s*\)|@import\s+["']([^"']+)["']/g;

	while (queue.length > 0) {
		const currentRel = queue.shift();
		if (!currentRel) continue;
		const file = fileByRelPath.get(currentRel);
		if (!file) continue;

		const currentDir = posix.dirname(currentRel);
		if (currentRel.endsWith('.js') || currentRel.endsWith('.mjs')) {
			const text = file.content.toString('utf8');
			for (const match of text.matchAll(jsImportRegex)) {
				const specifier = match[1] || match[2];
				if (!specifier) continue;
				const cleanSpec = specifier.split(/[?#]/)[0];
				enqueue(posix.join(currentDir, cleanSpec));
			}
		} else if (currentRel.endsWith('.css')) {
			const text = file.content.toString('utf8');
			for (const match of text.matchAll(cssUrlRegex)) {
				const specifier = match[1] || match[2];
				if (!specifier || specifier.startsWith('data:') || specifier.startsWith('http')) continue;
				const cleanSpec = specifier.split(/[?#]/)[0];
				if (cleanSpec.startsWith('/_astro/')) {
					enqueue(cleanSpec.slice(1));
				} else if (!cleanSpec.startsWith('/')) {
					enqueue(posix.join(currentDir, cleanSpec));
				}
			}
		}
	}

	return referenced;
}

function isToolHtmlRelPath(relPath: string, toolId: string): boolean {
	// Matches: en/tools/<toolId>/index.html, de/tools/<toolId>/index.html, tools/<toolId>/index.html
	return (
		relPath === `tools/${toolId}/index.html` ||
		new RegExp(`^[a-z]{2}/tools/${toolId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/index\\.html$`).test(relPath)
	);
}

/**
 * Scans a built Astro `dist/` directory and writes `arcade-manifest.json`
 * (plus per-tool manifests under `tools/<toolId>/arcade-manifest.json` for Hub).
 */
export function generateManifestsForDistDir(
	distDir: string,
	options: ArcadeManifestIntegrationOptions = {},
): { mainManifest: ArcadeManifest; toolManifests: Record<string, ArcadeManifest> } {
	const cleanBase = normalizeBase(options.base);
	const isHub = cleanBase === '';
	const appId = options.appId || (isHub ? 'hub' : cleanBase.replace(/^\//, ''));
	const appVersion = options.appVersion || '1.0.0';

	const allFiles = walkDistDir(distDir);
	const fileByRelPath = new Map(allFiles.map((f) => [f.relPath, f]));

	const htmlFiles = allFiles.filter((f) => f.relPath.endsWith('.html'));
	const nonHtmlFiles = allFiles.filter((f) => !f.relPath.endsWith('.html'));

	const toolManifests: Record<string, ArcadeManifest> = {};
	const toolHtmlRelPaths = new Set<string>();
	const toolOnlyAssetRelPaths = new Set<string>();

	if (isHub && options.registeredTools && options.registeredTools.length > 0) {
		const hubCoreHtmlFiles = htmlFiles.filter(
			(f) => !options.registeredTools?.some((toolId) => isToolHtmlRelPath(f.relPath, toolId)),
		);
		const hubReferencedAstro = collectReferencedAstroFiles(hubCoreHtmlFiles, fileByRelPath);

		for (const toolId of options.registeredTools) {
			const thisToolHtml = htmlFiles.filter((f) => isToolHtmlRelPath(f.relPath, toolId));
			if (thisToolHtml.length === 0) continue;

			for (const f of thisToolHtml) {
				toolHtmlRelPaths.add(f.relPath);
			}

			const toolReferencedAstro = collectReferencedAstroFiles(thisToolHtml, fileByRelPath);
			const toolAssetFiles: ScannedFile[] = [];

			for (const relPath of [...toolReferencedAstro].sort()) {
				const file = fileByRelPath.get(relPath);
				if (!file) continue;
				toolAssetFiles.push(file);
				if (!hubReferencedAstro.has(relPath)) {
					toolOnlyAssetRelPaths.add(relPath);
				}
			}

			const toolRoutes = thisToolHtml
				.map((f) => htmlRelPathToRoute(f.relPath, ''))
				.filter((r): r is string => r !== null)
				.sort();

			const toolAssets: ArcadeManifestAsset[] = toolAssetFiles.map((f) => ({
				url: `/${f.relPath}`.replace(/\/+/g, '/'),
				bytes: f.bytes,
			}));

			const toolManifest: ArcadeManifest = {
				appId: toolId,
				gameId: toolId,
				kind: 'tool',
				base: `/tools/${toolId}`,
				appVersion,
				version: computeContentVersion([...thisToolHtml, ...toolAssetFiles]),
				totalBytes:
					thisToolHtml.reduce((sum, f) => sum + f.bytes, 0) +
					toolAssetFiles.reduce((sum, f) => sum + f.bytes, 0),
				routes: toolRoutes,
				assets: toolAssets,
			};

			toolManifests[toolId] = toolManifest;

			const toolManifestPath = join(distDir, 'tools', toolId, 'arcade-manifest.json');
			mkdirSync(dirname(toolManifestPath), { recursive: true });
			writeFileSync(toolManifestPath, `${JSON.stringify(toolManifest, null, 2)}\n`, 'utf8');
		}
	}

	const mainHtmlFiles = htmlFiles.filter((f) => !toolHtmlRelPaths.has(f.relPath));
	const routes = mainHtmlFiles
		.map((f) => htmlRelPathToRoute(f.relPath, cleanBase))
		.filter((r): r is string => r !== null)
		.sort();

	const sharedFiles: ScannedFile[] = [];
	const mainAssetFiles: ScannedFile[] = [];

	for (const file of nonHtmlFiles) {
		if (isHub && isSharedRootAsset(file.relPath)) {
			sharedFiles.push(file);
			continue;
		}
		if (isHub && toolOnlyAssetRelPaths.has(file.relPath)) {
			continue;
		}
		mainAssetFiles.push(file);
	}

	const assets: ArcadeManifestAsset[] = mainAssetFiles
		.sort((a, b) => a.relPath.localeCompare(b.relPath))
		.map((f) => ({
			url: `${cleanBase}/${f.relPath}`.replace(/\/+/g, '/'),
			bytes: f.bytes,
		}));

	const totalBytes =
		mainHtmlFiles.reduce((sum, f) => sum + f.bytes, 0) + mainAssetFiles.reduce((sum, f) => sum + f.bytes, 0);

	const mainManifest: ArcadeManifest = {
		appId,
		gameId: appId,
		kind: isHub ? 'hub' : 'game',
		base: cleanBase || '/',
		appVersion,
		version: computeContentVersion([...mainHtmlFiles, ...mainAssetFiles]),
		totalBytes,
		routes,
		assets,
	};

	if (isHub) {
		mainManifest.sharedVersion = computeContentVersion(sharedFiles);
		mainManifest.sharedAssets = sharedFiles
			.sort((a, b) => a.relPath.localeCompare(b.relPath))
			.map((f) => ({
				url: `/${f.relPath}`.replace(/\/+/g, '/'),
				bytes: f.bytes,
			}));
		if (options.registeredGames) {
			mainManifest.registeredGames = [...options.registeredGames];
		}
		if (options.registeredTools) {
			mainManifest.registeredTools = [...options.registeredTools];
		}
	}

	writeFileSync(join(distDir, 'arcade-manifest.json'), `${JSON.stringify(mainManifest, null, 2)}\n`, 'utf8');

	return { mainManifest, toolManifests };
}

export function astroIntegrationArcadeManifest(options: ArcadeManifestIntegrationOptions = {}): AstroIntegration {
	let resolvedBase = options.base;

	return {
		name: 'astro-integration-arcade-manifest',
		hooks: {
			'astro:config:done': ({ config }) => {
				if (!resolvedBase && config.base) {
					resolvedBase = config.base;
				}
			},
			'astro:build:done': ({ dir }) => {
				const distDir = fileURLToPath(dir);
				generateManifestsForDistDir(distDir, {
					...options,
					base: resolvedBase ?? '/',
				});
			},
		},
	};
}
