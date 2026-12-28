import {
	checkForAppUpdate,
	fetchGameManifest,
	formatBytes as formatBytesFromBridge,
	type GameManifestData,
	getInstalledAppVersion,
	installGame as installGameViaBridge,
	type OfflineAppKind,
	uninstallGame as uninstallGameViaBridge,
} from '@arcade/lib-storage/pwa/offlineBridge';
import { useCallback, useEffect, useState } from 'react';

export type OfflineGameStatus = 'idle' | 'checking' | 'installed' | 'downloading' | 'error';

export type { GameManifestData, OfflineAppKind };

export interface UseOfflineGameResult {
	status: OfflineGameStatus;
	manifest: GameManifestData | null;
	installedVersion: string | null;
	totalBytes: number;
	error: string | null;
	installGame: () => Promise<boolean>;
	uninstallGame: () => Promise<boolean>;
	checkStatus: () => Promise<void>;
	checkForUpdate: () => Promise<boolean>;
}

export const formatBytes = formatBytesFromBridge;

export function useOfflineGame(gameId: string, kind: OfflineAppKind = 'game'): UseOfflineGameResult {
	const [status, setStatus] = useState<OfflineGameStatus>('idle');
	const [manifest, setManifest] = useState<GameManifestData | null>(null);
	const [installedVersion, setInstalledVersion] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const isSupported = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'caches' in window;

	const checkStatus = useCallback(async () => {
		if (!isSupported || !gameId) {
			setStatus('idle');
			setInstalledVersion(null);
			return;
		}

		setError(null);

		try {
			// 1. Instant local CacheStorage lookup (0ms, zero network dependency)
			const currentVersion = await getInstalledAppVersion(gameId, kind);
			setInstalledVersion(currentVersion);
			setStatus(currentVersion ? 'installed' : 'idle');

			// 2. Non-blocking manifest lookup (short timeout, falls back to cached manifest offline)
			const resolvedManifest = await fetchGameManifest(gameId, kind);
			if (resolvedManifest) {
				setManifest(resolvedManifest);
			}

			// 3. If installed & online, trigger throttled background version update check
			if (currentVersion && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
				const updateResult = await checkForAppUpdate(gameId, kind);
				if (updateResult.updated && updateResult.version) {
					setInstalledVersion(updateResult.version);
				}
			}
		} catch (err) {
			setStatus('error');
			setError(err instanceof Error ? err.message : 'Unknown status check error');
		}
	}, [gameId, kind, isSupported]);

	useEffect(() => {
		void checkStatus();
	}, [checkStatus]);

	const installGame = useCallback(async (): Promise<boolean> => {
		if (!isSupported || !gameId) {
			setError('Service Worker not supported in this browser');
			setStatus('error');
			return false;
		}

		setStatus('downloading');
		setError(null);

		try {
			const ok = await installGameViaBridge(gameId, kind);
			if (ok) {
				const version = await getInstalledAppVersion(gameId, kind);
				setInstalledVersion(version);
				setStatus('installed');
				return true;
			}
			setStatus('error');
			setError('Installation failed');
			return false;
		} catch (err) {
			setStatus('error');
			setError(err instanceof Error ? err.message : 'Failed to install app');
			return false;
		}
	}, [gameId, kind, isSupported]);

	const uninstallGame = useCallback(async (): Promise<boolean> => {
		if (!isSupported || !gameId) return false;

		setStatus('checking');
		setError(null);

		try {
			await uninstallGameViaBridge(gameId, kind);
			setInstalledVersion(null);
			setStatus('idle');
			return true;
		} catch (err) {
			setStatus('error');
			setError(err instanceof Error ? err.message : 'Failed to uninstall app');
			return false;
		}
	}, [gameId, kind, isSupported]);

	const checkForUpdate = useCallback(async (): Promise<boolean> => {
		if (!isSupported || !gameId) return false;
		const result = await checkForAppUpdate(gameId, kind);
		if (result.updated && result.version) {
			setInstalledVersion(result.version);
		}
		return result.updated;
	}, [gameId, kind, isSupported]);

	return {
		status,
		manifest,
		installedVersion,
		totalBytes: manifest?.totalBytes || 0,
		error,
		installGame,
		uninstallGame,
		checkStatus,
		checkForUpdate,
	};
}
