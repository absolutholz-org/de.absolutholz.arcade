import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '../../test-utils';
import { ColorblindPattern } from './_ColorblindPattern';
import { COLORBLIND_PATTERN_COUNT } from './_ColorblindPattern.constants';

describe('ColorblindPattern', () => {
	it('renders an aria-hidden SVG with default tile variant and normalized pattern index', async () => {
		let utils: ReturnType<typeof render>;
		await act(async () => {
			utils = render(<ColorblindPattern index={0} />);
		});

		const svg = utils?.container.querySelector('svg');
		expect(svg).not.toBeNull();
		expect(svg?.getAttribute('aria-hidden')).toBe('true');
		expect(svg?.getAttribute('viewBox')).toBe('0 0 40 40');
		expect(svg?.getAttribute('preserveAspectRatio')).toBe('xMidYMid slice');
		expect(svg?.getAttribute('data-variant')).toBe('tile');
		expect(svg?.getAttribute('data-pattern-index')).toBe('0');
		utils?.unmount();
	});

	it('renders the region variant and forwards className', async () => {
		let utils: ReturnType<typeof render>;
		await act(async () => {
			utils = render(<ColorblindPattern index={6} variant="region" className="custom-overlay" />);
		});

		const svg = utils?.container.querySelector('svg');
		expect(svg?.getAttribute('data-variant')).toBe('region');
		expect(svg?.getAttribute('data-pattern-index')).toBe('6');
		expect(svg?.classList.contains('custom-overlay')).toBe(true);
		utils?.unmount();
	});

	it('normalizes negative, overflowing, fractional, and non-finite indices modulo 12', async () => {
		const cases: Array<[number, string]> = [
			[-1, '11'],
			[-13, '11'],
			[12, '0'],
			[15, '3'],
			[2.9, '2'],
			[Number.NaN, '0'],
			[Number.POSITIVE_INFINITY, '0'],
		];

		for (const [input, expected] of cases) {
			let utils: ReturnType<typeof render>;
			await act(async () => {
				utils = render(<ColorblindPattern index={input} />);
			});
			const svg = utils?.container.querySelector('svg');
			expect(svg?.getAttribute('data-pattern-index')).toBe(expected);
			utils?.unmount();
		}
	});

	it('renders distinct non-empty SVG geometry for all 12 pattern indices', async () => {
		const markups = new Set<string>();

		for (let i = 0; i < COLORBLIND_PATTERN_COUNT; i += 1) {
			let utils: ReturnType<typeof render>;
			await act(async () => {
				utils = render(<ColorblindPattern index={i} />);
			});
			const svg = utils?.container.querySelector('svg');
			expect(svg?.children.length).toBeGreaterThan(0);
			markups.add(svg?.innerHTML ?? '');
			utils?.unmount();
		}

		expect(markups.size).toBe(COLORBLIND_PATTERN_COUNT);
	});
});
