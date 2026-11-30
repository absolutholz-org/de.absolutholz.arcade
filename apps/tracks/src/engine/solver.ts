import type { Direction, PathStep, StaticPuzzleDefinition, TrackType } from './types.ts';
import { DIRECTION_DELTA, getTrackTypeFromDirections, OPPOSITE_DIRECTION, TRACK_DIRECTIONS } from './validator.ts';

type SolvablePuzzle = Pick<StaticPuzzleDefinition, 'size' | 'rowClues' | 'colClues' | 'start' | 'end' | 'fixedCells'>;

const DIRECTIONS: Direction[] = ['N', 'E', 'S', 'W'];
const DIR_INDEX: Record<Direction, number> = { N: 0, E: 1, S: 2, W: 3 };

const UNKNOWN = 0;
const TRACK = 1;
const CROSS = 2;

const CELL_UNKNOWN = 0;
const CELL_IN_PATH = 1;
const CELL_EMPTY = 2;

interface InternalSolveOptions {
	maxSolutions: number;
	maxNodes?: number;
}

interface InternalSolveResult {
	count: number;
	firstSolution: PathStep[] | null;
	aborted: boolean;
}

function isBorderSide(size: number, row: number, col: number, dir: Direction): boolean {
	const nr = row + DIRECTION_DELTA[dir].dRow;
	const nc = col + DIRECTION_DELTA[dir].dCol;
	return nr < 0 || nr >= size || nc < 0 || nc >= size;
}

