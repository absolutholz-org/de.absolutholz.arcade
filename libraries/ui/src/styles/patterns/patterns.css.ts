import { PATTERN_KEYS, patternMasks } from './patterns.constants';

export interface PatternOverlayOptions {
	/** Pseudo-element layer used to render the repeating mask overlay. Default: `'before'`. */
	pseudo?: 'before' | 'after';
	/** Data attribute matched for indices `'0'`..`'11'` (e.g. `'data-color'`, `'data-region'`). Default: `'data-pattern'`. */
	attr?: string;
	/** Data attribute toggling visibility (`'false'` hides outside Forced Colors Mode). Default: `'data-pattern-visible'`. */
	visibilityAttr?: string;
	/** Visual intensity preset: `'tile'` (0.45 / 0.68 high-contrast) or `'region'` (0.28 / 0.48 high-contrast). Default: `'tile'`. */
	variant?: 'tile' | 'region';
	/** Default square tile repeat size in `rem`. Default: `'1.5rem'`. */
	tileSize?: string;
}

/**
 * Generates a static, zero-runtime CSS mixin string for Linaria `css` / `styled` blocks.
 * Renders a centered repeating 24×24 SVG alpha-mask pattern on `::before` or `::after`, supports
 * dynamic `--pattern-ink`, `--pattern-opacity`, and `--pattern-size` overrides, boosts contrast
 * under `prefers-contrast: more`, and enforces unmistakable `CanvasText` visibility in Forced Colors Mode.
 *
 * Embeds the alpha-mask data URIs directly per index selector so consuming apps are self-contained
 * and immune to stale `:root` token caches in dev servers or isolated shadow trees.
 */
export function createPatternOverlay(options: PatternOverlayOptions = {}): string {
	const {
		pseudo = 'before',
		attr = 'data-pattern',
		visibilityAttr = 'data-pattern-visible',
		variant = 'tile',
		tileSize = '1.5rem',
	} = options;

	const defaultOpacity = variant === 'region' ? 0.28 : 0.45;
	const highContrastOpacity = variant === 'region' ? 0.48 : 0.68;

	const indexMappings = PATTERN_KEYS.map(
		(key, index) => `
	&[${attr}='${index}'] {
		--pattern-mask: ${patternMasks[key]};
	}`,
	).join('\n');

	return `
${indexMappings}

	&[${attr}]::${pseudo} {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		pointer-events: none;
		z-index: 1;
		background-color: var(--pattern-ink, currentColor);
		opacity: var(--pattern-opacity, ${defaultOpacity});
		mask-image: var(--pattern-mask, none);
		mask-repeat: repeat;
		mask-position: center;
		mask-size: var(--pattern-size, ${tileSize}) var(--pattern-size, ${tileSize});
	}

	@media (prefers-contrast: more) {
		&[${attr}]::${pseudo} {
			opacity: var(--pattern-opacity, ${highContrastOpacity});
		}
	}

	&[${attr}][${visibilityAttr}='false']::${pseudo} {
		display: none;
	}

	@media (forced-colors: active) {
		&[${attr}]::${pseudo},
		&[${attr}][${visibilityAttr}='false']::${pseudo} {
			display: block;
			forced-color-adjust: none;
			background-color: CanvasText;
			opacity: 0.85;
		}
	}
`;
}

/**
 * Zero-config default pattern overlay mixin (`::before`, `data-pattern`, `data-pattern-visible`, `variant: 'tile'`, `1.5rem`).
 */
export const patternOverlay = createPatternOverlay();
