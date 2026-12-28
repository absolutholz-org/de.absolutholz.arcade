// Root Service Worker for absolutholz Arcade Monorepo
// 3-Tier Cache Topology:
//   Tier 1: arcade-shared-v<hash>          (/themes/*.css, favicons, site.webmanifest)
//   Tier 2: arcade-hub-v<hash>             (Hub static pages & /_astro/* bundles)
//   Tier 3: arcade-game-<id>-v<hash>       (Independent per-game static pages & /<id>/_astro/* bundles)
//           arcade-tool-<id>-v<hash>       (Independent per-tool static pages & referenced /_astro/* bundles)

const SHARED_CACHE_PREFIX = 'arcade-shared-v';
const HUB_CACHE_PREFIX = 'arcade-hub-v';
const GAME_CACHE_PREFIX = 'arcade-game-';
const TOOL_CACHE_PREFIX = 'arcade-tool-';
const LEGACY_CACHE_PREFIXES = ['arcade-core-', 'arcade-themes-'];

const SUPPORTED_LOCALES = ['en', 'de', 'fr', 'pt'];
const DEFAULT_LOCALE = 'en';
const HUB_MANIFEST_URL = '/arcade-manifest.json';

const NAVIGATION_TIMEOUT_MS = 2000;
const MANIFEST_TIMEOUT_MS = 4000;
const UPDATE_CHECK_THROTTLE_MS = 3 * 60 * 1000; // 3 minutes per app
const FETCH_CONCURRENCY = 6;

/** @type {Map<string, number>} */
const lastUpdateCheckAt = new Map();
/** @type {Map<string, Promise<{ checked: boolean; updated: boolean; version?: string }>>} */
const inFlightUpdates = new Map();
/** @type {{ games: Set<string>; tools: Set<string> } | null} */
let cachedRegistry = null;

// ---------------------------------------------------------------------------
// Helpers: Locale, Cache Naming, Timeouts, Concurrency
// ---------------------------------------------------------------------------

function extractLocale(pathname) {
	const segments = pathname.split('/').filter(Boolean);
	for (const segment of segments) {
		if (SUPPORTED_LOCALES.includes(segment)) {
			return segment;
		}
	}
	return DEFAULT_LOCALE;
}

function getAppCachePrefix(kind, appId) {
	return `${kind === 'tool' ? TOOL_CACHE_PREFIX : GAME_CACHE_PREFIX}${appId}-v`;
}

function getAppManifestUrl(kind, appId) {
	return kind === 'tool' ? `/tools/${appId}/arcade-manifest.json` : `/${appId}/arcade-manifest.json`;
}

function extractVersionFromCacheName(cacheName, prefix) {
	return cacheName.startsWith(prefix) ? cacheName.slice(prefix.length) : null;
}

async function findActiveCacheName(prefix) {
	const keys = await caches.keys();
	return keys.find((k) => k.startsWith(prefix)) || null;
}

async function deleteOldCaches(prefix, keepCacheName) {
	const keys = await caches.keys();
	const stale = keys.filter((k) => k.startsWith(prefix) && k !== keepCacheName);
	await Promise.all(stale.map((k) => caches.delete(k)));
}

function isOfflineNow() {
	return typeof self.navigator !== 'undefined' && self.navigator.onLine === false;
}

async function fetchWithTimeout(resource, timeoutMs = NAVIGATION_TIMEOUT_MS, init = {}) {
	if (isOfflineNow()) {
		throw new Error('Offline');
	}
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);
	try {
		return await fetch(resource, { ...init, signal: controller.signal });
	} finally {
		clearTimeout(timer);
	}
}

async function runWithConcurrency(items, limit, worker) {
	let index = 0;
	const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
		while (index < items.length) {
			const current = items[index++];
			await worker(current);
		}
	});
	await Promise.all(runners);
}

async function broadcastToClients(message) {
	const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: false });
	for (const client of windowClients) {
		client.postMessage(message);
	}
}

// ---------------------------------------------------------------------------
// Registry Resolution (Driven by Hub's /arcade-manifest.json)
// ---------------------------------------------------------------------------

function updateRegistryFromHubManifest(manifest) {
	if (!manifest || typeof manifest !== 'object') return;
	const games = Array.isArray(manifest.registeredGames) ? manifest.registeredGames : [];
	const tools = Array.isArray(manifest.registeredTools) ? manifest.registeredTools : [];
	if (games.length > 0 || tools.length > 0) {
		cachedRegistry = {
			games: new Set(games),
			tools: new Set(tools),
		};
	}
}

