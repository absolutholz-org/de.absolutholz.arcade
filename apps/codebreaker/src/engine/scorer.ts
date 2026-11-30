import type { FeedbackPegKind, FeedbackResult, GuessRow, PegColorId } from './types.ts';

/**
 * Two-pass feedback scoring algorithm.
 *
 * Pass 1: Count exact matches (same color at the same index) and mark those positions consumed.
 * Pass 2: Count color-only matches among remaining unmatched pegs using frequency counts so
 *         duplicate colors are never double-counted.
 */
export function scoreGuess(secret: readonly PegColorId[], guess: readonly PegColorId[]): FeedbackResult {
	if (secret.length !== guess.length) {
		throw new RangeError(`Secret length (${secret.length}) does not match guess length (${guess.length}).`);
	}

	const secretCounts = [0, 0, 0, 0, 0, 0, 0, 0];
	const guessCounts = [0, 0, 0, 0, 0, 0, 0, 0];
	let exact = 0;

	for (let i = 0; i < secret.length; i += 1) {
		const s = secret[i];
		const g = guess[i];
		if (s === g) {
			exact += 1;
		} else {
			secretCounts[s] += 1;
			guessCounts[g] += 1;
		}
	}

	let partial = 0;
	for (let c = 0; c < 8; c += 1) {
		const sCount = secretCounts[c];
		const gCount = guessCounts[c];
		partial += Math.min(sCount, gCount);
	}

	return { exact, partial };
}

/**
 * Computes per-slot positional feedback ('exact' | 'partial' | 'empty') using two-pass scoring
 * so each guess position directly reflects whether that slot is exact, misplaced, or absent.
 */
export function scoreGuessPositions(secret: readonly PegColorId[], guess: readonly PegColorId[]): FeedbackPegKind[] {
	if (secret.length !== guess.length) {
		throw new RangeError(`Secret length (${secret.length}) does not match guess length (${guess.length}).`);
	}

	const result: FeedbackPegKind[] = new Array(guess.length).fill('empty');
	const remainingSecretCounts = [0, 0, 0, 0, 0, 0, 0, 0];

	for (let i = 0; i < secret.length; i += 1) {
		if (secret[i] === guess[i]) {
			result[i] = 'exact';
		} else {
			remainingSecretCounts[secret[i]] += 1;
		}
	}

	for (let i = 0; i < guess.length; i += 1) {
		if (result[i] === 'exact') continue;
		const g = guess[i];
		if (remainingSecretCounts[g] > 0) {
			result[i] = 'partial';
			remainingSecretCounts[g] -= 1;
		}
	}

	return result;
}

/**
 * Checks whether a candidate secret code produces the exact same feedback for a single historical guess.
 */
export function isConsistentWithRow(candidate: readonly PegColorId[], row: GuessRow): boolean {
	const result = scoreGuess(candidate, row.guess);
	return result.exact === row.feedback.exact && result.partial === row.feedback.partial;
}

/**
 * Checks whether a candidate secret code is consistent with every submitted guess in history.
 */
export function isConsistentWithHistory(candidate: readonly PegColorId[], history: readonly GuessRow[]): boolean {
	for (let i = 0; i < history.length; i += 1) {
		if (!isConsistentWithRow(candidate, history[i])) {
			return false;
		}
	}
	return true;
}
