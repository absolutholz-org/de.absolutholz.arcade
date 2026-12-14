import { describe, expect, it } from 'vitest';
import { createSeededRng, generateDealSeed, MAX_DEAL_SEED, MIN_DEAL_SEED, parseDealSeed } from './rng';

describe('createSeededRng', () => {
	it('produces identical sequences for the same seed', () => {
		const rngA = createSeededRng(42);
		const rngB = createSeededRng(42);

		const sequenceA = Array.from({ length: 20 }, () => rngA());
		const sequenceB = Array.from({ length: 20 }, () => rngB());

		expect(sequenceA).toEqual(sequenceB);
	});

	it('produces distinct sequences for different seeds', () => {
		const rngA = createSeededRng(100);
		const rngB = createSeededRng(101);

		const sequenceA = Array.from({ length: 10 }, () => rngA());
		const sequenceB = Array.from({ length: 10 }, () => rngB());

		expect(sequenceA).not.toEqual(sequenceB);
	});

	it('always yields finite floats in [0, 1)', () => {
		const rng = createSeededRng(987_654);

		for (let i = 0; i < 1_000; i += 1) {
			const value = rng();
			expect(Number.isFinite(value)).toBe(true);
			expect(value).toBeGreaterThanOrEqual(0);
			expect(value).toBeLessThan(1);
		}
	});

	it('throws RangeError for non-finite seeds', () => {
		expect(() => createSeededRng(Number.NaN)).toThrow(RangeError);
		expect(() => createSeededRng(Number.POSITIVE_INFINITY)).toThrow(RangeError);
		expect(() => createSeededRng(Number.NEGATIVE_INFINITY)).toThrow(RangeError);
	});
});

describe('generateDealSeed', () => {
	it('generates human-readable integer seeds within [MIN_DEAL_SEED, MAX_DEAL_SEED]', () => {
		const rng = createSeededRng(12345);

		for (let i = 0; i < 100; i += 1) {
			const seed = generateDealSeed(rng);
			expect(Number.isSafeInteger(seed)).toBe(true);
			expect(seed).toBeGreaterThanOrEqual(MIN_DEAL_SEED);
			expect(seed).toBeLessThanOrEqual(MAX_DEAL_SEED);
		}
	});

	it('maps boundary RNG samples cleanly to MIN_DEAL_SEED and MAX_DEAL_SEED', () => {
		expect(generateDealSeed(() => 0)).toBe(MIN_DEAL_SEED);
		expect(generateDealSeed(() => 0.9999999999)).toBe(MAX_DEAL_SEED);
	});

	it('throws RangeError when custom RNG returns an out-of-range sample', () => {
		expect(() => generateDealSeed(() => -0.1)).toThrow(RangeError);
		expect(() => generateDealSeed(() => 1)).toThrow(RangeError);
		expect(() => generateDealSeed(() => Number.NaN)).toThrow(RangeError);
	});
});

describe('parseDealSeed', () => {
	it('parses valid URL-safe strings and numbers', () => {
		expect(parseDealSeed(1)).toBe(1);
		expect(parseDealSeed(482_913)).toBe(482_913);
		expect(parseDealSeed('482913')).toBe(482_913);
		expect(parseDealSeed('  #00421  ')).toBe(421);
		expect(parseDealSeed('#1')).toBe(1);
		expect(parseDealSeed('2147483647')).toBe(2_147_483_647);
	});

	it('returns null for empty, non-numeric, non-integer, or out-of-range inputs', () => {
		expect(parseDealSeed(null)).toBeNull();
		expect(parseDealSeed(undefined)).toBeNull();
		expect(parseDealSeed('')).toBeNull();
		expect(parseDealSeed('   ')).toBeNull();
		expect(parseDealSeed('#')).toBeNull();
		expect(parseDealSeed(0)).toBeNull();
		expect(parseDealSeed('0')).toBeNull();
		expect(parseDealSeed(-42)).toBeNull();
		expect(parseDealSeed('-42')).toBeNull();
		expect(parseDealSeed(12.34)).toBeNull();
		expect(parseDealSeed('12.34')).toBeNull();
		expect(parseDealSeed('12abc')).toBeNull();
		expect(parseDealSeed('2147483648')).toBeNull();
		expect(parseDealSeed(Number.NaN)).toBeNull();
	});
});
