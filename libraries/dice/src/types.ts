export const STANDARD_DIE_SIDES = [4, 6, 8, 10, 12, 20, 100] as const;

export type StandardDieSides = (typeof STANDARD_DIE_SIDES)[number];

export const DIE_VARIANTS = ['standard', 'lcr'] as const;

export type DieVariant = (typeof DIE_VARIANTS)[number];

export const DEFAULT_DIE_VARIANT: DieVariant = 'standard';

export type LcrFace = 'dot' | 'L' | 'C' | 'R';

/**
 * Standard 6-sided LCR mapping (matches Bicycle/LCR rule for standard d6s):
 * 1, 2, 3 -> 'dot' (keep / safe)
 * 4       -> 'L'   (pass left)
 * 5       -> 'C'   (center pot)
 * 6       -> 'R'   (pass right)
 */
export const LCR_FACE_MAP: Record<1 | 2 | 3 | 4 | 5 | 6, LcrFace> = {
	1: 'dot',
	2: 'dot',
	3: 'dot',
	4: 'L',
	5: 'C',
	6: 'R',
} as const;

export const LCR_FACE_SYMBOLS: Record<LcrFace, string> = {
	dot: '•',
	L: 'L',
	C: 'C',
	R: 'R',
} as const;

export const LCR_FACE_NAMES: Record<LcrFace, string> = {
	dot: 'Dot',
	L: 'Left',
	C: 'Center',
	R: 'Right',
} as const;

export function getLcrFace(value: number): LcrFace {
	if (value === 4) return 'L';
	if (value === 5) return 'C';
	if (value === 6) return 'R';
	return 'dot';
}

export function getLcrFaceSymbol(value: number): string {
	return LCR_FACE_SYMBOLS[getLcrFace(value)];
}

export function getLcrFaceName(value: number): string {
	return LCR_FACE_NAMES[getLcrFace(value)];
}

export const DEFAULT_DIE_SIDES: StandardDieSides = 6;
export const DEFAULT_DICE_COUNT = 2;
export const MIN_DICE_COUNT = 1;
export const MAX_DICE_COUNT = 20;

const STANDARD_DIE_SIDES_SET: ReadonlySet<number> = new Set<number>(STANDARD_DIE_SIDES);

export function isStandardDieSides(value: number): value is StandardDieSides {
	return STANDARD_DIE_SIDES_SET.has(value);
}

/**
 * Normalized random number generator returning a float in [0, 1).
 */
export type RandomGenerator = () => number;

export interface DieState {
	id: string;
	sides: StandardDieSides;
	value: number;
	isHeld: boolean;
	isRolling: boolean;
}

export interface RollHistoryEntry {
	timestamp: number;
	dice: DieState[];
	total: number;
}

export interface DiceEngineOptions {
	count?: number;
	sides?: StandardDieSides;
}

export interface RollDiceResult {
	dice: DieState[];
	total: number;
}

export interface DiceStats {
	total: number;
	min: number;
	max: number;
	counts: Record<number, number>;
}

export interface ParsedDiceNotation {
	count: number;
	sides: StandardDieSides;
	modifier: number;
}
