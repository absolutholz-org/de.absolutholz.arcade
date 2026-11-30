import type { BoardState, Bridge, BridgeOrientation } from './types.ts';

export interface BridgesSolverResult {
	solutions: Bridge[][];
	isUnique: boolean;
	aborted: boolean;
}

interface CandidateEdge {
	u: number;
	v: number;
	orientation: BridgeOrientation;
	xMin: number;
	xMax: number;
	yMin: number;
	yMax: number;
}

interface SolverGraph {
	n: number;
	eCount: number;
	targets: Int8Array;
	islandIds: string[];
	edges: CandidateEdge[];
	incident: number[][];
	conflicts: number[][];
}

function buildSolverGraph(board: Pick<BoardState, 'width' | 'height' | 'islands'>): SolverGraph | null {
	const { islands } = board;
	const n = islands.length;
	const targets = new Int8Array(n);
	const islandIds: string[] = new Array(n);

	for (let i = 0; i < n; i++) {
		const target = islands[i].target;
		if (target < 0 || target > 8 || !Number.isInteger(target)) {
			return null;
		}
		targets[i] = target;
		islandIds[i] = islands[i].id;
	}

	const edges: CandidateEdge[] = [];
	const incident: number[][] = Array.from({ length: n }, () => []);

	// Group by row (y) to find nearest horizontal neighbors
	const byRow = new Map<number, number[]>();
	// Group by column (x) to find nearest vertical neighbors
	const byCol = new Map<number, number[]>();

	for (let i = 0; i < n; i++) {
		const { x, y } = islands[i];
		let row = byRow.get(y);
		if (!row) {
			row = [];
			byRow.set(y, row);
		}
		row.push(i);

		let col = byCol.get(x);
		if (!col) {
			col = [];
			byCol.set(x, col);
		}
		col.push(i);
	}

	const horizontalIndices: number[] = [];
	const verticalIndices: number[] = [];

	for (const row of byRow.values()) {
		if (row.length < 2) continue;
		row.sort((a, b) => islands[a].x - islands[b].x);
		for (let i = 0; i < row.length - 1; i++) {
			const u = row[i];
			const v = row[i + 1];
			if (islands[u].x === islands[v].x) {
				// Duplicate coordinate is invalid
				return null;
			}
			const edgeIdx = edges.length;
			edges.push({
				u,
				v,
				orientation: 'horizontal',
				xMin: islands[u].x,
				xMax: islands[v].x,
				yMin: islands[u].y,
				yMax: islands[u].y,
			});
			incident[u].push(edgeIdx);
			incident[v].push(edgeIdx);
			horizontalIndices.push(edgeIdx);
		}
	}

	for (const col of byCol.values()) {
		if (col.length < 2) continue;
		col.sort((a, b) => islands[a].y - islands[b].y);
		for (let i = 0; i < col.length - 1; i++) {
			const u = col[i];
			const v = col[i + 1];
			if (islands[u].y === islands[v].y) {
				return null;
			}
			const edgeIdx = edges.length;
			edges.push({
				u,
				v,
				orientation: 'vertical',
				xMin: islands[u].x,
				xMax: islands[u].x,
				yMin: islands[u].y,
				yMax: islands[v].y,
			});
			incident[u].push(edgeIdx);
			incident[v].push(edgeIdx);
			verticalIndices.push(edgeIdx);
		}
	}

	const eCount = edges.length;
	const conflicts: number[][] = Array.from({ length: eCount }, () => []);

	for (let hi = 0; hi < horizontalIndices.length; hi++) {
		const hIdx = horizontalIndices[hi];
		const h = edges[hIdx];
		const yH = h.yMin;
		for (let vi = 0; vi < verticalIndices.length; vi++) {
			const vIdx = verticalIndices[vi];
			const v = edges[vIdx];
			const xV = v.xMin;
			if (h.xMin < xV && xV < h.xMax && v.yMin < yH && yH < v.yMax) {
				conflicts[hIdx].push(vIdx);
				conflicts[vIdx].push(hIdx);
			}
		}
	}

	return { n, eCount, targets, islandIds, edges, incident, conflicts };
}