async function loadRegistry() {
	if (cachedRegistry) return cachedRegistry;

	const hubCacheName = await findActiveCacheName(HUB_CACHE_PREFIX);
	if (hubCacheName) {
		const hubCache = await caches.open(hubCacheName);
		const manifestRes = await hubCache.match(HUB_MANIFEST_URL);
		if (manifestRes) {
			try {
				const manifest = await manifestRes.json();
				updateRegistryFromHubManifest(manifest);
				if (cachedRegistry) return cachedRegistry;
			} catch {
				// Ignore corrupted manifest cache entry
			}
		}
	}

	return { games: new Set(), tools: new Set() };
}

function resolveAppFromPath(pathname, registry) {
	const segments = pathname.split('/').filter(Boolean);
	if (segments.length === 0) return null;

	// Tool routes: /<lang>/tools/<toolId>/... or /tools/<toolId>/...
	if (segments[0] === 'tools' && segments.length >= 2 && registry.tools.has(segments[1])) {
		const appId = segments[1];
		return {
			kind: 'tool',
			appId,
			manifestUrl: getAppManifestUrl('tool', appId),
			cachePrefix: getAppCachePrefix('tool', appId),
		};
	}
	if (
		SUPPORTED_LOCALES.includes(segments[0]) &&
		segments[1] === 'tools' &&
		segments.length >= 3 &&
		registry.tools.has(segments[2])
	) {
		const appId = segments[2];
		return {
			kind: 'tool',
			appId,
			manifestUrl: getAppManifestUrl('tool', appId),
			cachePrefix: getAppCachePrefix('tool', appId),
		};
	}

	// Game routes: /<gameId>/...
	if (registry.games.has(segments[0])) {
		const appId = segments[0];
		return {
			kind: 'game',
			appId,
			manifestUrl: getAppManifestUrl('game', appId),
			cachePrefix: getAppCachePrefix('game', appId),
		};
	}

	return null;
}

function isSharedRootRequest(pathname) {
	if (pathname.startsWith('/themes/') && pathname.endsWith('.css')) return true;
	return (
		pathname === '/site.webmanifest' ||
		pathname === '/favicon.ico' ||
		pathname === '/favicon.svg' ||
		pathname === '/favicon-96x96.png' ||
		pathname === '/apple-touch-icon.png' ||
		pathname === '/web-app-manifest-192x192.png' ||
		pathname === '/web-app-manifest-512x512.png'
	);
}

// ---------------------------------------------------------------------------
// Atomic Manifest-Driven Install & Update
// ---------------------------------------------------------------------------

async function cacheUrlsAtomically(cache, routes, assets, manifestUrl, manifestObj) {
	const routeSet = new Set(routes || []);
	const assetUrls = (assets || []).map((a) => (typeof a === 'string' ? a : a.url));
	const criticalAssetSet = new Set(
		assetUrls.filter((u) => u.includes('/_astro/') && (u.endsWith('.css') || u.endsWith('.js'))),
	);

	const allUrls = Array.from(new Set([...routeSet, ...assetUrls]));
	let cachedRoutes = 0;
	let cachedAssets = 0;
	let failedCount = 0;
	let criticalFailures = 0;

	await runWithConcurrency(allUrls, FETCH_CONCURRENCY, async (url) => {
		const isRoute = routeSet.has(url);
		const isCritical = criticalAssetSet.has(url);
		try {
			const res = await fetch(url, { cache: isRoute ? 'no-cache' : 'default' });
			// Reject non-OK responses and redirected HTML navigation responses (e.g. 302)
			if (!res.ok || (isRoute && res.redirected)) {
				failedCount += 1;
				if (isCritical) criticalFailures += 1;
				console.warn(`[SW] Failed to cache ${url}: HTTP ${res.status}${res.redirected ? ' (redirected)' : ''}`);
				return;
			}

			if (isRoute) {
				await cache.put(url, res.clone());
				const altUrl = url.endsWith('/') ? url.slice(0, -1) : `${url}/`;
				if (altUrl && altUrl !== url) {
					await cache.put(altUrl, res);
				}
				cachedRoutes += 1;
			} else {
				await cache.put(url, res);
				cachedAssets += 1;
			}
		} catch (err) {
			failedCount += 1;
			if (isCritical) criticalFailures += 1;
			console.warn(`[SW] Error fetching ${url} for cache:`, err);
		}
	});

	if (manifestUrl && manifestObj) {
		await cache.put(
			manifestUrl,
			new Response(JSON.stringify(manifestObj), {
				headers: { 'Content-Type': 'application/json; charset=utf-8' },
			}),
		);
	}

	const expectedRoutes = routeSet.size;
	const routesOk = expectedRoutes === 0 || cachedRoutes > 0;
	const ok = criticalFailures === 0 && routesOk;

	return {
		ok,
		cachedItems: cachedRoutes + cachedAssets,
		failedItems: failedCount,
		criticalFailures,
	};
}

