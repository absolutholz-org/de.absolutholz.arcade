import { useI18n } from '@arcade/lib-i18n/hooks/useI18n';
import { I18nProvider } from '@arcade/lib-i18n/provider/I18nProvider';
import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import { checkForAppUpdate, subscribeToAppUpdated } from '@arcade/lib-storage/pwa/offlineBridge';
import { useEffect, useRef } from 'react';
import { toast } from '../Toast';

export interface OfflineUpdateListenerProps {
	lang?: SupportedLanguageCode;
	appId?: string;
	kind?: 'hub' | 'game' | 'tool';
}

function OfflineUpdateListenerContent({ appId = 'hub', kind = 'hub' }: Omit<OfflineUpdateListenerProps, 'lang'>) {
	const { t } = useI18n('common');
	const notifiedVersionsRef = useRef<Set<string>>(new Set());

	useEffect(() => {
		const unsubscribe = subscribeToAppUpdated((detail) => {
			// Only prompt if the updated app matches the currently viewed app or is the shared Hub
			const isRelevant = detail.appId === appId || detail.kind === 'hub';
			if (!isRelevant) return;

			const dedupeKey = `${detail.kind}:${detail.appId}:${detail.version}`;
			if (notifiedVersionsRef.current.has(dedupeKey)) return;
			notifiedVersionsRef.current.add(dedupeKey);

			toast.info(t('offline.updateReadyMessage'), {
				id: `offline-update-${detail.kind}-${detail.appId}`,
				title: t('offline.updateReadyTitle'),
				duration: 10000,
				action: {
					label: t('offline.reloadAction'),
					onClick: () => {
						if (typeof window !== 'undefined') {
							window.location.reload();
						}
					},
					ariaLabel: `${t('offline.reloadAction')} - ${t('offline.updateReadyTitle')}`,
				},
			});
		});

		// Trigger a throttled background update check for the current app when online
		void checkForAppUpdate(appId, kind);

		return unsubscribe;
	}, [appId, kind, t]);

	return null;
}

/**
 * Global background listener that receives Service Worker `APP_UPDATED` broadcasts
 * and surfaces a non-blocking Toast with a Reload action.
 */
export function OfflineUpdateListener({ lang, appId, kind }: OfflineUpdateListenerProps = {}) {
	if (lang) {
		return (
			<I18nProvider language={lang}>
				<OfflineUpdateListenerContent appId={appId} kind={kind} />
			</I18nProvider>
		);
	}
	return <OfflineUpdateListenerContent appId={appId} kind={kind} />;
}