function findRoot(parent: Int32Array, x: number): number {
	let r = x;
	while (parent[r] !== r) {
		r = parent[r];
	}
	let cur = x;
	while (parent[cur] !== r) {
		const next = parent[cur];
		parent[cur] = r;
		cur = next;
	}
	return r;
}

/**
 * Solves a Hashiwokakero (Bridges) board using constraint propagation, pigeonhole forcing,
 * sub-component connectivity checks, and MRV backtracking.
 */
export function solveBridges(
	board: Pick<BoardState, 'width' | 'height' | 'islands'>,
	maxSolutions = 2,
	maxNodes = 50_000,
): BridgesSolverResult {
	if (board.islands.length === 0 || maxSolutions <= 0) {
		return { solutions: [], isUnique: false, aborted: false };
	}

	const graph = buildSolverGraph(board);
	if (!graph) {
		return { solutions: [], isUnique: false, aborted: false };
	}

	const { n, eCount, targets, islandIds, edges, incident, conflicts } = graph;

	// Single-island edge case
	if (n === 1) {
		if (targets[0] === 0) {
			return { solutions: [[]], isUnique: true, aborted: false };
		}
		return { solutions: [], isUnique: false, aborted: false };
	}

	// Reusable scratch buffers for propagation (no per-call allocations)
	const remArr = new Int16Array(n);
	const parent = new Int32Array(n);
	const compSize = new Int32Array(n);
	const compRem = new Int32Array(n);
	const compOutboundCount = new Int32Array(n);
	const compSoleEdge = new Int32Array(n);
	const visited = new Uint8Array(n);
	const bfsQueue = new Int32Array(n);

	function propagate(min: Uint8Array, max: Uint8Array): boolean {
		let changed = true;

		while (changed) {
			changed = false;

			// Inner fixed-point: crossing exclusion + island capacity/pigeonhole.
			// Running this to convergence ensures remArr[i] is exact for all islands before connectivity checks.
			let localChanged = true;
			while (localChanged) {
				localChanged = false;

				// 1. Crossing exclusion
				for (let e = 0; e < eCount; e++) {
					if (min[e] > max[e]) return false;
					if (min[e] >= 1) {
						const conf = conflicts[e];
						for (let k = 0; k < conf.length; k++) {
							const c = conf[k];
							if (min[c] >= 1) return false;
							if (max[c] > 0) {
								max[c] = 0;
								localChanged = true;
							}
						}
					}
				}

				// 2. Island capacity & pigeonhole forcing
				for (let i = 0; i < n; i++) {
					const inc = incident[i];
					let sumMin = 0;
					let sumMax = 0;
					for (let k = 0; k < inc.length; k++) {
						const e = inc[k];
						sumMin += min[e];
						sumMax += max[e];
					}

					let rem = targets[i] - sumMin;
					let cap = sumMax - sumMin;
					if (rem < 0 || rem > cap) return false;

					if (rem === 0) {
						if (cap > 0) {
							for (let k = 0; k < inc.length; k++) {
								const e = inc[k];
								if (max[e] !== min[e]) {
									max[e] = min[e];
									localChanged = true;
								}
							}
						}
					} else if (rem === cap) {
						for (let k = 0; k < inc.length; k++) {
							const e = inc[k];
							if (min[e] !== max[e]) {
								min[e] = max[e];
								localChanged = true;
							}
						}
						rem = 0;
					} else {
						for (let k = 0; k < inc.length; k++) {
							const e = inc[k];
							const oldMin = min[e];
							const oldMax = max[e];
							const slack = oldMax - oldMin;
							if (slack === 0) continue;

							// Pigeonhole lower-bound forcing
							const otherCap = cap - slack;
							if (otherCap < rem) {
								const needed = oldMin + (rem - otherCap);
								if (needed > oldMax) return false;
								if (needed > min[e]) {
									const delta = needed - min[e];
									min[e] = needed;
									rem -= delta;
									cap -= delta;
									localChanged = true;
								}
							}

							// Upper-bound clamp
							const upper = min[e] + rem;
							if (upper < max[e]) {
								if (upper < min[e]) return false;
								cap -= max[e] - upper;
								max[e] = upper;
								localChanged = true;
							}
						}
					}

					remArr[i] = rem;
				}
			}

			// 3. Global reachability BFS over edges with max[e] > 0
			visited.fill(0);
			let head = 0;
			let tail = 0;
			visited[0] = 1;
			bfsQueue[tail++] = 0;

			while (head < tail) {
				const u = bfsQueue[head++];
				const inc = incident[u];
				for (let k = 0; k < inc.length; k++) {
					const e = inc[k];
					if (max[e] === 0) continue;
					const edge = edges[e];
					const v = edge.u === u ? edge.v : edge.u;
					if (visited[v] === 0) {
						visited[v] = 1;
						bfsQueue[tail++] = v;
					}
				}
			}

			if (tail < n) return false;

			// 4. Isolation / Sub-component connectivity (Union-Find over min[e] >= 1)
			for (let i = 0; i < n; i++) {
				parent[i] = i;
				compSize[i] = 1;
				compRem[i] = remArr[i];
				compOutboundCount[i] = 0;
				compSoleEdge[i] = -1;
			}

			let componentCount = n;
			for (let e = 0; e < eCount; e++) {
				if (min[e] >= 1) {
					const edge = edges[e];
					let ru = findRoot(parent, edge.u);
					let rv = findRoot(parent, edge.v);
					if (ru !== rv) {
						if (compSize[ru] < compSize[rv]) {
							const tmp = ru;
							ru = rv;
							rv = tmp;
						}
						parent[rv] = ru;
						compSize[ru] += compSize[rv];
						compRem[ru] += compRem[rv];
						componentCount--;
					}
				}
			}

			if (componentCount > 1) {
				// Any closed disconnected sub-component (all islands satisfied, size < n) is a contradiction
				for (let i = 0; i < n; i++) {
					if (parent[i] === i && compRem[i] === 0) {
						return false;
					}
				}

				// Count outbound candidate edges (max[e] > 0) between distinct components
				// and prevent closing isolated 2-component subgraphs
				for (let e = 0; e < eCount; e++) {
					if (max[e] === 0 || min[e] >= 1) continue;
					const edge = edges[e];
					const ru = findRoot(parent, edge.u);
					const rv = findRoot(parent, edge.v);
					if (ru === rv) continue;

					// Two-component isolation rule:
					// If setting edge e to k = compRem[ru] === compRem[rv] would exhaust both components
					// while leaving other islands outside (compSize[ru] + compSize[rv] < n), forbid value k.
					if (compRem[ru] === compRem[rv] && compRem[ru] <= max[e] && compSize[ru] + compSize[rv] < n) {
						const newMax = compRem[ru] - 1;
						if (newMax < min[e]) return false;
						if (newMax < max[e]) {
							max[e] = newMax;
							changed = true;
							if (newMax === 0) continue;
						}
					}

					compOutboundCount[ru]++;
					compSoleEdge[ru] = e;
					compOutboundCount[rv]++;
					compSoleEdge[rv] = e;
				}

				for (let i = 0; i < n; i++) {
					if (parent[i] !== i) continue;
					if (compOutboundCount[i] === 0) return false;
					if (compOutboundCount[i] === 1) {
						const sole = compSoleEdge[i];
						if (min[sole] < 1) {
							if (max[sole] < 1) return false;
							min[sole] = 1;
							changed = true;
						}
					}
				}
			}
		}

		return true;
	}

	const solutions: Bridge[][] = [];
	let nodes = 0;
	let aborted = false;

	function emitSolution(min: Uint8Array): void {
		// Sanity verify all islands satisfied and graph connected
		for (let i = 0; i < n; i++) {
			let sum = 0;
			const inc = incident[i];
			for (let k = 0; k < inc.length; k++) {
				sum += min[inc[k]];
			}
			if (sum !== targets[i]) return;
		}

		visited.fill(0);
		let head = 0;
		let tail = 0;
		visited[0] = 1;
		bfsQueue[tail++] = 0;
		while (head < tail) {
			const u = bfsQueue[head++];
			const inc = incident[u];
			for (let k = 0; k < inc.length; k++) {
				const e = inc[k];
				if (min[e] === 0) continue;
				const edge = edges[e];
				const v = edge.u === u ? edge.v : edge.u;
				if (visited[v] === 0) {
					visited[v] = 1;
					bfsQueue[tail++] = v;
				}
			}
		}
		if (tail < n) return;

		const bridges: Bridge[] = [];
		for (let e = 0; e < eCount; e++) {
			const count = min[e];
			if (count === 1 || count === 2) {
				const edge = edges[e];
				const idA = islandIds[edge.u];
				const idB = islandIds[edge.v];
				const [fromId, toId] = idA < idB ? [idA, idB] : [idB, idA];
				bridges.push({
					id: `bridge-${fromId}-${toId}`,
					fromId,
					toId,
					count,
					orientation: edge.orientation,
				});
			}
		}
		solutions.push(bridges);
	}

	function search(min: Uint8Array, max: Uint8Array): void {
		if (aborted || solutions.length >= maxSolutions) return;

		if (!propagate(min, max)) return;

		// MRV variable selection: pick an undecided edge incident to the most constrained undecided island
		// (smallest cap - rem, tie-breaking by fewest undecided edges)
		let bestIsland = -1;
		let bestMargin = Number.POSITIVE_INFINITY;
		let bestUndecided = Number.POSITIVE_INFINITY;

		for (let i = 0; i < n; i++) {
			const inc = incident[i];
			let sumMin = 0;
			let sumMax = 0;
			let undecided = 0;
			for (let k = 0; k < inc.length; k++) {
				const e = inc[k];
				sumMin += min[e];
				sumMax += max[e];
				if (min[e] < max[e]) undecided++;
			}
			if (undecided === 0) continue;

			const rem = targets[i] - sumMin;
			const cap = sumMax - sumMin;
			const margin = cap - rem;

			if (margin < bestMargin || (margin === bestMargin && undecided < bestUndecided)) {
				bestMargin = margin;
				bestUndecided = undecided;
				bestIsland = i;
				if (margin === 1 && undecided === 2) break;
			}
		}

		// All edges decided -> complete candidate solution
		if (bestIsland === -1) {
			emitSolution(min);
			return;
		}

		// Pick undecided edge incident to bestIsland (prefer higher crossing conflict degree to prune faster)
		let branchEdge = -1;
		let bestConflictDeg = -1;
		const inc = incident[bestIsland];
		for (let k = 0; k < inc.length; k++) {
			const e = inc[k];
			if (min[e] < max[e]) {
				const deg = conflicts[e].length;
				if (deg > bestConflictDeg) {
					bestConflictDeg = deg;
					branchEdge = e;
				}
			}
		}

		nodes++;
		if (nodes > maxNodes) {
			aborted = true;
			return;
		}

		const lo = min[branchEdge];
		const hi = max[branchEdge];

		for (let val = hi; val >= lo; val--) {
			if (aborted || solutions.length >= maxSolutions) break;
			const nextMin = new Uint8Array(min);
			const nextMax = new Uint8Array(max);
			nextMin[branchEdge] = val;
			nextMax[branchEdge] = val;
			search(nextMin, nextMax);
		}
	}

	const initMin = new Uint8Array(eCount);
	const initMax = new Uint8Array(eCount);
	initMax.fill(2);

	search(initMin, initMax);

	return {
		solutions,
		isUnique: !aborted && solutions.length === 1,
		aborted,
	};
}

/**
 * Returns true if and only if the board has exactly one valid Hashiwokakero solution
 * within the given search node budget.
 */
export function hasUniqueSolution(board: Pick<BoardState, 'width' | 'height' | 'islands'>, maxNodes = 50_000): boolean {
	return solveBridges(board, 2, maxNodes).isUnique;
}