async function syncHubAndShared({ notifyOnUpdate = false } = {}) {
	const manifestRes = await fetchWithTimeout(HUB_MANIFEST_URL, MANIFEST_TIMEOUT_MS, { cache: 'no-store' });
	if (!manifestRes.ok) {
		throw new Error(`Hub manifest fetch failed: ${manifestRes.status}`);
	}
	const manifest = await manifestRes.json();
	updateRegistryFromHubManifest(manifest);

	let hubUpdated = false;
	let sharedUpdated = false;

	// 1. Sync Tier 1: Shared Root Assets
	if (manifest.sharedVersion && Array.isArray(manifest.sharedAssets)) {
		const targetSharedCache = `${SHARED_CACHE_PREFIX}${manifest.sharedVersion}`;
		const activeShared = await findActiveCacheName(SHARED_CACHE_PREFIX);
		if (activeShared !== targetSharedCache) {
			const sharedCache = await caches.open(targetSharedCache);
			const result = await cacheUrlsAtomically(sharedCache, [], manifest.sharedAssets, null, null);
			if (result.ok) {
				await deleteOldCaches(SHARED_CACHE_PREFIX, targetSharedCache);
				sharedUpdated = Boolean(activeShared);
			} else {
				await caches.delete(targetSharedCache);
			}
		}
	}

	// 2. Sync Tier 2: Hub Core Shell & Bundles
	if (manifest.version) {
		const targetHubCache = `${HUB_CACHE_PREFIX}${manifest.version}`;
		const activeHub = await findActiveCacheName(HUB_CACHE_PREFIX);
		if (activeHub !== targetHubCache) {
			const hubCache = await caches.open(targetHubCache);
			const result = await cacheUrlsAtomically(
				hubCache,
				manifest.routes || [],
				manifest.assets || [],
				HUB_MANIFEST_URL,
				manifest,
			);
			if (result.ok) {
				await deleteOldCaches(HUB_CACHE_PREFIX, targetHubCache);
				hubUpdated = Boolean(activeHub);
			} else {
				await caches.delete(targetHubCache);
			}
		}
	}

	const updated = hubUpdated || sharedUpdated;
	if (updated && notifyOnUpdate) {
		await broadcastToClients({
			type: 'APP_UPDATED',
			appId: 'hub',
			kind: 'hub',
			version: manifest.version,
		});
	}

	return { checked: true, updated, version: manifest.version };
}

async function installOrUpdateApp({ kind, appId, manifestUrl, forceInstall = true, notifyOnUpdate = false }) {
	const resolvedManifestUrl = manifestUrl || getAppManifestUrl(kind, appId);
	const cachePrefix = getAppCachePrefix(kind, appId);
	const activeCache = await findActiveCacheName(cachePrefix);

	if (!forceInstall && !activeCache) {
		return { success: true, checked: false, updated: false };
	}

	const manifestRes = await fetchWithTimeout(resolvedManifestUrl, MANIFEST_TIMEOUT_MS, { cache: 'no-store' });
	if (!manifestRes.ok) {
		throw new Error(`Manifest fetch failed for ${appId}: HTTP ${manifestRes.status}`);
	}
	const manifest = await manifestRes.json();
	const targetVersion = String(manifest.version || '1');
	const targetCacheName = `${cachePrefix}${targetVersion}`;

	if (activeCache === targetCacheName) {
		return {
			success: true,
			checked: true,
			updated: false,
			version: targetVersion,
			cachedItems: 0,
			failedItems: 0,
		};
	}

	const stagingCache = await caches.open(targetCacheName);
	const result = await cacheUrlsAtomically(
		stagingCache,
		manifest.routes || [],
		manifest.assets || [],
		resolvedManifestUrl,
		manifest,
	);

	if (!result.ok) {
		// Roll back incomplete staging cache; keep previous working version intact
		await caches.delete(targetCacheName);
		return {
			success: false,
			checked: true,
			updated: false,
			version: activeCache ? extractVersionFromCacheName(activeCache, cachePrefix) : undefined,
			cachedItems: result.cachedItems,
			failedItems: result.failedItems,
			error: `Integrity check failed (${result.criticalFailures} critical asset errors)`,
		};
	}

	await deleteOldCaches(cachePrefix, targetCacheName);

	const wasPreviouslyInstalled = Boolean(activeCache);
	if (wasPreviouslyInstalled && notifyOnUpdate) {
		await broadcastToClients({
			type: 'APP_UPDATED',
			appId,
			kind,
			version: targetVersion,
		});
	}

	return {
		success: true,
		checked: true,
		updated: wasPreviouslyInstalled,
		version: targetVersion,
		cachedItems: result.cachedItems,
		failedItems: result.failedItems,
	};
}

