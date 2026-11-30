import { isConsistentWithRow } from './scorer.ts';
import type { CodeRuleConfig, DraftRow, GuessRow, HintResult, PegColorId } from './types.ts';

function hasDuplicateColors(draft: DraftRow): boolean {
	const seen = new Set<PegColorId>();
	for (const peg of draft) {
		if (peg !== null) {
			if (seen.has(peg)) {
				return true;
			}
			seen.add(peg);
		}
	}
	return false;
}

/**
 * Deterministically searches for the first valid candidate secret code that:
 * 1. Matches all non-null slots in `draft`
 * 2. Respects `config.allowDuplicates`
 * 3. Satisfies every row in `rows`
 *
 * Uses incremental partial-prefix pruning on both exact matches and total
 * color matches (`exact + partial = sum_c min(candCount[c], guessCount[c])`)
 * so 6-peg codes (8^6 = 262,144) resolve in a few milliseconds.
 */
export function findConsistentCandidate(
	rows: readonly GuessRow[],
	draft: DraftRow,
	config: CodeRuleConfig,
): PegColorId[] | null {
	const { codeLength, colorCount, allowDuplicates } = config;
	const candidate: PegColorId[] = new Array(codeLength).fill(0) as PegColorId[];
	const candColorCount = new Uint8Array(8);
	const emptySlots: number[] = [];

	const numRows = rows.length;
	const rowGuesses: (readonly PegColorId[])[] = new Array(numRows);
	const guessColorCounts = new Uint8Array(numRows * 8);
	const targetExact = new Uint8Array(numRows);
	const targetTotal = new Uint8Array(numRows);
	const exactSoFar = new Uint8Array(numRows);
	const totalSoFar = new Uint8Array(numRows);

	for (let r = 0; r < numRows; r += 1) {
		const row = rows[r];
		rowGuesses[r] = row.guess;
		targetExact[r] = row.feedback.exact;
		targetTotal[r] = row.feedback.exact + row.feedback.partial;
		const base = r * 8;
		for (let i = 0; i < codeLength; i += 1) {
			guessColorCounts[base + row.guess[i]] += 1;
		}
	}

	// Pre-validate and apply all fixed slots from draft
	for (let i = 0; i < codeLength; i += 1) {
		const fixed = draft[i] ?? null;
		if (fixed !== null) {
			if (fixed < 0 || fixed >= colorCount) {
				return null;
			}
			const prevCount = candColorCount[fixed];
			if (!allowDuplicates && prevCount > 0) {
				return null;
			}
			candidate[i] = fixed;
			candColorCount[fixed] = prevCount + 1;

			for (let r = 0; r < numRows; r += 1) {
				if (rowGuesses[r][i] === fixed) {
					exactSoFar[r] += 1;
				}
				if (prevCount < guessColorCounts[r * 8 + fixed]) {
					totalSoFar[r] += 1;
				}
			}
		} else {
			emptySlots.push(i);
		}
	}

	// Immediately prune if fixed slots alone violate any row's upper or lower bounds
	const totalEmpty = emptySlots.length;
	for (let r = 0; r < numRows; r += 1) {
		if (
			exactSoFar[r] > targetExact[r] ||
			exactSoFar[r] + totalEmpty < targetExact[r] ||
			totalSoFar[r] > targetTotal[r] ||
			totalSoFar[r] + totalEmpty < targetTotal[r]
		) {
			return null;
		}
	}

	if (totalEmpty === 0) {
		return [...candidate];
	}

	function backtrack(emptyIdx: number): boolean {
		if (emptyIdx === totalEmpty) {
			return true;
		}

		const slot = emptySlots[emptyIdx];
		const remaining = totalEmpty - 1 - emptyIdx;

		for (let c = 0; c < colorCount; c += 1) {
			const prevCount = candColorCount[c];
			if (!allowDuplicates && prevCount > 0) {
				continue;
			}

			let feasible = true;
			let applied = 0;
			for (; applied < numRows; applied += 1) {
				const nextExact = exactSoFar[applied] + (rowGuesses[applied][slot] === c ? 1 : 0);
				const nextTotal = totalSoFar[applied] + (prevCount < guessColorCounts[applied * 8 + c] ? 1 : 0);
				if (
					nextExact > targetExact[applied] ||
					nextExact + remaining < targetExact[applied] ||
					nextTotal > targetTotal[applied] ||
					nextTotal + remaining < targetTotal[applied]
				) {
					feasible = false;
					break;
				}
				exactSoFar[applied] = nextExact;
				totalSoFar[applied] = nextTotal;
			}

			if (feasible) {
				candidate[slot] = c as PegColorId;
				candColorCount[c] = prevCount + 1;
				if (backtrack(emptyIdx + 1)) {
					return true;
				}
				candColorCount[c] = prevCount;
			}

			// Roll back the row counters that were incremented for this color
			for (let r = 0; r < applied; r += 1) {
				if (rowGuesses[r][slot] === c) {
					exactSoFar[r] -= 1;
				}
				if (prevCount < guessColorCounts[r * 8 + c]) {
					totalSoFar[r] -= 1;
				}
			}
		}

		return false;
	}

	return backtrack(0) ? [...candidate] : null;
}

/**
 * Computes a deterministic logical consistency hint for the active draft row.
 *
 * - If `allowDuplicates` is false and the draft already contains duplicate colors, flags `duplicate-disallowed`.
 * - If the current draft pegs contradict prior feedback clues, returns `contradiction` with the
 *   0-based index of the conflicting historical row.
 * - Otherwise, if the draft is complete, confirms it is consistent (`consistent-complete`).
 * - Otherwise, suggests a valid color for the first empty slot from a deterministic consistent candidate.
 */
export function computeHint(history: readonly GuessRow[], draft: DraftRow, config: CodeRuleConfig): HintResult {
	if (!config.allowDuplicates && hasDuplicateColors(draft)) {
		return { kind: 'duplicate-disallowed' };
	}

	const candidate = findConsistentCandidate(history, draft, config);

	if (candidate !== null) {
		const firstEmptySlot = draft.indexOf(null);
		if (firstEmptySlot === -1) {
			return { kind: 'consistent-complete' };
		}
		return {
			kind: 'suggestion',
			slotIndex: firstEmptySlot,
			colorId: candidate[firstEmptySlot],
		};
	}

	// No candidate extends the current draft across all history rows.
	// First check if the draft directly contradicts a single row on its own.
	for (let i = 0; i < history.length; i += 1) {
		const singleRowCandidate = findConsistentCandidate([history[i]], draft, config);
		if (singleRowCandidate === null) {
			return { kind: 'contradiction', conflictingRowIndex: i };
		}
	}

	// Otherwise, find the earliest prefix history[0..i] that becomes unsatisfiable with this draft.
	for (let i = 1; i < history.length; i += 1) {
		const prefixCandidate = findConsistentCandidate(history.slice(0, i + 1), draft, config);
		if (prefixCandidate === null) {
			return { kind: 'contradiction', conflictingRowIndex: i };
		}
	}

	// Fallback if draft is complete and matches nothing (should already be caught above)
	const lastRowIdx = Math.max(0, history.length - 1);
	if (history.length > 0 && !draft.includes(null)) {
		const fullDraft = draft as readonly PegColorId[];
		for (let i = 0; i < history.length; i += 1) {
			if (!isConsistentWithRow(fullDraft, history[i])) {
				return { kind: 'contradiction', conflictingRowIndex: i };
			}
		}
	}

	return { kind: 'contradiction', conflictingRowIndex: lastRowIdx };
}
