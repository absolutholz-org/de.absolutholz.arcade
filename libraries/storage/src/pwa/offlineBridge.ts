export type OfflineAppKind = 'game' | 'tool';

export interface GameManifestData {
	appId?: string;
	gameId: string;
	kind?: 'hub' | OfflineAppKind;
	base: string;
	appVersion?: string;
	version: string;
	totalBytes: number;
	routes: string[];
	assets: Array<{ url: string; bytes: number }>;
}

export interface AppUpdatedEvent {
	appId: string;
	kind: 'hub' | OfflineAppKind;
	version: string;
}

export interface UpdateCheckResult {
	checked: boolean;
	updated: boolean;
	version?: string;
}

const MANIFEST_FETCH_TIMEOUT_MS = 2000;

export function getAppCachePrefix(appId: string, kind: OfflineAppKind = 'game'): string {
	return `${kind === 'tool' ? 'arcade-tool-' : 'arcade-game-'}${appId}-v`;
}

export function getAppManifestUrl(appId: string, kind: OfflineAppKind = 'game'): string {
	return kind === 'tool' ? `/tools/${appId}/arcade-manifest.json` : `/${appId}/arcade-manifest.json`;
}

export function formatBytes(bytes: number): string {
	if (bytes === 0) return '0 B';
	const k = 1024;
	const sizes = ['B', 'KB', 'MB', 'GB'];
	const i = Math.floor(Math.log(bytes) / Math.log(k));
	return `${Number.parseFloat((bytes / k ** i).toFixed(1))} ${sizes[i]}`;
}

export async function getInstalledAppVersion(appId: string, kind: OfflineAppKind = 'game'): Promise<string | null> {
	if (typeof window === 'undefined' || !('caches' in window) || !appId) return null;
	try {
		const prefix = getAppCachePrefix(appId, kind);
		const keys = await window.caches.keys();
		const match = keys.find((k) => k.startsWith(prefix));
		return match ? match.slice(prefix.length) : null;
	} catch {
		return null;
	}
}

export async function checkGameInstalled(gameId: string, kind: OfflineAppKind = 'game'): Promise<boolean> {
	const version = await getInstalledAppVersion(gameId, kind);
	return version !== null;
}

export async function fetchGameManifest(
	gameId: string,
	kind: OfflineAppKind = 'game',
	timeoutMs = MANIFEST_FETCH_TIMEOUT_MS,
): Promise<GameManifestData | null> {
	if (typeof window === 'undefined' || !gameId) return null;
	const manifestUrl = getAppManifestUrl(gameId, kind);

	// Fast-path: if offline, read manifest from CacheStorage if installed
	if (typeof navigator !== 'undefined' && navigator.onLine === false) {
		if ('caches' in window) {
			try {
				const cached = await window.caches.match(manifestUrl);
				if (cached?.ok) return (await cached.json()) as GameManifestData;
			} catch {
				// Ignore
			}
		}
		return null;
	}

	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);
	try {
		const res = await fetch(manifestUrl, { cache: 'no-store', signal: controller.signal });
		if (res.ok) return (await res.json()) as GameManifestData;
	} catch {
		// Offline or timed out -> fall back to cached manifest if available
		if ('caches' in window) {
			try {
				const cached = await window.caches.match(manifestUrl);
				if (cached?.ok) return (await cached.json()) as GameManifestData;
			} catch {
				// Ignore
			}
		}
	} finally {
		clearTimeout(timer);
	}
	return null;
}

async function getActiveServiceWorker(): Promise<ServiceWorker | null> {
	if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
	try {
		if (navigator.serviceWorker.controller) {
			return navigator.serviceWorker.controller;
		}
		const reg = await navigator.serviceWorker.ready;
		return reg.active;
	} catch {
		return null;
	}
}

export async function installGame(gameId: string, kind: OfflineAppKind = 'game'): Promise<boolean> {
	const sw = await getActiveServiceWorker();
	if (!sw) return false;
	try {
		const manifestUrl = getAppManifestUrl(gameId, kind);
		return await new Promise<boolean>((resolve) => {
			const channel = new MessageChannel();
			channel.port1.onmessage = (event) => {
				resolve(Boolean(event.data?.success));
			};
			sw.postMessage({ type: 'CACHE_APP', appId: gameId, gameId, kind, manifestUrl }, [channel.port2]);
		});
	} catch {
		return false;
	}
}

export async function uninstallGame(gameId: string, kind: OfflineAppKind = 'game'): Promise<boolean> {
	if (typeof window === 'undefined') return false;
	try {
		const sw = await getActiveServiceWorker();
		if (sw) {
			return await new Promise<boolean>((resolve) => {
				const channel = new MessageChannel();
				channel.port1.onmessage = (event) => {
					resolve(event.data?.success ?? true);
				};
				sw.postMessage({ type: 'EVICT_APP', appId: gameId, gameId, kind }, [channel.port2]);
			});
		}
		if ('caches' in window) {
			const prefix = getAppCachePrefix(gameId, kind);
			const keys = await window.caches.keys();
			const targets = keys.filter((k) => k.startsWith(prefix));
			await Promise.all(targets.map((k) => window.caches.delete(k)));
			return true;
		}
	} catch {
		// ignore
	}
	return false;
}

export async function checkForAppUpdate(
	appId: string,
	kind: 'hub' | OfflineAppKind = 'game',
): Promise<UpdateCheckResult> {
	if (typeof navigator !== 'undefined' && navigator.onLine === false) {
		return { checked: false, updated: false };
	}
	const sw = await getActiveServiceWorker();
	if (!sw) return { checked: false, updated: false };

	try {
		const manifestUrl = kind === 'hub' ? '/arcade-manifest.json' : getAppManifestUrl(appId, kind);
		return await new Promise<UpdateCheckResult>((resolve) => {
			const channel = new MessageChannel();
			const timer = setTimeout(() => resolve({ checked: false, updated: false }), 15000);
			channel.port1.onmessage = (event) => {
				clearTimeout(timer);
				resolve({
					checked: Boolean(event.data?.checked),
					updated: Boolean(event.data?.updated),
					version: event.data?.version,
				});
			};
			sw.postMessage({ type: 'CHECK_APP_UPDATE', appId, gameId: appId, kind, manifestUrl }, [channel.port2]);
		});
	} catch {
		return { checked: false, updated: false };
	}
}

export function subscribeToAppUpdated(listener: (event: AppUpdatedEvent) => void): () => void {
	if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
		return () => {};
	}

	const handler = (event: MessageEvent) => {
		const data = event.data;
		if (!data || typeof data !== 'object' || data.type !== 'APP_UPDATED') return;
		if (typeof data.appId !== 'string' || typeof data.version !== 'string') return;
		const kind = data.kind === 'tool' || data.kind === 'hub' ? data.kind : 'game';
		listener({
			appId: data.appId,
			kind,
			version: data.version,
		});
	};

	navigator.serviceWorker.addEventListener('message', handler);
	return () => {
		navigator.serviceWorker.removeEventListener('message', handler);
	};
}