function scheduleBackgroundUpdate(key, updaterFn) {
	if (isOfflineNow()) return Promise.resolve({ checked: false, updated: false });

	const now = Date.now();
	const lastCheck = lastUpdateCheckAt.get(key) || 0;
	if (now - lastCheck < UPDATE_CHECK_THROTTLE_MS) {
		return Promise.resolve({ checked: false, updated: false });
	}

	const existing = inFlightUpdates.get(key);
	if (existing) return existing;

	lastUpdateCheckAt.set(key, now);
	const promise = updaterFn()
		.catch((err) => {
			// Allow retry sooner if network check failed
			lastUpdateCheckAt.delete(key);
			console.warn(`[SW] Background update check failed for ${key}:`, err);
			return { checked: false, updated: false };
		})
		.finally(() => {
			inFlightUpdates.delete(key);
		});

	inFlightUpdates.set(key, promise);
	return promise;
}

// ---------------------------------------------------------------------------
// Cache Lookup Helpers
// ---------------------------------------------------------------------------

async function matchRouteInCache(cache, request, pathname) {
	const direct = await cache.match(request, { ignoreSearch: true });
	if (direct && !direct.redirected) return direct;

	const altPath = pathname.endsWith('/') ? pathname.slice(0, -1) : `${pathname}/`;
	if (altPath) {
		const alt = await cache.match(altPath, { ignoreSearch: true });
		if (alt && !alt.redirected) return alt;
	}
	return null;
}