function runSolver(puzzle: SolvablePuzzle, options: InternalSolveOptions): InternalSolveResult {
	const { size, rowClues, colClues, start, end, fixedCells } = puzzle;

	if (size < 2 || rowClues.length !== size || colClues.length !== size) {
		return { count: 0, firstSolution: null, aborted: false };
	}

	let totalRowClues = 0;
	let totalColClues = 0;
	for (let i = 0; i < size; i++) {
		if (rowClues[i] < 0 || rowClues[i] > size || colClues[i] < 0 || colClues[i] > size) {
			return { count: 0, firstSolution: null, aborted: false };
		}
		totalRowClues += rowClues[i];
		totalColClues += colClues[i];
	}

	if (totalRowClues !== totalColClues || totalRowClues < 2) {
		return { count: 0, firstSolution: null, aborted: false };
	}

	if (
		start.row < 0 ||
		start.row >= size ||
		start.col < 0 ||
		start.col >= size ||
		end.row < 0 ||
		end.row >= size ||
		end.col < 0 ||
		end.col >= size
	) {
		return { count: 0, firstSolution: null, aborted: false };
	}

	const startIdx = start.row * size + start.col;
	const endIdx = end.row * size + end.col;
	if (startIdx === endIdx) {
		return { count: 0, firstSolution: null, aborted: false };
	}

	if (!isBorderSide(size, start.row, start.col, start.side) || !isBorderSide(size, end.row, end.col, end.side)) {
		return { count: 0, firstSolution: null, aborted: false };
	}

	const totalSteps = totalRowClues;
	const numCells = size * size;
	const numH = size * (size - 1);
	const numV = (size - 1) * size;
	const numInternal = numH + numV;
	const startGateEdge = numInternal;
	const endGateEdge = numInternal + 1;
	const borderCrossEdge = numInternal + 2;
	const numEdges = numInternal + 3;

	// Precompute edge endpoints and cell adjacency tables
	const edgeU = new Int16Array(numInternal);
	const edgeV = new Int16Array(numInternal);
	for (let r = 0; r < size; r++) {
		for (let c = 0; c < size - 1; c++) {
			const e = r * (size - 1) + c;
			edgeU[e] = r * size + c;
			edgeV[e] = r * size + (c + 1);
		}
	}
	for (let r = 0; r < size - 1; r++) {
		for (let c = 0; c < size; c++) {
			const e = numH + r * size + c;
			edgeU[e] = r * size + c;
			edgeV[e] = (r + 1) * size + c;
		}
	}

	const cellEdges = new Int16Array(numCells * 4);
	const cellNeighbors = new Int16Array(numCells * 4);
	for (let r = 0; r < size; r++) {
		for (let c = 0; c < size; c++) {
			const idx = r * size + c;
			const base = idx * 4;

			// N (0)
			if (r === 0) {
				cellEdges[base + 0] = borderCrossEdge;
				cellNeighbors[base + 0] = -1;
			} else {
				cellEdges[base + 0] = numH + (r - 1) * size + c;
				cellNeighbors[base + 0] = (r - 1) * size + c;
			}

			// E (1)
			if (c === size - 1) {
				cellEdges[base + 1] = borderCrossEdge;
				cellNeighbors[base + 1] = -1;
			} else {
				cellEdges[base + 1] = r * (size - 1) + c;
				cellNeighbors[base + 1] = r * size + (c + 1);
			}

			// S (2)
			if (r === size - 1) {
				cellEdges[base + 2] = borderCrossEdge;
				cellNeighbors[base + 2] = -1;
			} else {
				cellEdges[base + 2] = numH + r * size + c;
				cellNeighbors[base + 2] = (r + 1) * size + c;
			}

			// W (3)
			if (c === 0) {
				cellEdges[base + 3] = borderCrossEdge;
				cellNeighbors[base + 3] = -1;
			} else {
				cellEdges[base + 3] = r * (size - 1) + (c - 1);
				cellNeighbors[base + 3] = r * size + (c - 1);
			}
		}
	}

	cellEdges[startIdx * 4 + DIR_INDEX[start.side]] = startGateEdge;
	cellEdges[endIdx * 4 + DIR_INDEX[end.side]] = endGateEdge;

	// Initial state
	const initCells = new Uint8Array(numCells);
	const initEdges = new Uint8Array(numEdges);
	initEdges[startGateEdge] = TRACK;
	initEdges[endGateEdge] = TRACK;
	initEdges[borderCrossEdge] = CROSS;

	initCells[startIdx] = CELL_IN_PATH;
	initCells[endIdx] = CELL_IN_PATH;

	// Apply fixed cells and verify immediate edge consistency
	for (const f of fixedCells) {
		if (f.row < 0 || f.row >= size || f.col < 0 || f.col >= size) {
			return { count: 0, firstSolution: null, aborted: false };
		}
		const idx = f.row * size + f.col;
		initCells[idx] = CELL_IN_PATH;

		const [d1, d2] = TRACK_DIRECTIONS[f.track];
		const base = idx * 4;
		for (let d = 0; d < 4; d++) {
			const dir = DIRECTIONS[d];
			const e = cellEdges[base + d];
			const desired = dir === d1 || dir === d2 ? TRACK : CROSS;
			const existing = initEdges[e];
			if (existing !== UNKNOWN && existing !== desired) {
				return { count: 0, firstSolution: null, aborted: false };
			}
			initEdges[e] = desired;
		}
	}

	// Reusable scratch buffers for fixed-point propagation
	const cellTrackDeg = new Uint8Array(numCells);
	const cellUnknownDeg = new Uint8Array(numCells);
	const rowInPath = new Int8Array(size);
	const rowUnknown = new Int8Array(size);
	const colInPath = new Int8Array(size);
	const colUnknown = new Int8Array(size);
	const ufParent = new Int16Array(numCells);
	const ufSize = new Int16Array(numCells);
	const bfsVisited = new Uint8Array(numCells);
	const bfsQueue = new Int16Array(numCells);

	function ufFind(x: number): number {
		let root = x;
		while (ufParent[root] !== root) {
			root = ufParent[root];
		}
		let curr = x;
		while (curr !== root) {
			const next = ufParent[curr];
			ufParent[curr] = root;
			curr = next;
		}
		return root;
	}

	function ufUnion(ra: number, rb: number): void {
		if (ufSize[ra] < ufSize[rb]) {
			ufParent[ra] = rb;
			ufSize[rb] += ufSize[ra];
		} else {
			ufParent[rb] = ra;
			ufSize[ra] += ufSize[rb];
		}
	}

	function propagate(cells: Uint8Array, edges: Uint8Array): boolean {
		rowInPath.fill(0);
		rowUnknown.fill(0);
		colInPath.fill(0);
		colUnknown.fill(0);

		for (let idx = 0; idx < numCells; idx++) {
			ufParent[idx] = idx;
			ufSize[idx] = 1;

			const r = (idx / size) | 0;
			const c = idx % size;
			const st = cells[idx];
			if (st === CELL_IN_PATH) {
				rowInPath[r]++;
				colInPath[c]++;
			} else if (st === CELL_UNKNOWN) {
				rowUnknown[r]++;
				colUnknown[c]++;
			}

			const base = idx * 4;
			let t = 0;
			let u = 0;
			for (let d = 0; d < 4; d++) {
				const est = edges[cellEdges[base + d]];
				if (est === TRACK) t++;
				else if (est === UNKNOWN) u++;
			}
			if (t > 2) return false;
			cellTrackDeg[idx] = t;
			cellUnknownDeg[idx] = u;
		}

		for (let i = 0; i < size; i++) {
			if (rowInPath[i] > rowClues[i] || rowInPath[i] + rowUnknown[i] < rowClues[i]) {
				return false;
			}
			if (colInPath[i] > colClues[i] || colInPath[i] + colUnknown[i] < colClues[i]) {
				return false;
			}
		}

		for (let e = 0; e < numInternal; e++) {
			if (edges[e] !== TRACK) continue;
			const ru = ufFind(edgeU[e]);
			const rv = ufFind(edgeV[e]);
			if (ru === rv) return false;
			ufUnion(ru, rv);
		}

		if (ufFind(startIdx) === ufFind(endIdx) && ufSize[ufFind(startIdx)] !== totalSteps) {
			return false;
		}

		let changed = false;

		const setCell = (idx: number, val: number): boolean => {
			const cur = cells[idx];
			if (cur === val) return true;
			if (cur !== CELL_UNKNOWN) return false;
			cells[idx] = val;
			changed = true;

			const r = (idx / size) | 0;
			const c = idx % size;
			rowUnknown[r]--;
			colUnknown[c]--;
			if (val === CELL_IN_PATH) {
				rowInPath[r]++;
				colInPath[c]++;
				if (rowInPath[r] > rowClues[r] || colInPath[c] > colClues[c]) {
					return false;
				}
			} else {
				if (rowInPath[r] + rowUnknown[r] < rowClues[r] || colInPath[c] + colUnknown[c] < colClues[c]) {
					return false;
				}
			}
			return true;
		};

		const setEdge = (e: number, val: number): boolean => {
			const cur = edges[e];
			if (cur === val) return true;
			if (cur !== UNKNOWN) return false;
			edges[e] = val;
			changed = true;

			const u = edgeU[e];
			const v = edgeV[e];
			cellUnknownDeg[u]--;
			cellUnknownDeg[v]--;

			if (val === TRACK) {
				cellTrackDeg[u]++;
				cellTrackDeg[v]++;
				if (cellTrackDeg[u] > 2 || cellTrackDeg[v] > 2) {
					return false;
				}
				const ru = ufFind(u);
				const rv = ufFind(v);
				if (ru === rv) {
					return false;
				}
				ufUnion(ru, rv);
				const rStart = ufFind(startIdx);
				if (rStart === ufFind(endIdx) && ufSize[rStart] !== totalSteps) {
					return false;
				}
				if (!setCell(u, CELL_IN_PATH) || !setCell(v, CELL_IN_PATH)) {
					return false;
				}
			}
			return true;
		};

		let outerChanged = true;
		while (outerChanged) {
			outerChanged = false;

			// Phase A: Cell degree & row/col clue fixed point
			let localChanged = true;
			while (localChanged) {
				localChanged = false;
				changed = false;

				for (let idx = 0; idx < numCells; idx++) {
					let st = cells[idx];
					const t = cellTrackDeg[idx];
					const u = cellUnknownDeg[idx];
					if (t > 2) return false;

					if (st === CELL_UNKNOWN) {
						if (t >= 1) {
							if (!setCell(idx, CELL_IN_PATH)) return false;
							st = CELL_IN_PATH;
						} else if (u <= 1) {
							if (!setCell(idx, CELL_EMPTY)) return false;
							st = CELL_EMPTY;
						}
					}

					if (st === CELL_EMPTY) {
						if (t > 0) return false;
						if (u > 0) {
							const base = idx * 4;
							for (let d = 0; d < 4; d++) {
								const e = cellEdges[base + d];
								if (edges[e] === UNKNOWN && !setEdge(e, CROSS)) return false;
							}
						}
					} else if (st === CELL_IN_PATH) {
						if (t + u < 2) return false;
						if (u > 0) {
							if (t === 2) {
								const base = idx * 4;
								for (let d = 0; d < 4; d++) {
									const e = cellEdges[base + d];
									if (edges[e] === UNKNOWN && !setEdge(e, CROSS)) return false;
								}
							} else if (t + u === 2) {
								const base = idx * 4;
								for (let d = 0; d < 4; d++) {
									const e = cellEdges[base + d];
									if (edges[e] === UNKNOWN && !setEdge(e, TRACK)) return false;
								}
							}
						}
					}
				}

				for (let r = 0; r < size; r++) {
					const clue = rowClues[r];
					const inP = rowInPath[r];
					const unk = rowUnknown[r];
					if (inP > clue || inP + unk < clue) return false;
					if (unk > 0) {
						if (inP === clue) {
							const rowOff = r * size;
							for (let c = 0; c < size; c++) {
								if (cells[rowOff + c] === CELL_UNKNOWN && !setCell(rowOff + c, CELL_EMPTY)) {
									return false;
								}
							}
						} else if (inP + unk === clue) {
							const rowOff = r * size;
							for (let c = 0; c < size; c++) {
								if (cells[rowOff + c] === CELL_UNKNOWN && !setCell(rowOff + c, CELL_IN_PATH)) {
									return false;
								}
							}
						}
					}
				}

				for (let c = 0; c < size; c++) {
					const clue = colClues[c];
					const inP = colInPath[c];
					const unk = colUnknown[c];
					if (inP > clue || inP + unk < clue) return false;
					if (unk > 0) {
						if (inP === clue) {
							for (let r = 0; r < size; r++) {
								const idx = r * size + c;
								if (cells[idx] === CELL_UNKNOWN && !setCell(idx, CELL_EMPTY)) {
									return false;
								}
							}
						} else if (inP + unk === clue) {
							for (let r = 0; r < size; r++) {
								const idx = r * size + c;
								if (cells[idx] === CELL_UNKNOWN && !setCell(idx, CELL_IN_PATH)) {
									return false;
								}
							}
						}
					}
				}

				if (changed) {
					localChanged = true;
				}
			}

			// Phase B: Union-Find subtour & premature start-end closure guard
			changed = false;
			const rStart = ufFind(startIdx);
			const rEnd = ufFind(endIdx);

			if (rStart === rEnd) {
				if (ufSize[rStart] !== totalSteps) return false;
				for (let idx = 0; idx < numCells; idx++) {
					if (ufFind(idx) !== rStart) {
						if (cells[idx] === CELL_IN_PATH) return false;
						if (cells[idx] === CELL_UNKNOWN && !setCell(idx, CELL_EMPTY)) return false;
					}
				}
				for (let e = 0; e < numInternal; e++) {
					if (edges[e] === UNKNOWN && !setEdge(e, CROSS)) return false;
				}
			} else {
				const rStartSize = ufSize[rStart];
				const rEndSize = ufSize[rEnd];
				for (let e = 0; e < numInternal; e++) {
					if (edges[e] !== UNKNOWN) continue;
					const ru = ufFind(edgeU[e]);
					const rv = ufFind(edgeV[e]);
					if (ru === rv) {
						if (!setEdge(e, CROSS)) return false;
					} else if (
						((ru === rStart && rv === rEnd) || (ru === rEnd && rv === rStart)) &&
						rStartSize + rEndSize < totalSteps
					) {
						if (!setEdge(e, CROSS)) return false;
					}
				}

				for (let idx = 0; idx < numCells; idx++) {
					if (cells[idx] !== CELL_UNKNOWN || cellTrackDeg[idx] !== 0 || cellUnknownDeg[idx] !== 2) {
						continue;
					}
					const base = idx * 4;
					let n1 = -1;
					let n2 = -1;
					for (let d = 0; d < 4; d++) {
						const e = cellEdges[base + d];
						if (edges[e] === UNKNOWN) {
							if (n1 === -1) n1 = cellNeighbors[base + d];
							else n2 = cellNeighbors[base + d];
						}
					}
					if (n1 !== -1 && n2 !== -1) {
						const r1 = ufFind(n1);
						const r2 = ufFind(n2);
						if (
							r1 === r2 ||
							(((r1 === rStart && r2 === rEnd) || (r1 === rEnd && r2 === rStart)) &&
								rStartSize + rEndSize + 1 < totalSteps)
						) {
							if (!setCell(idx, CELL_EMPTY)) return false;
						}
					}
				}
			}

			if (changed) {
				outerChanged = true;
				continue;
			}

			// Phase C: BFS reachability from start through non-EMPTY cells via non-CROSS edges
			bfsVisited.fill(0);
			let qHead = 0;
			let qTail = 0;
			bfsVisited[startIdx] = 1;
			bfsQueue[qTail++] = startIdx;

			while (qHead < qTail) {
				const u = bfsQueue[qHead++];
				const base = u * 4;
				for (let d = 0; d < 4; d++) {
					const e = cellEdges[base + d];
					if (e >= numInternal || edges[e] === CROSS) continue;
					const v = cellNeighbors[base + d];
					if (bfsVisited[v] || cells[v] === CELL_EMPTY) continue;
					bfsVisited[v] = 1;
					bfsQueue[qTail++] = v;
				}
			}

			if (!bfsVisited[endIdx] || qTail < totalSteps) {
				return false;
			}

			for (let idx = 0; idx < numCells; idx++) {
				if (!bfsVisited[idx]) {
					if (cells[idx] === CELL_IN_PATH) return false;
					if (cells[idx] === CELL_UNKNOWN && !setCell(idx, CELL_EMPTY)) return false;
				}
			}

			if (changed) {
				outerChanged = true;
			}
		}

		return true;
	}

	function extractPath(edges: Uint8Array): PathStep[] | null {
		const sol: PathStep[] = [];
		let currIdx = startIdx;
		let enterFrom: Direction = start.side;

		for (let step = 0; step < totalSteps; step++) {
			const r = (currIdx / size) | 0;
			const c = currIdx % size;
			const enterIdx = DIR_INDEX[enterFrom];
			const base = currIdx * 4;

			let exitDirIdx = -1;
			for (let d = 0; d < 4; d++) {
				if (d === enterIdx) continue;
				if (edges[cellEdges[base + d]] === TRACK) {
					exitDirIdx = d;
					break;
				}
			}
			if (exitDirIdx === -1) return null;

			const exitTo = DIRECTIONS[exitDirIdx];
			const track: TrackType | null = getTrackTypeFromDirections(enterFrom, exitTo);
			if (!track) return null;

			sol.push({ row: r, col: c, track, enterFrom, exitTo });

			if (currIdx === endIdx && exitTo === end.side) {
				return sol.length === totalSteps ? sol : null;
			}

			const nextIdx = cellNeighbors[base + exitDirIdx];
			if (nextIdx === -1) return null;
			currIdx = nextIdx;
			enterFrom = OPPOSITE_DIRECTION[exitTo];
		}

		return null;
	}

	function selectBranchEdge(cells: Uint8Array, edges: Uint8Array): number {
		let bestEdge = -1;
		let bestScore = 0x7fffffff;
		const rStart = ufFind(startIdx);
		const rEnd = ufFind(endIdx);

		for (let e = 0; e < numInternal; e++) {
			if (edges[e] !== UNKNOWN) continue;
			const u = edgeU[e];
			const v = edgeV[e];
			const uIn = cells[u] === CELL_IN_PATH;
			const vIn = cells[v] === CELL_IN_PATH;
			const uDeg1 = uIn && cellTrackDeg[u] === 1;
			const vDeg1 = vIn && cellTrackDeg[v] === 1;

			let score: number;
			if (uDeg1 && vDeg1) {
				score = Math.min(cellUnknownDeg[u], cellUnknownDeg[v]);
			} else if (uDeg1 || vDeg1) {
				const deg1Cell = uDeg1 ? u : v;
				const otherCell = uDeg1 ? v : u;
				const comp = ufFind(deg1Cell);
				const terminalBonus = comp === rStart || comp === rEnd ? 0 : 4;
				const otherPenalty = (cells[otherCell] === CELL_IN_PATH ? 0 : 10) + cellUnknownDeg[otherCell];
				score = 100 + cellUnknownDeg[deg1Cell] * 30 + terminalBonus + otherPenalty;
			} else if (uIn || vIn) {
				const minUnk =
					uIn && vIn
						? Math.min(cellUnknownDeg[u], cellUnknownDeg[v])
						: uIn
							? cellUnknownDeg[u]
							: cellUnknownDeg[v];
				score = 1000 + minUnk * 20 + (uIn && vIn ? 0 : 10);
			} else {
				const ur = (u / size) | 0;
				const uc = u % size;
				const vr = (v / size) | 0;
				const vc = v % size;
				const uRowNeed = rowClues[ur] - rowInPath[ur];
				const uColNeed = colClues[uc] - colInPath[uc];
				const vRowNeed = rowClues[vr] - rowInPath[vr];
				const vColNeed = colClues[vc] - colInPath[vc];
				const tight = Math.min(
					uRowNeed,
					rowUnknown[ur] - uRowNeed,
					uColNeed,
					colUnknown[uc] - uColNeed,
					vRowNeed,
					rowUnknown[vr] - vRowNeed,
					vColNeed,
					colUnknown[vc] - vColNeed,
				);
				score = 10000 + tight * 20 + cellUnknownDeg[u] + cellUnknownDeg[v];
			}

			if (score < bestScore) {
				bestScore = score;
				bestEdge = e;
			}
		}

		return bestEdge;
	}

	let solutionsCount = 0;
	let firstSolution: PathStep[] | null = null;
	let nodesVisited = 0;
	let aborted = false;

	function dfs(cells: Uint8Array, edges: Uint8Array): void {
		if (aborted || solutionsCount >= options.maxSolutions) {
			return;
		}
		nodesVisited++;
		if (options.maxNodes !== undefined && nodesVisited > options.maxNodes) {
			aborted = true;
			return;
		}

		if (!propagate(cells, edges)) {
			return;
		}

		const branchEdge = selectBranchEdge(cells, edges);
		if (branchEdge === -1) {
			const sol = extractPath(edges);
			if (!sol) return;
			solutionsCount++;
			if (!firstSolution) {
				firstSolution = sol;
			}
			return;
		}

		// Branch 1: TRACK
		const trackCells = cells.slice();
		const trackEdges = edges.slice();
		trackEdges[branchEdge] = TRACK;
		dfs(trackCells, trackEdges);

		if (aborted || solutionsCount >= options.maxSolutions) {
			return;
		}

		// Branch 2: CROSS (reuse current buffers in place)
		edges[branchEdge] = CROSS;
		dfs(cells, edges);
	}

	dfs(initCells, initEdges);

	return {
		count: solutionsCount,
		firstSolution,
		aborted,
	};
}

export function solveTracksPuzzle(puzzle: SolvablePuzzle): PathStep[] | null {
	return runSolver(puzzle, { maxSolutions: 1 }).firstSolution;
}

export function countTracksSolutions(puzzle: SolvablePuzzle, maxSolutions = 2, maxNodes?: number): number {
	const result = runSolver(puzzle, { maxSolutions, maxNodes });
	if (result.aborted) {
		return maxSolutions;
	}
	return result.count;
}

export function hasUniqueSolution(puzzle: SolvablePuzzle, maxNodes?: number): boolean {
	return countTracksSolutions(puzzle, 2, maxNodes) === 1;
}
