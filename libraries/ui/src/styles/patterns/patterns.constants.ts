export const PATTERN_KEYS = [
	'diagonal-forward',
	'diagonal-reverse',
	'horizontal-stripes',
	'vertical-stripes',
	'cross-hatch',
	'dots',
	'rings',
	'cross-diagonal',
	'waves',
	'chevron',
	'triangles',
	'plus',
] as const;

export const PATTERN_COUNT = PATTERN_KEYS.length;

export type PatternKey = (typeof PATTERN_KEYS)[number];

/**
 * Encodes an inline 24x24 SVG body as a CSS `url("data:image/svg+xml,...")` alpha-mask tile.
 * Uses opaque black strokes/fills on a transparent canvas so CSS `mask-image` tints the pattern
 * dynamically via `background-color` (`currentColor`, `themeColor()`, or `CanvasText`).
 */
function encodeSvgMask(body: string): string {
	const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'>${body}</svg>`;
	const encoded = svg
		.replaceAll('%', '%25')
		.replaceAll('#', '%23')
		.replaceAll('<', '%3C')
		.replaceAll('>', '%3E')
		.replaceAll('"', '%27')
		.replaceAll(/\s+/g, '%20');

	return `url("data:image/svg+xml,${encoded}")`;
}

/**
 * 12 bold, airy, seamless 24x24 repeating SVG alpha-mask tiles
 * for WCAG 2.2 SC 1.4.1 (Use of Color) and Forced Colors Mode differentiation.
 * Designed with generous negative space and thick strokes so patterns remain calm
 * and instantly recognizable on both compact grid cells and liquid segments.
 */
export const patternMasks: Record<PatternKey, string> = {
	// 0: 45deg forward diagonal stripes (/), seamless 24px tile (1 bold stripe per period)
	'diagonal-forward': encodeSvgMask(
		"<path d='M-3 3 L3 -3 M-3 27 L27 -3 M21 27 L27 21' stroke='black' stroke-width='3.2' fill='none'/>",
	),

	// 1: -45deg reverse diagonal stripes (\), seamless 24px tile (1 bold stripe per period)
	'diagonal-reverse': encodeSvgMask(
		"<path d='M-3 21 L3 27 M-3 -3 L27 27 M21 -3 L27 3' stroke='black' stroke-width='3.2' fill='none'/>",
	),

	// 2: Horizontal parallel stripes (=), open 12px pitch
	'horizontal-stripes': encodeSvgMask("<path d='M0 6 H24 M0 18 H24' stroke='black' stroke-width='3' fill='none'/>"),

	// 3: Vertical parallel stripes (||), open 12px pitch
	'vertical-stripes': encodeSvgMask("<path d='M6 0 V24 M18 0 V24' stroke='black' stroke-width='3' fill='none'/>"),

	// 4: Open orthogonal grid cross-hatch (#), clean 24px weave
	'cross-hatch': encodeSvgMask("<path d='M0 12 H24 M12 0 V24' stroke='black' stroke-width='2.6' fill='none'/>"),

	// 5: Staggered bold circular polka dots
	dots: encodeSvgMask("<circle cx='6' cy='6' r='3.3' fill='black'/><circle cx='18' cy='18' r='3.3' fill='black'/>"),

	// 6: Bold centered hollow circular rings
	rings: encodeSvgMask("<circle cx='12' cy='12' r='6.5' stroke='black' stroke-width='2.8' fill='none'/>"),

	// 7: Seamless 45deg / -45deg open diamond lattice (X)
	'cross-diagonal': encodeSvgMask(
		"<path d='M-3 -3 L27 27 M21 -3 L27 3 M-3 21 L3 27 M-3 27 L27 -3 M-3 3 L3 -3 M21 27 L27 21' stroke='black' stroke-width='2.4' fill='none'/>",
	),

	// 8: Bold continuous horizontal sinusoidal wave (~)
	waves: encodeSvgMask(
		"<path d='M-12 12 Q -6 20 0 12 T 12 12 T 24 12 T 36 12' stroke='black' stroke-width='3' fill='none'/>",
	),

	// 9: Single-row bold 90deg zig-zag chevron (^)
	chevron: encodeSvgMask(
		"<path d='M-12 16 L0 7 L12 16 L24 7 L36 16' stroke='black' stroke-width='3' stroke-linejoin='miter' fill='none'/>",
	),

	// 10: Bold upright geometric triangles (▲)
	triangles: encodeSvgMask("<polygon points='12,4 20.5,19 3.5,19' fill='black'/>"),

	// 11: Bold centered plus crosses (+)
	plus: encodeSvgMask("<path d='M12 5 V19 M5 12 H19' stroke='black' stroke-width='3.4' fill='none'/>"),
};

/**
 * Human-readable geometry descriptions for documentation and accessibility references.
 */
export const PATTERN_DESCRIPTIONS: Record<PatternKey, string> = {
	'diagonal-forward': '45° bold forward diagonal stripes (/) on a seamless 24×24 tile',
	'diagonal-reverse': '-45° bold reverse diagonal stripes (\\) on a seamless 24×24 tile',
	'horizontal-stripes': 'Open horizontal parallel stripes (=) at 12px pitch',
	'vertical-stripes': 'Open vertical parallel stripes (||) at 12px pitch',
	'cross-hatch': 'Open orthogonal woven grid (#) on a 24×24 lattice',
	dots: 'Staggered bold circular polka dots',
	rings: 'Centered hollow circular rings with clear interior space',
	'cross-diagonal': 'Open 45°/-45° diamond lattice weave (╳)',
	waves: 'Smooth bold horizontal sinusoidal wave (~)',
	chevron: 'Single-row bold zig-zag chevron (∧)',
	triangles: 'Bold upright solid triangles (▲)',
	plus: 'Bold centered plus crosses (+) with open perimeter spacing',
};

/**
 * CSS custom property tokens map for pattern alpha masks.
 * E.g., `var(--pattern-diagonal-forward)`
 */
export const patternVars = Object.fromEntries(PATTERN_KEYS.map((key) => [key, `var(--pattern-${key})`])) as Record<
	PatternKey,
	string
>;

/**
 * Returns a CSS `var(--pattern-<key>)` token reference for a given pattern key.
 */
export function pattern(key: PatternKey): string {
	return patternVars[key];
}

/**
 * Safely normalizes any numeric index (including negative, overflowing, fractional, or non-finite)
 * modulo `PATTERN_COUNT` and returns its `var(--pattern-<key>)` CSS token reference.
 */
export function patternByIndex(index: number): string {
	const safeIndex = Number.isFinite(index) ? Math.trunc(index) : 0;
	const normalized = ((safeIndex % PATTERN_COUNT) + PATTERN_COUNT) % PATTERN_COUNT;
	const key = PATTERN_KEYS[normalized] ?? PATTERN_KEYS[0];
	return patternVars[key];
}

/**
 * Generates raw CSS custom property declarations (`--pattern-<key>: url("data:image/svg+xml,...");`)
 * for injection into `:root` in `global.css.ts`.
 */
export const patternCssTokens = PATTERN_KEYS.map((key) => `--pattern-${key}: ${patternMasks[key]};`).join('\n\t\t');
