import type { SupportedLanguageCode } from '@arcade/lib-i18n/types/i18n.types';
import type { ReactNode } from 'react';

export interface CardDeckProps {
	/** Active UI language code. */
	lang: SupportedLanguageCode;
	/** Optional server-rendered rules markdown injected via Astro slot="rulesContent". */
	rulesContent?: ReactNode;
	/** Back navigation target for standalone GameHeader (defaults to `/${lang}/tools`). */
	backHref?: string;
	/**
	 * When true (default), renders inside `@arcade/lib-ui`'s `GameLayout` + `GameHeader`.
	 * Set to false when embedded inside a Hub page that already provides `SiteHeader`, `Breadcrumb`, and `Hero`.
	 */
	useGameShell?: boolean;
	/** Optional CSS class hook. */
	className?: string;
}