async function serveOfflineFallbackPage(lang, missingAppId) {
	const hubCacheName = await findActiveCacheName(HUB_CACHE_PREFIX);
	if (hubCacheName) {
		const hubCache = await caches.open(hubCacheName);
		const offlinePage =
			(await hubCache.match(`/${lang}/offline/`, { ignoreSearch: true })) ||
			(await hubCache.match(`/${lang}/offline`, { ignoreSearch: true })) ||
			(await hubCache.match('/en/offline/', { ignoreSearch: true })) ||
			(await hubCache.match('/en/offline', { ignoreSearch: true }));
		if (offlinePage && !offlinePage.redirected) {
			return offlinePage;
		}
	}

	if (missingAppId) {
		return Response.redirect(`/${lang}/offline/?missing=${encodeURIComponent(missingAppId)}`, 302);
	}
	return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

// ---------------------------------------------------------------------------
// Lifecycle Events: install & activate
// ---------------------------------------------------------------------------

self.addEventListener('install', (event) => {
	self.skipWaiting();
	event.waitUntil(
		syncHubAndShared({ notifyOnUpdate: false }).catch((err) => {
			console.warn('[SW] Initial Hub/Shared precache failed:', err);
		}),
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		Promise.all([
			self.clients.claim(),
			caches.keys().then((keys) => {
				const legacy = keys.filter((k) => LEGACY_CACHE_PREFIXES.some((prefix) => k.startsWith(prefix)));
				return Promise.all(legacy.map((k) => caches.delete(k)));
			}),
			loadRegistry(),
		]),
	);
});

// ---------------------------------------------------------------------------
// Fetch Interceptor: Offline-First + Background Updates + Fast Timeout Fallback
// ---------------------------------------------------------------------------

self.addEventListener('fetch', (event) => {
	const request = event.request;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	const pathname = url.pathname;

	// Never intercept the Service Worker script or manifest version checks
	if (pathname === '/sw.js' || pathname.endsWith('/arcade-manifest.json')) {
		return;
	}

	// 1. Tier 1: Shared Root Assets (/themes/*.css, favicons, site.webmanifest)
	if (isSharedRootRequest(pathname)) {
		event.respondWith(
			(async () => {
				const sharedCacheName = await findActiveCacheName(SHARED_CACHE_PREFIX);
				if (sharedCacheName) {
					const sharedCache = await caches.open(sharedCacheName);
					const cached = await sharedCache.match(request, { ignoreSearch: true });
					if (cached) {
						event.waitUntil(
							scheduleBackgroundUpdate('hub', () => syncHubAndShared({ notifyOnUpdate: true })),
						);
						return cached;
					}
				}

				try {
					const networkRes = await fetchWithTimeout(request, NAVIGATION_TIMEOUT_MS);
					if (networkRes.ok && sharedCacheName) {
						const sharedCache = await caches.open(sharedCacheName);
						await sharedCache.put(request, networkRes.clone());
					}
					return networkRes;
				} catch {
					return new Response('', { status: 503 });
				}
			})(),
		);
		return;
	}

	// 2. Navigation Requests (HTML pages)
	if (request.mode === 'navigate') {
		event.respondWith(
			(async () => {
				const lang = extractLocale(pathname);
				const registry = await loadRegistry();
				const app = resolveAppFromPath(pathname, registry);

				// 2a. Registered Game or Tool Route
				if (app) {
					const activeAppCacheName = await findActiveCacheName(app.cachePrefix);

					if (activeAppCacheName) {
						// Offline-First: serve immediately from this app's isolated cache partition
						const appCache = await caches.open(activeAppCacheName);
						const cached =
							(await matchRouteInCache(appCache, request, pathname)) ||
							(app.kind === 'game'
								? await matchRouteInCache(appCache, `/${app.appId}/${lang}/`, `/${app.appId}/${lang}/`)
								: await matchRouteInCache(
										appCache,
										`/${lang}/tools/${app.appId}/`,
										`/${lang}/tools/${app.appId}/`,
									));

						// Trigger background version check when online
						event.waitUntil(
							scheduleBackgroundUpdate(`${app.kind}:${app.appId}`, () =>
								installOrUpdateApp({
									kind: app.kind,
									appId: app.appId,
									manifestUrl: app.manifestUrl,
									forceInstall: false,
									notifyOnUpdate: true,
								}),
							),
						);

						if (cached) {
							return cached;
						}
					}

					// Not installed (or missing route): fast timeout network fetch -> offline fallback
					try {
						return await fetchWithTimeout(request, NAVIGATION_TIMEOUT_MS);
					} catch {
						return serveOfflineFallbackPage(lang, app.appId);
					}
				}

				// 2b. Hub Static Pages (Offline-First for instant ~0ms landing page load)
				const hubCacheName = await findActiveCacheName(HUB_CACHE_PREFIX);
				if (hubCacheName) {
					const hubCache = await caches.open(hubCacheName);

					// Root "/" resolves directly to localized landing page when offline or cached
					if (pathname === '/' || pathname === '/index.html') {
						event.waitUntil(
							scheduleBackgroundUpdate('hub', () => syncHubAndShared({ notifyOnUpdate: true })),
						);
						if (!isOfflineNow()) {
							try {
								return await fetchWithTimeout(request, NAVIGATION_TIMEOUT_MS);
							} catch {
								// Fall through to cached localized Hub landing page
							}
						}
						const localizedHome =
							(await matchRouteInCache(hubCache, `/${lang}/`, `/${lang}/`)) ||
							(await matchRouteInCache(hubCache, '/en/', '/en/'));
						if (localizedHome) return localizedHome;
					}

					const cachedHub = await matchRouteInCache(hubCache, request, pathname);
					if (cachedHub) {
						event.waitUntil(
							scheduleBackgroundUpdate('hub', () => syncHubAndShared({ notifyOnUpdate: true })),
						);
						return cachedHub;
					}
				}

				// Uncached Hub route: short timeout network fetch -> cached fallback
				try {
					const networkRes = await fetchWithTimeout(request, NAVIGATION_TIMEOUT_MS);
					if (networkRes.ok && !networkRes.redirected && hubCacheName) {
						const hubCache = await caches.open(hubCacheName);
						await hubCache.put(request, networkRes.clone());
					}
					return networkRes;
				} catch {
					if (hubCacheName) {
						const hubCache = await caches.open(hubCacheName);
						const fallbackHome =
							(await matchRouteInCache(hubCache, `/${lang}/`, `/${lang}/`)) ||
							(await matchRouteInCache(hubCache, '/en/', '/en/'));
						if (fallbackHome) return fallbackHome;
					}
					return serveOfflineFallbackPage(lang, null);
				}
			})(),
		);
		return;
	}

	// 3. Non-Navigation Sub-Resources (_astro/*.js, _astro/*.css, app images/fonts)
	event.respondWith(
		(async () => {
			const registry = await loadRegistry();
			const segments = pathname.split('/').filter(Boolean);

			// 3a. Per-Game Isolated Assets (/<gameId>/_astro/* etc.) -> strictly check that game's partition
			if (segments.length > 0 && registry.games.has(segments[0])) {
				const gameCacheName = await findActiveCacheName(getAppCachePrefix('game', segments[0]));
				if (gameCacheName) {
					const gameCache = await caches.open(gameCacheName);
					const cached = await gameCache.match(request);
					if (cached) return cached;
				}
				return fetch(request);
			}

			// 3b. Hub & Tool Assets (/_astro/*) -> check Hub partition first, then installed Tool partitions
			const hubCacheName = await findActiveCacheName(HUB_CACHE_PREFIX);
			if (hubCacheName) {
				const hubCache = await caches.open(hubCacheName);
				const cached = await hubCache.match(request);
				if (cached) return cached;
			}

			const allKeys = await caches.keys();
			const toolCaches = allKeys.filter((k) => k.startsWith(TOOL_CACHE_PREFIX));
			for (const toolCacheName of toolCaches) {
				const toolCache = await caches.open(toolCacheName);
				const cached = await toolCache.match(request);
				if (cached) return cached;
			}

			return fetch(request);
		})(),
	);
});

// ---------------------------------------------------------------------------
// Client Communication Message Bridge
// ---------------------------------------------------------------------------

self.addEventListener('message', (event) => {
	const data = event.data;
	if (!data || typeof data !== 'object') return;

	const { type } = data;
	const appId = data.appId || data.gameId;
	const kind = data.kind === 'tool' ? 'tool' : 'game';
	const manifestUrl = data.manifestUrl;
	const replyPort = event.ports?.[0];

	if (type === 'CACHE_APP' || type === 'CACHE_GAME') {
		event.waitUntil(
			(async () => {
				try {
					const result = await installOrUpdateApp({
						kind,
						appId,
						manifestUrl,
						forceInstall: true,
						notifyOnUpdate: false,
					});
					replyPort?.postMessage({
						...result,
						appId,
						gameId: appId,
						kind,
					});
				} catch (err) {
					replyPort?.postMessage({
						success: false,
						appId,
						gameId: appId,
						kind,
						error: err instanceof Error ? err.message : String(err),
					});
				}
			})(),
		);
	} else if (type === 'EVICT_APP' || type === 'EVICT_GAME') {
		event.waitUntil(
			(async () => {
				try {
					const prefix = getAppCachePrefix(kind, appId);
					const allCaches = await caches.keys();
					const matching = allCaches.filter((c) => c.startsWith(prefix));
					await Promise.all(matching.map((c) => caches.delete(c)));
					lastUpdateCheckAt.delete(`${kind}:${appId}`);
					replyPort?.postMessage({ success: true, appId, gameId: appId, kind });
				} catch (err) {
					replyPort?.postMessage({
						success: false,
						appId,
						gameId: appId,
						kind,
						error: err instanceof Error ? err.message : String(err),
					});
				}
			})(),
		);
	} else if (type === 'GET_APP_STATUS' || type === 'GET_GAME_STATUS') {
		event.waitUntil(
			(async () => {
				const prefix = getAppCachePrefix(kind, appId);
				const active = await findActiveCacheName(prefix);
				replyPort?.postMessage({
					installed: Boolean(active),
					version: active ? extractVersionFromCacheName(active, prefix) : null,
					appId,
					gameId: appId,
					kind,
				});
			})(),
		);
	} else if (type === 'CHECK_APP_UPDATE' || type === 'CHECK_GAME_UPDATE') {
		event.waitUntil(
			(async () => {
				if (appId === 'hub' || data.kind === 'hub') {
					const result = await scheduleBackgroundUpdate('hub', () =>
						syncHubAndShared({ notifyOnUpdate: true }),
					);
					replyPort?.postMessage({ ...result, appId: 'hub', kind: 'hub' });
					return;
				}
				const result = await scheduleBackgroundUpdate(`${kind}:${appId}`, () =>
					installOrUpdateApp({
						kind,
						appId,
						manifestUrl,
						forceInstall: false,
						notifyOnUpdate: true,
					}),
				);
				replyPort?.postMessage({ ...result, appId, gameId: appId, kind });
			})(),
		);
	}
});
