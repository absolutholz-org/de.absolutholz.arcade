import { describe, expect, it } from 'vitest';
import {
	PATTERN_COUNT,
	PATTERN_DESCRIPTIONS,
	PATTERN_KEYS,
	pattern,
	patternByIndex,
	patternCssTokens,
	patternMasks,
	patternVars,
} from './patterns.constants';
import { createPatternOverlay, patternOverlay } from './patterns.css';

describe('patterns.constants', () => {
	it('defines 12 distinct pattern keys and descriptions', () => {
		expect(PATTERN_COUNT).toBe(12);
		expect(PATTERN_KEYS).toHaveLength(12);
		expect(new Set(PATTERN_KEYS).size).toBe(12);
		expect(Object.keys(PATTERN_DESCRIPTIONS)).toEqual([...PATTERN_KEYS]);
	});

	it('produces 12 unique, safely URL-encoded SVG data-URI alpha masks', () => {
		const values = PATTERN_KEYS.map((key) => patternMasks[key]);

		expect(new Set(values).size).toBe(12);

		for (const uri of values) {
			expect(uri.startsWith('url("data:image/svg+xml,')).toBe(true);
			expect(uri.endsWith('")')).toBe(true);

			const payload = uri.slice('url("data:image/svg+xml,'.length, -2);
			expect(payload).not.toContain('<');
			expect(payload).not.toContain('>');
			expect(payload).not.toContain('#');
			expect(payload).not.toContain(' ');

			const decoded = decodeURIComponent(payload);
			expect(decoded).toContain("xmlns='http://www.w3.org/2000/svg'");
			expect(decoded).toContain("viewBox='0 0 24 24'");
			expect(decoded).toContain('</svg>');
		}
	});

	it('maps pattern() and patternVars to CSS custom property references', () => {
		for (const key of PATTERN_KEYS) {
			expect(patternVars[key]).toBe(`var(--pattern-${key})`);
			expect(pattern(key)).toBe(`var(--pattern-${key})`);
		}
	});

	it('normalizes positive, negative, overflowing, fractional, and non-finite indices in patternByIndex()', () => {
		for (let i = 0; i < PATTERN_COUNT; i++) {
			expect(patternByIndex(i)).toBe(`var(--pattern-${PATTERN_KEYS[i]})`);
		}

		expect(patternByIndex(12)).toBe(pattern('diagonal-forward'));
		expect(patternByIndex(25)).toBe(pattern('diagonal-reverse'));
		expect(patternByIndex(-1)).toBe(pattern('plus'));
		expect(patternByIndex(-12)).toBe(pattern('diagonal-forward'));
		expect(patternByIndex(-13)).toBe(pattern('plus'));
		expect(patternByIndex(2.9)).toBe(pattern('horizontal-stripes'));
		expect(patternByIndex(-0.4)).toBe(pattern('diagonal-forward'));
		expect(patternByIndex(Number.NaN)).toBe(pattern('diagonal-forward'));
		expect(patternByIndex(Number.POSITIVE_INFINITY)).toBe(pattern('diagonal-forward'));
		expect(patternByIndex(Number.NEGATIVE_INFINITY)).toBe(pattern('diagonal-forward'));
	});

	it('emits valid CSS custom property declarations in patternCssTokens', () => {
		const lines = patternCssTokens
			.split('\n')
			.map((line) => line.trim())
			.filter(Boolean);

		expect(lines).toHaveLength(12);

		for (const key of PATTERN_KEYS) {
			expect(patternCssTokens).toContain(`--pattern-${key}: ${patternMasks[key]};`);
		}

		// Ensure no broken shorthand background-size tokens remain
		expect(patternCssTokens).not.toContain('0 0 /');
	});
});

describe('patterns.css', () => {
	it('generates default tile overlay CSS with all 12 index mappings and Forced Colors Mode', () => {
		expect(patternOverlay).toBe(createPatternOverlay());

		for (const [index, key] of PATTERN_KEYS.entries()) {
			expect(patternOverlay).toContain(`&[data-pattern='${index}']`);
			expect(patternOverlay).toContain(`--pattern-mask: ${patternMasks[key]};`);
		}

		expect(patternOverlay).toContain('&[data-pattern]::before');
		expect(patternOverlay).toContain('background-color: var(--pattern-ink, currentColor);');
		expect(patternOverlay).toContain('opacity: var(--pattern-opacity, 0.45);');
		expect(patternOverlay).toContain('mask-image: var(--pattern-mask, none);');
		expect(patternOverlay).toContain('mask-repeat: repeat;');
		expect(patternOverlay).toContain('mask-position: center;');
		expect(patternOverlay).toContain('mask-size: var(--pattern-size, 1.5rem) var(--pattern-size, 1.5rem);');
		expect(patternOverlay).toContain('@media (prefers-contrast: more)');
		expect(patternOverlay).toContain('opacity: var(--pattern-opacity, 0.68);');
		expect(patternOverlay).toContain("&[data-pattern][data-pattern-visible='false']::before");
		expect(patternOverlay).toContain('@media (forced-colors: active)');
		expect(patternOverlay).toContain('forced-color-adjust: none;');
		expect(patternOverlay).toContain('background-color: CanvasText;');
		expect(patternOverlay).toContain('opacity: 0.85;');
	});

	it('supports custom pseudo-element, data attributes, region variant, and tileSize', () => {
		const cssText = createPatternOverlay({
			pseudo: 'after',
			attr: 'data-region',
			visibilityAttr: 'data-show-patterns',
			variant: 'region',
			tileSize: '1.75rem',
		});

		expect(cssText).toContain("&[data-region='0']");
		expect(cssText).toContain("&[data-region='11']");
		expect(cssText).toContain('&[data-region]::after');
		expect(cssText).toContain('opacity: var(--pattern-opacity, 0.28);');
		expect(cssText).toContain('opacity: var(--pattern-opacity, 0.48);');
		expect(cssText).toContain('mask-size: var(--pattern-size, 1.75rem) var(--pattern-size, 1.75rem);');
		expect(cssText).toContain("&[data-region][data-show-patterns='false']::after");
	});
});
