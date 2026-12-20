import { css } from '@linaria/core';
import { typographyCssTokensCompact, typographyCssTokensExpanded } from '../components/Text/_Text.constants';
import { generateFontShorthand } from '../components/Text/_Text.functions';
import { patternCssTokens } from './patterns';
import { radiusCssTokens } from './radius/radius.constants';
import { reset } from './reset/reset.css';
import { spacingCssTokensCompact, spacingCssTokensExpanded } from './spacing';
import { getThemeMapping } from './theme/theme.utils';
import { themesetBaseCss } from './theme/themeset-base.css';

/**
 * Global zero-runtime CSS block compiled via Linaria.
 * Injects Tier 1 themeset tokens, typography tokens, spacing tokens,
 * and Tier 2 functional bindings directly into :root.
 */
export const globalStyles = css`
	:global() {
		${reset}

		:root,
		[data-themeset='base'] {
			${themesetBaseCss}

			/* Typography base/compact tokens */
			${typographyCssTokensCompact}

			/* Spacing base/compact tokens */
			${spacingCssTokensCompact}

			/* Border radius tokens */
			${radiusCssTokens}

			/* Accessible high-contrast 24x24 SVG alpha-mask pattern tokens */
			${patternCssTokens}

			/* Default generic functional variables mapped to primary theme */
			${Object.entries(getThemeMapping('primary'))
				.map(([key, val]) => `${key}: ${val};`)
				.join('\n')}
		}

		/* Re-bind generic functional variables for any scoped themeset container */
		[data-themeset] {
			${Object.entries(getThemeMapping('primary'))
				.map(([key, val]) => `${key}: ${val};`)
				.join('\n')}
		}

		/* Two-dimensional media query constraint for expanding desktop tokens */
		@media (min-width: 1024px) and (min-height: 800px) {
			:root {
				/* Typography expanded desktop scale */
				${typographyCssTokensExpanded}

				/* Spacing expanded desktop scale */
				${spacingCssTokensExpanded}
			}
		}

		/* CONTENT LAYER: Paints your brand tokens and typography rules */
		/* 1. Paint both html and body with the active surface token */
		html,
		body {
			background-color: var(--color-surface);
			color: var(--color-text-1);
			font: ${generateFontShorthand('base', 'regular')};
		}

		/* Main content landmark flex expansion for sticky footer */
		main#main-content {
			flex: 1;
			width: 100%;
			min-width: 0;
			max-width: 100%;
		}

		/* Global link styling (Option 1: Context-aware underline) */
		a {
			color: var(--color-accent);
			cursor: pointer;
			text-decoration: none;
			text-underline-offset: 0.25em;
			transition: color 150ms ease, text-decoration-color 150ms ease;

			&:hover {
				text-decoration: underline;
			}

			&:focus-visible {
				border-radius: var(--radius-sm);
				outline: 2px solid var(--color-accent);
				outline-offset: 2px;
			}
		}

		/* Inline text links (articles, paragraphs, lists) guarantee WCAG 1.4.1 non-color distinction */
		p a,
		li a,
		blockquote a {
			text-decoration: underline;
			text-decoration-color: color-mix(in oklch, var(--color-accent) 50%, transparent);

			&:hover {
				text-decoration-color: var(--color-accent);
			}
		}
	}
`;

/**
 * Dynamic helper used in Storybook decorators to switch themesets on the fly.
 */
export const getGlobalStyles = (themesetCss: string = themesetBaseCss): string => `
	${reset}

	:root {
		${themesetCss}

		/* Typography base/compact tokens */
		${typographyCssTokensCompact}

		/* Spacing base/compact tokens */
		${spacingCssTokensCompact}

		/* Border radius tokens */
		${radiusCssTokens}

		/* Accessible high-contrast pattern tokens */
		${patternCssTokens}

		/* Default generic functional variables mapped to primary theme */
		${Object.entries(getThemeMapping('primary'))
			.map(([key, val]) => `${key}: ${val};`)
			.join('\n')}
	}

	/* Two-dimensional media query constraint for expanding desktop tokens */
	@media (min-width: 1024px) and (min-height: 800px) {
		:root {
			/* Typography expanded desktop scale */
			${typographyCssTokensExpanded}

			/* Spacing expanded desktop scale */
			${spacingCssTokensExpanded}
		}
	}

	/* CONTENT LAYER: Paints your brand tokens and typography rules */
	html,
	body {
		background-color: var(
			--color-surface
		); /* Applies theme surface background */
		color: var(--color-text-1); /* Applies theme base text color */
		font: ${generateFontShorthand('base', 'regular')};
	}

	/* Main content landmark flex expansion for sticky footer */
	main#main-content {
		flex: 1;
		width: 100%;
		min-width: 0;
		max-width: 100%;
	}

	/* Global link styling (Option 1: Context-aware underline) */
	a {
		color: var(--color-accent);
		cursor: pointer;
		text-decoration: none;
		text-underline-offset: 0.25em;
		transition: color 150ms ease, text-decoration-color 150ms ease;

		&:hover {
			text-decoration: underline;
		}

		&:focus-visible {
			border-radius: var(--radius-sm);
			outline: 2px solid var(--color-accent);
			outline-offset: 2px;
		}
	}

	/* Inline text links (articles, paragraphs, lists) guarantee WCAG 1.4.1 non-color distinction */
	p a,
	li a,
	blockquote a {
		text-decoration: underline;
		text-decoration-color: color-mix(in oklch, var(--color-accent) 50%, transparent);

		&:hover {
			text-decoration-color: var(--color-accent);
		}
	}
`;
