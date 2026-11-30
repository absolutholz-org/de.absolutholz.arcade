import type { CellCoord, PuzzleDefinition } from './types.ts';

export interface SolverResult {
	solutions: CellCoord[][];
	isUnique: boolean;
}

const UNKNOWN = 0;
const GRASS = 1;
const TENT = 2;

/**
 * Solves a Tents puzzle using iterative fixed-point constraint propagation,
 * 1D non-touching run packing bounds, bipartite matching feasibility pruning,
 * and MRV backtracking search.
 *
 * Returns up to `maxSolutions` (default 2) and whether the solution is unique.
 * When `maxNodes` is reached, search aborts conservatively with `isUnique: false`.
 */
export function solveTents(puzzle: PuzzleDefinition, maxSolutions = 2, maxNodes?: number): SolverResult {
	if (maxSolutions <= 0) {
		return { solutions: [], isUnique: false };
	}

	const N = puzzle.size;
	const K = puzzle.trees.length;

	if (N < 0 || puzzle.rowClues.length !== N || puzzle.colClues.length !== N) {
		return { solutions: [], isUnique: false };
	}

	const maxPerLine = (N + 1) >> 1;
	let rowSum = 0;
	let colSum = 0;

	for (let i = 0; i < N; i++) {
		const rc = puzzle.rowClues[i];
		const cc = puzzle.colClues[i];
		if (rc < 0 || rc > maxPerLine || cc < 0 || cc > maxPerLine) {
			return { solutions: [], isUnique: false };
		}
		rowSum += rc;
		colSum += cc;
	}

	if (rowSum !== K || colSum !== K) {
		return { solutions: [], isUnique: false };
	}

	if (K === 0) {
		return { solutions: [[]], isUnique: true };
	}

	const totalCells = N * N;
	const treeAtCell = new Int32Array(totalCells).fill(-1);
	const treeRow = new Int32Array(K);
	const treeCol = new Int32Array(K);

	for (let t = 0; t < K; t++) {
		const { row, col } = puzzle.trees[t];
		if (row < 0 || row >= N || col < 0 || col >= N) {
			return { solutions: [], isUnique: false };
		}
		const idx = row * N + col;
		if (treeAtCell[idx] !== -1) {
			return { solutions: [], isUnique: false };
		}
		treeAtCell[idx] = t;
		treeRow[t] = row;
		treeCol[t] = col;
	}

	// Precompute static orthogonal tree<->cell adjacency and 8-neighbor tables
	const treeAdjCells = new Int32Array(K * 4);
	const treeAdjCount = new Uint8Array(K);
	const cellAdjTrees = new Int32Array(totalCells * 4);
	const cellAdjTreeCount = new Uint8Array(totalCells);
	const cellNeighbors8 = new Int32Array(totalCells * 8);
	const cellNeighbor8Count = new Uint8Array(totalCells);

	for (let r = 0; r < N; r++) {
		for (let c = 0; c < N; c++) {
			const idx = r * N + c;

			// 8 Chebyshev neighbors
			let n8Count = 0;
			const n8Base = idx * 8;
			for (let dr = -1; dr <= 1; dr++) {
				const nr = r + dr;
				if (nr < 0 || nr >= N) continue;
				for (let dc = -1; dc <= 1; dc++) {
					if (dr === 0 && dc === 0) continue;
					const nc = c + dc;
					if (nc < 0 || nc >= N) continue;
					cellNeighbors8[n8Base + n8Count++] = nr * N + nc;
				}
			}
			cellNeighbor8Count[idx] = n8Count;

			// Orthogonal adjacent trees for non-tree cells
			if (treeAtCell[idx] === -1) {
				let tCount = 0;
				const tBase = idx * 4;
				if (r > 0 && treeAtCell[idx - N] !== -1) cellAdjTrees[tBase + tCount++] = treeAtCell[idx - N];
				if (r < N - 1 && treeAtCell[idx + N] !== -1) cellAdjTrees[tBase + tCount++] = treeAtCell[idx + N];
				if (c > 0 && treeAtCell[idx - 1] !== -1) cellAdjTrees[tBase + tCount++] = treeAtCell[idx - 1];
				if (c < N - 1 && treeAtCell[idx + 1] !== -1) cellAdjTrees[tBase + tCount++] = treeAtCell[idx + 1];
				cellAdjTreeCount[idx] = tCount;
			}
		}
	}

	for (let t = 0; t < K; t++) {
		const r = treeRow[t];
		const c = treeCol[t];
		const idx = r * N + c;
		let cCount = 0;
		const cBase = t * 4;
		if (r > 0 && treeAtCell[idx - N] === -1) treeAdjCells[cBase + cCount++] = idx - N;
		if (r < N - 1 && treeAtCell[idx + N] === -1) treeAdjCells[cBase + cCount++] = idx + N;
		if (c > 0 && treeAtCell[idx - 1] === -1) treeAdjCells[cBase + cCount++] = idx - 1;
		if (c < N - 1 && treeAtCell[idx + 1] === -1) treeAdjCells[cBase + cCount++] = idx + 1;
		treeAdjCount[t] = cCount;
		if (cCount === 0) {
			return { solutions: [], isUnique: false };
		}
	}

	// Initial grid pruning
	const initialGrid = new Int8Array(totalCells);
	for (let idx = 0; idx < totalCells; idx++) {
		if (treeAtCell[idx] !== -1 || cellAdjTreeCount[idx] === 0) {
			initialGrid[idx] = GRASS;
		}
	}
	for (let r = 0; r < N; r++) {
		if (puzzle.rowClues[r] === 0) {
			const base = r * N;
			for (let c = 0; c < N; c++) {
				initialGrid[base + c] = GRASS;
			}
		}
	}
	for (let c = 0; c < N; c++) {
		if (puzzle.colClues[c] === 0) {
			for (let r = 0; r < N; r++) {
				initialGrid[r * N + c] = GRASS;
			}
		}
	}

	const rowClues = puzzle.rowClues;
	const colClues = puzzle.colClues;

	// Reusable scratch buffers for propagation, matching, and MRV selection
	const treeMatched = new Uint8Array(K);
	const tentMatched = new Uint8Array(totalCells);
	const runStarts = new Int32Array(N);
	const runLens = new Int32Array(N);

	const placedTentCells = new Int32Array(K);
	const matchTreeToTentIdx = new Int32Array(K);
	const visitedTree = new Int32Array(K);
	let treeStamp = 0;

	const matchCellToTree = new Int32Array(totalCells);
	const visitedCell = new Int32Array(totalCells);
	let cellStamp = 0;

	const rowRem = new Int32Array(N);
	const rowUnk = new Int32Array(N);
	const colRem = new Int32Array(N);
	const colUnk = new Int32Array(N);

	function placeTent(grid: Int8Array, idx: number): boolean {
		const cur = grid[idx];
		if (cur === GRASS) return false;
		if (cur === TENT) return true;
		grid[idx] = TENT;
		const base = idx * 8;
		const cnt = cellNeighbor8Count[idx];
		for (let k = 0; k < cnt; k++) {
			const nIdx = cellNeighbors8[base + k];
			const nState = grid[nIdx];
			if (nState === TENT) return false;
			if (nState === UNKNOWN) {
				grid[nIdx] = GRASS;
			}
		}
		return true;
	}

	/**
	 * Applies line count and 1D non-touching run packing bounds on a single row or column.
	 * Returns -1 on contradiction, 1 if grid changed, 0 if unchanged.
	 */
	function propagateLine(grid: Int8Array, lineIdx: number, isRow: boolean, clue: number): number {
		const start = isRow ? lineIdx * N : lineIdx;
		const stride = isRow ? 1 : N;

		let placed = 0;
		let unknown = 0;
		let runCount = 0;
		let curRunStart = -1;
		let curRunLen = 0;

		for (let i = 0; i < N; i++) {
			const state = grid[start + i * stride];
			if (state === TENT) {
				placed++;
				if (curRunLen > 0) {
					runStarts[runCount] = curRunStart;
					runLens[runCount] = curRunLen;
					runCount++;
					curRunLen = 0;
				}
			} else if (state === UNKNOWN) {
				unknown++;
				if (curRunLen === 0) {
					curRunStart = i;
				}
				curRunLen++;
			} else if (curRunLen > 0) {
				runStarts[runCount] = curRunStart;
				runLens[runCount] = curRunLen;
				runCount++;
				curRunLen = 0;
			}
		}
		if (curRunLen > 0) {
			runStarts[runCount] = curRunStart;
			runLens[runCount] = curRunLen;
			runCount++;
		}

		if (placed > clue) return -1;

		if (placed === clue) {
			if (unknown === 0) return 0;
			for (let rIdx = 0; rIdx < runCount; rIdx++) {
				const rs = runStarts[rIdx];
				const rl = runLens[rIdx];
				for (let off = 0; off < rl; off++) {
					grid[start + (rs + off) * stride] = GRASS;
				}
			}
			return 1;
		}

		if (placed + unknown < clue) return -1;

		if (placed + unknown === clue) {
			for (let rIdx = 0; rIdx < runCount; rIdx++) {
				const rs = runStarts[rIdx];
				const rl = runLens[rIdx];
				for (let off = 0; off < rl; off++) {
					if (!placeTent(grid, start + (rs + off) * stride)) {
						return -1;
					}
				}
			}
			return 1;
		}

		// 1D non-touching run packing bound
		let maxPack = 0;
		for (let rIdx = 0; rIdx < runCount; rIdx++) {
			maxPack += (runLens[rIdx] + 1) >> 1;
		}

		if (placed + maxPack < clue) return -1;

		if (placed + maxPack === clue) {
			let changed = 0;
			for (let rIdx = 0; rIdx < runCount; rIdx++) {
				const rs = runStarts[rIdx];
				const rl = runLens[rIdx];
				if ((rl & 1) === 1) {
					for (let off = 0; off < rl; off += 2) {
						const cellIdx = start + (rs + off) * stride;
						if (grid[cellIdx] !== TENT) {
							if (!placeTent(grid, cellIdx)) return -1;
							changed = 1;
						}
					}
				} else if (rl === 2) {
					// A saturated 2-cell run must hold 1 tent, so adjacent cells touching both cannot hold a tent.
					const c0 = rs;
					const c1 = rs + 1;
					if (isRow) {
						if (lineIdx > 0) {
							const up0 = (lineIdx - 1) * N + c0;
							const up1 = up0 + 1;
							if (grid[up0] === TENT || grid[up1] === TENT) return -1;
							if (grid[up0] === UNKNOWN) {
								grid[up0] = GRASS;
								changed = 1;
							}
							if (grid[up1] === UNKNOWN) {
								grid[up1] = GRASS;
								changed = 1;
							}
						}
						if (lineIdx < N - 1) {
							const dn0 = (lineIdx + 1) * N + c0;
							const dn1 = dn0 + 1;
							if (grid[dn0] === TENT || grid[dn1] === TENT) return -1;
							if (grid[dn0] === UNKNOWN) {
								grid[dn0] = GRASS;
								changed = 1;
							}
							if (grid[dn1] === UNKNOWN) {
								grid[dn1] = GRASS;
								changed = 1;
							}
						}
					} else {
						if (lineIdx > 0) {
							const lt0 = c0 * N + (lineIdx - 1);
							const lt1 = c1 * N + (lineIdx - 1);
							if (grid[lt0] === TENT || grid[lt1] === TENT) return -1;
							if (grid[lt0] === UNKNOWN) {
								grid[lt0] = GRASS;
								changed = 1;
							}
							if (grid[lt1] === UNKNOWN) {
								grid[lt1] = GRASS;
								changed = 1;
							}
						}
						if (lineIdx < N - 1) {
							const rt0 = c0 * N + (lineIdx + 1);
							const rt1 = c1 * N + (lineIdx + 1);
							if (grid[rt0] === TENT || grid[rt1] === TENT) return -1;
							if (grid[rt0] === UNKNOWN) {
								grid[rt0] = GRASS;
								changed = 1;
							}
							if (grid[rt1] === UNKNOWN) {
								grid[rt1] = GRASS;
								changed = 1;
							}
						}
					}
				}
			}
			return changed;
		}

		return 0;
	}

	function augmentPlacedTent(tentIdx: number): boolean {
		const cellIdx = placedTentCells[tentIdx];
		const base = cellIdx * 4;
		const cnt = cellAdjTreeCount[cellIdx];
		for (let k = 0; k < cnt; k++) {
			const t = cellAdjTrees[base + k];
			if (visitedTree[t] === treeStamp) continue;
			visitedTree[t] = treeStamp;
			const owner = matchTreeToTentIdx[t];
			if (owner === -1 || augmentPlacedTent(owner)) {
				matchTreeToTentIdx[t] = tentIdx;
				return true;
			}
		}
		return false;
	}

	function checkPlacedTentsMatchable(placedCount: number): boolean {
		if (placedCount === 0) return true;
		matchTreeToTentIdx.fill(-1);
		for (let i = 0; i < placedCount; i++) {
			treeStamp++;
			if (!augmentPlacedTent(i)) {
				return false;
			}
		}
		return true;
	}

	function augmentTreeToAvailable(treeIdx: number, grid: Int8Array): boolean {
		const base = treeIdx * 4;
		const cnt = treeAdjCount[treeIdx];
		for (let k = 0; k < cnt; k++) {
			const cellIdx = treeAdjCells[base + k];
			if (grid[cellIdx] === GRASS || visitedCell[cellIdx] === cellStamp) continue;
			visitedCell[cellIdx] = cellStamp;
			const owner = matchCellToTree[cellIdx];
			if (owner === -1 || augmentTreeToAvailable(owner, grid)) {
				matchCellToTree[cellIdx] = treeIdx;
				return true;
			}
		}
		return false;
	}

	function checkAllTreesMatchable(grid: Int8Array): boolean {
		matchCellToTree.fill(-1);
		for (let t = 0; t < K; t++) {
			cellStamp++;
			if (!augmentTreeToAvailable(t, grid)) {
				return false;
			}
		}
		return true;
	}

	/**
	 * Iterative fixed-point constraint propagator.
	 * Returns -1 on contradiction, 1 on complete solved board, 0 on undecided.
	 */
	function propagate(grid: Int8Array): number {
		treeMatched.fill(0);
		tentMatched.fill(0);

		let changed = true;
		while (changed) {
			changed = false;

			// 1 & 2. Row and column count + 1D run packing bounds
			for (let r = 0; r < N; r++) {
				const res = propagateLine(grid, r, true, rowClues[r]);
				if (res < 0) return -1;
				if (res > 0) changed = true;
			}
			for (let c = 0; c < N; c++) {
				const res = propagateLine(grid, c, false, colClues[c]);
				if (res < 0) return -1;
				if (res > 0) changed = true;
			}

			// 3. Tree adjacency forcing + forced bipartite unit propagation
			for (let t = 0; t < K; t++) {
				if (treeMatched[t] === 1) continue;
				const base = t * 4;
				const cnt = treeAdjCount[t];
				let adjTents = 0;
				let adjUnknown = 0;
				let lastTentIdx = -1;
				let u0 = -1;
				let u1 = -1;

				for (let k = 0; k < cnt; k++) {
					const cIdx = treeAdjCells[base + k];
					const state = grid[cIdx];
					if (state === TENT) {
						if (tentMatched[cIdx] === 0) {
							adjTents++;
							lastTentIdx = cIdx;
						}
					} else if (state === UNKNOWN) {
						if (adjUnknown === 0) u0 = cIdx;
						else if (adjUnknown === 1) u1 = cIdx;
						adjUnknown++;
					}
				}

				const avail = adjTents + adjUnknown;
				if (avail === 0) return -1;

				if (avail === 1) {
					if (adjTents === 1) {
						treeMatched[t] = 1;
						tentMatched[lastTentIdx] = 1;
						changed = true;
					} else {
						if (!placeTent(grid, u0)) return -1;
						treeMatched[t] = 1;
						tentMatched[u0] = 1;
						changed = true;
					}
				} else if (adjTents === 0 && adjUnknown === 2) {
					// L-shaped pair around tree t forces shared diagonal corner to be GRASS
					const r1 = (u0 / N) | 0;
					const c1 = u0 % N;
					const r2 = (u1 / N) | 0;
					const c2 = u1 % N;
					if (r1 !== r2 && c1 !== c2) {
						const cornerIdx = (r1 + r2 - treeRow[t]) * N + (c1 + c2 - treeCol[t]);
						if (grid[cornerIdx] === TENT) return -1;
						if (grid[cornerIdx] === UNKNOWN) {
							grid[cornerIdx] = GRASS;
							changed = true;
						}
					}
				}
			}

			// Dual forced matching for placed tents + dead unknown pruning + total tent count
			let totalPlaced = 0;
			let totalUnknown = 0;
			for (let idx = 0; idx < totalCells; idx++) {
				const state = grid[idx];
				if (state === TENT) {
					totalPlaced++;
					if (tentMatched[idx] === 0) {
						const base = idx * 4;
						const cnt = cellAdjTreeCount[idx];
						let openTrees = 0;
						let lastTree = -1;
						for (let k = 0; k < cnt; k++) {
							const t = cellAdjTrees[base + k];
							if (treeMatched[t] === 0) {
								openTrees++;
								lastTree = t;
							}
						}
						if (openTrees === 0) return -1;
						if (openTrees === 1) {
							treeMatched[lastTree] = 1;
							tentMatched[idx] = 1;
							changed = true;
						}
					}
				} else if (state === UNKNOWN) {
					const base = idx * 4;
					const cnt = cellAdjTreeCount[idx];
					let hasOpenTree = false;
					for (let k = 0; k < cnt; k++) {
						if (treeMatched[cellAdjTrees[base + k]] === 0) {
							hasOpenTree = true;
							break;
						}
					}
					if (!hasOpenTree) {
						grid[idx] = GRASS;
						changed = true;
					} else {
						totalUnknown++;
					}
				}
			}

			// 4. Total tent count check
			if (totalPlaced > K || totalPlaced + totalUnknown < K) return -1;
			if (totalPlaced === K && totalUnknown > 0) {
				for (let idx = 0; idx < totalCells; idx++) {
					if (grid[idx] === UNKNOWN) {
						grid[idx] = GRASS;
					}
				}
				changed = true;
			}
		}

		// Collect placed tents and remaining unknowns
		let placedCount = 0;
		let unknownCount = 0;
		for (let idx = 0; idx < totalCells; idx++) {
			const state = grid[idx];
			if (state === TENT) {
				if (placedCount >= K) return -1;
				placedTentCells[placedCount++] = idx;
			} else if (state === UNKNOWN) {
				unknownCount++;
			}
		}

		if (placedCount + unknownCount < K) return -1;

		// 5. Bipartite matching feasibility checks
		if (!checkPlacedTentsMatchable(placedCount)) return -1;
		if (!checkAllTreesMatchable(grid)) return -1;

		if (unknownCount === 0) {
			return placedCount === K ? 1 : -1;
		}

		return 0;
	}

	function selectBranchCell(grid: Int8Array): number {
		// Compute per-line remaining tent counts and unknown counts
		for (let i = 0; i < N; i++) {
			rowRem[i] = rowClues[i];
			rowUnk[i] = 0;
			colRem[i] = colClues[i];
			colUnk[i] = 0;
		}

		for (let r = 0; r < N; r++) {
			const base = r * N;
			for (let c = 0; c < N; c++) {
				const state = grid[base + c];
				if (state === TENT) {
					rowRem[r]--;
					colRem[c]--;
				} else if (state === UNKNOWN) {
					rowUnk[r]++;
					colUnk[c]++;
				}
			}
		}

		const cellScore = (idx: number): number => {
			const r = (idx / N) | 0;
			const c = idx % N;
			const rs = rowRem[r] > 0 ? rowUnk[r] - rowRem[r] : N + 1;
			const cs = colRem[c] > 0 ? colUnk[c] - colRem[c] : N + 1;
			const slack = Math.min(rs, cs);

			let unkNeighbors = 0;
			const base = idx * 8;
			const cnt = cellNeighbor8Count[idx];
			for (let k = 0; k < cnt; k++) {
				if (grid[cellNeighbors8[base + k]] === UNKNOWN) unkNeighbors++;
			}
			// Smaller slack first; tie-break by more unknown 8-neighbors (stronger pruning on TENT)
			return slack * 16 - unkNeighbors;
		};

		// Priority 1: unpaired tree with fewest UNKNOWN orthogonal neighbors (min >= 2)
		let bestTreeUnknowns = 5;
		let bestTreeCell = -1;
		let bestTreeCellScore = 1_000_000;

		for (let t = 0; t < K; t++) {
			if (treeMatched[t] === 1) continue;
			const base = t * 4;
			const cnt = treeAdjCount[t];
			let adjUnmatchedTents = 0;
			let adjUnknown = 0;
			for (let k = 0; k < cnt; k++) {
				const cIdx = treeAdjCells[base + k];
				const state = grid[cIdx];
				if (state === TENT && tentMatched[cIdx] === 0) {
					adjUnmatchedTents++;
					break;
				}
				if (state === UNKNOWN) {
					adjUnknown++;
				}
			}

			if (adjUnmatchedTents === 0 && adjUnknown >= 2 && adjUnknown <= bestTreeUnknowns) {
				for (let k = 0; k < cnt; k++) {
					const cIdx = treeAdjCells[base + k];
					if (grid[cIdx] !== UNKNOWN) continue;
					const sc = cellScore(cIdx);
					if (adjUnknown < bestTreeUnknowns || sc < bestTreeCellScore) {
						bestTreeUnknowns = adjUnknown;
						bestTreeCell = cIdx;
						bestTreeCellScore = sc;
					}
				}
			}
		}

		// Priority 2: UNKNOWN cell in the tightest row/column
		let bestGlobalCell = -1;
		let bestGlobalSlack = N + 2;
		let bestGlobalScore = 1_000_000;

		for (let idx = 0; idx < totalCells; idx++) {
			if (grid[idx] !== UNKNOWN) continue;
			const r = (idx / N) | 0;
			const c = idx % N;
			const rs = rowRem[r] > 0 ? rowUnk[r] - rowRem[r] : N + 1;
			const cs = colRem[c] > 0 ? colUnk[c] - colRem[c] : N + 1;
			const slack = Math.min(rs, cs);
			const sc = cellScore(idx);
			if (sc < bestGlobalScore) {
				bestGlobalScore = sc;
				bestGlobalSlack = slack;
				bestGlobalCell = idx;
			}
		}

		if (bestTreeUnknowns === 2 && bestTreeCell !== -1) {
			return bestTreeCell;
		}
		if (bestGlobalSlack <= 1 && bestGlobalCell !== -1) {
			return bestGlobalCell;
		}
		return bestTreeCell !== -1 ? bestTreeCell : bestGlobalCell;
	}

	const solutions: CellCoord[][] = [];
	let nodes = 0;
	let aborted = false;

	function search(grid: Int8Array): void {
		if (solutions.length >= maxSolutions || aborted) return;
		if (maxNodes !== undefined) {
			if (nodes >= maxNodes) {
				aborted = true;
				return;
			}
			nodes++;
		}

		const status = propagate(grid);
		if (status < 0) return;

		if (status > 0) {
			const sol: CellCoord[] = [];
			for (let idx = 0; idx < totalCells; idx++) {
				if (grid[idx] === TENT) {
					sol.push({ row: (idx / N) | 0, col: idx % N });
				}
			}
			solutions.push(sol);
			return;
		}

		const branchIdx = selectBranchCell(grid);
		if (branchIdx === -1) return;

		// Branch 1: TENT
		const tentBranch = grid.slice();
		if (placeTent(tentBranch, branchIdx)) {
			search(tentBranch);
		}
		if (solutions.length >= maxSolutions || aborted) return;

		// Branch 2: GRASS (reuse current grid buffer safely)
		grid[branchIdx] = GRASS;
		search(grid);
	}

	search(initialGrid);

	return {
		solutions,
		isUnique: !aborted && solutions.length === 1,
	};
}
