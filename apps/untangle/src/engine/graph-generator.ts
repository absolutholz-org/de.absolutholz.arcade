import { delaunayTriangulate } from './delaunay.ts';
import { doSegmentsIntersect, findIntersections } from './geometry.ts';
import {
	type BoardState,
	DIFFICULTY_CONFIGS,
	type DifficultyLevel,
	type Edge,
	type PuzzleOptions,
	type Vertex,
} from './types.ts';

export function createSeededRandom(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function isGraphConnected(vertexIds: readonly string[], edges: readonly Edge[]): boolean {
	if (vertexIds.length <= 1) {
		return true;
	}

	const adjacency = new Map<string, string[]>();
	for (const id of vertexIds) {
		adjacency.set(id, []);
	}
	for (const [u, v] of edges) {
		adjacency.get(u)?.push(v);
		adjacency.get(v)?.push(u);
	}

	const firstId = vertexIds[0];
	if (!firstId) {
		return true;
	}

	const visited = new Set<string>();
	const queue: string[] = [firstId];
	visited.add(firstId);

	while (queue.length > 0) {
		const current = queue.shift();
		if (!current) {
			continue;
		}
		const neighbors = adjacency.get(current) ?? [];
		for (const neighbor of neighbors) {
			if (!visited.has(neighbor)) {
				visited.add(neighbor);
				queue.push(neighbor);
			}
		}
	}

	return visited.size === vertexIds.length;
}

function areThreePointsCollinear(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): boolean {
	const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
	return Math.abs(cross) < 1e-4;
}

function generateTargetVertices(vertexCount: number, minDistance: number, rng: () => number): Vertex[] {
	const vertices: Vertex[] = [];

	for (let i = 0; i < vertexCount; i++) {
		let threshold = minDistance;
		let chosenX = 0.5;
		let chosenY = 0.5;

		for (let attempt = 0; attempt < 400; attempt++) {
			if (attempt > 0 && attempt % 40 === 0) {
				threshold *= 0.9;
			}

			// Keep the first two vertices near the interior so the convex hull never consumes too many edges
			const minBound = i < 2 ? 0.32 : 0.1;
			const maxBound = i < 2 ? 0.68 : 0.9;
			const candidateX = minBound + rng() * (maxBound - minBound);
			const candidateY = minBound + rng() * (maxBound - minBound);

			let valid = true;
			for (const existing of vertices) {
				const dist = Math.hypot(candidateX - existing.targetX, candidateY - existing.targetY);
				if (dist < threshold) {
					valid = false;
					break;
				}
			}

			if (valid && vertices.length >= 2) {
				for (let a = 0; a < vertices.length && valid; a++) {
					for (let b = a + 1; b < vertices.length; b++) {
						const va = vertices[a];
						const vb = vertices[b];
						if (
							va &&
							vb &&
							areThreePointsCollinear(
								va.targetX,
								va.targetY,
								vb.targetX,
								vb.targetY,
								candidateX,
								candidateY,
							)
						) {
							valid = false;
							break;
						}
					}
				}
			}

			chosenX = candidateX;
			chosenY = candidateY;
			if (valid) {
				break;
			}
		}

		// Slight deterministic jitter to prevent collinearity if fallback was used
		const jitterX = (rng() - 0.5) * 1e-4;
		const jitterY = (rng() - 0.5) * 1e-4;
		const finalX = Math.min(0.9, Math.max(0.1, chosenX + jitterX));
		const finalY = Math.min(0.9, Math.max(0.1, chosenY + jitterY));

		vertices.push({
			id: `v${i}`,
			x: finalX,
			y: finalY,
			targetX: finalX,
			targetY: finalY,
		});
	}

	return vertices;
}

function shuffleArray<T>(items: readonly T[], rng: () => number): T[] {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(rng() * (i + 1));
		const temp = result[i];
		const randItem = result[j];
		if (temp !== undefined && randItem !== undefined) {
			result[i] = randItem;
			result[j] = temp;
		}
	}
	return result;
}

function edgeKey(u: string, v: string): string {
	return u < v ? `${u}:${v}` : `${v}:${u}`;
}

function selectPinnedVertices(targetVertices: readonly Vertex[], pinnedCount: number, rng: () => number): Vertex[] {
	const count = Math.min(pinnedCount, Math.max(0, targetVertices.length - 3));
	if (count <= 0) {
		return [...targetVertices];
	}

	const pinnedIndices = new Set<number>();
	const firstIdx = Math.floor(rng() * targetVertices.length);
	pinnedIndices.add(firstIdx);

	// Greedy farthest-point sampling so pinned pillars are well-distributed across the board
	while (pinnedIndices.size < count) {
		let bestIdx = -1;
		let bestMinDist = -1;
		for (let i = 0; i < targetVertices.length; i++) {
			if (pinnedIndices.has(i)) continue;
			const candidate = targetVertices[i];
			if (!candidate) continue;
			let minDist = Number.POSITIVE_INFINITY;
			for (const pIdx of pinnedIndices) {
				const pinned = targetVertices[pIdx];
				if (!pinned) continue;
				const d = Math.hypot(candidate.targetX - pinned.targetX, candidate.targetY - pinned.targetY);
				if (d < minDist) {
					minDist = d;
				}
			}
			if (minDist > bestMinDist) {
				bestMinDist = minDist;
				bestIdx = i;
			}
		}
		if (bestIdx === -1) break;
		pinnedIndices.add(bestIdx);
	}

	return targetVertices.map((vertex, idx) =>
		pinnedIndices.has(idx)
			? {
					...vertex,
					pinned: true,
				}
			: vertex,
	);
}

function buildSecondaryLayerEdges(
	targetVertices: readonly Vertex[],
	layerAEdges: readonly Edge[],
	desiredLayerBCount: number,
	rng: () => number,
): Edge[] {
	if (desiredLayerBCount <= 0 || targetVertices.length < 4) {
		return [];
	}

	const vertexPos = new Map<string, { x: number; y: number }>();
	for (const v of targetVertices) {
		vertexPos.set(v.id, { x: v.targetX, y: v.targetY });
	}

	const existingKeys = new Set<string>();
	for (const [u, v] of layerAEdges) {
		existingKeys.add(edgeKey(u, v));
	}

	// Build candidate non-Layer-A pairs and bias toward short-to-medium traces for clean PCB routing
	const candidates: { u: string; v: string; score: number }[] = [];
	for (let i = 0; i < targetVertices.length; i++) {
		const va = targetVertices[i];
		if (!va) continue;
		for (let j = i + 1; j < targetVertices.length; j++) {
			const vb = targetVertices[j];
			if (!vb) continue;
			if (existingKeys.has(edgeKey(va.id, vb.id))) continue;
			const dist = Math.hypot(va.targetX - vb.targetX, va.targetY - vb.targetY);
			// Mix distance with random jitter so Layer B is varied yet avoids excessive long spans
			candidates.push({ u: va.id, v: vb.id, score: dist + rng() * 0.35 });
		}
	}
	candidates.sort((a, b) => a.score - b.score);

	const layerBEdges: Edge[] = [];
	for (const { u, v } of candidates) {
		if (layerBEdges.length >= desiredLayerBCount) break;
		const p1 = vertexPos.get(u);
		const p2 = vertexPos.get(v);
		if (!p1 || !p2) continue;

		let intersectsLayerB = false;
		for (const [eu, ev] of layerBEdges) {
			if (u === eu || u === ev || v === eu || v === ev) {
				continue;
			}
			const p3 = vertexPos.get(eu);
			const p4 = vertexPos.get(ev);
			if (!p3 || !p4) continue;
			if (doSegmentsIntersect(p1, p2, p3, p4)) {
				intersectsLayerB = true;
				break;
			}
		}

		if (!intersectsLayerB) {
			layerBEdges.push([u, v, 1]);
		}
	}

	return layerBEdges;
}

function scrambleVerticesOnCircle(
	targetVertices: readonly Vertex[],
	edges: readonly Edge[],
	minInitialCrossings: number,
	rng: () => number,
	dualLayer = false,
): Vertex[] {
	const movableIndices: number[] = [];
	for (let i = 0; i < targetVertices.length; i++) {
		if (!targetVertices[i]?.pinned) {
			movableIndices.push(i);
		}
	}

	const count = movableIndices.length;
	let bestVertices: Vertex[] = [...targetVertices];
	let bestCrossings = -1;

	if (count < 2) {
		return bestVertices;
	}

	for (let attempt = 0; attempt < 40; attempt++) {
		let permutation: number[];
		if (attempt < 32) {
			permutation = shuffleArray(
				Array.from({ length: count }, (_, idx) => idx),
				rng,
			);
		} else {
			// Place consecutive indices across the circle from one another to maximize chord intersections
			const base = shuffleArray(
				Array.from({ length: count }, (_, idx) => idx),
				rng,
			);
			permutation = new Array<number>(count);
			const half = Math.floor(count / 2);
			for (let i = 0; i < count; i++) {
				const slot = i % 2 === 0 ? Math.floor(i / 2) : half + Math.floor(i / 2);
				const item = base[i];
				if (item !== undefined) {
					permutation[slot] = item;
				}
			}
		}

		const angleOffset = rng() * Math.PI * 2;
		const movableSlotMap = new Map<number, number>();
		for (let mIdx = 0; mIdx < movableIndices.length; mIdx++) {
			const vIdx = movableIndices[mIdx];
			if (vIdx !== undefined) {
				movableSlotMap.set(vIdx, permutation[mIdx] ?? mIdx);
			}
		}

		const candidateVertices: Vertex[] = targetVertices.map((vertex, idx) => {
			if (vertex.pinned) {
				return {
					...vertex,
					x: vertex.targetX,
					y: vertex.targetY,
				};
			}
			const circlePos = movableSlotMap.get(idx) ?? 0;
			const angle = angleOffset + (circlePos / count) * Math.PI * 2;
			const radialJitter = (rng() - 0.5) * 0.03;
			const radius = 0.38 + radialJitter;
			const x = Math.min(0.96, Math.max(0.04, 0.5 + radius * Math.cos(angle)));
			const y = Math.min(0.96, Math.max(0.04, 0.5 + radius * Math.sin(angle)));
			return {
				...vertex,
				x,
				y,
			};
		});

		const summary = findIntersections(candidateVertices, edges, false, dualLayer);
		if (summary.intersectionCount > bestCrossings) {
			bestCrossings = summary.intersectionCount;
			bestVertices = candidateVertices;
		}
		if (summary.intersectionCount >= minInitialCrossings) {
			return candidateVertices;
		}
	}

	return bestVertices;
}

export function generatePlanarGraph(
	difficulty: DifficultyLevel,
	seed: number = Math.floor(Math.random() * 0x7fffffff),
	options: PuzzleOptions = {},
): BoardState {
	const config = DIFFICULTY_CONFIGS[difficulty];
	const normalizedSeed = seed >>> 0;
	const rng = createSeededRandom(normalizedSeed);
	const dualLayer = Boolean(options.dualLayer);
	const pinnedVertices = Boolean(options.pinnedVertices);

	const vertexCount = config.minVertices + Math.floor(rng() * (config.maxVertices - config.minVertices + 1));

	const minDegreeEdges = Math.ceil((2.5 * vertexCount) / 2);
	const maxDegreeEdges = Math.floor((4.0 * vertexCount) / 2);
	const desiredMinEdges = Math.max(config.minEdges, minDegreeEdges);
	const desiredMaxEdges = Math.min(config.maxEdges, maxDegreeEdges);

	let targetVertices: Vertex[] = [];
	let triangulationEdges: Edge[] = [];

	for (let graphAttempt = 0; graphAttempt < 16; graphAttempt++) {
		targetVertices = generateTargetVertices(vertexCount, config.minDistance, rng);
		const rawEdges = delaunayTriangulate(targetVertices) as unknown as readonly (readonly [
			string | number,
			string | number,
		])[];
		triangulationEdges = rawEdges.map(([u, v]) => [
			typeof u === 'number' ? (targetVertices[u]?.id ?? `v${u}`) : String(u),
			typeof v === 'number' ? (targetVertices[v]?.id ?? `v${v}`) : String(v),
		]);

		if (triangulationEdges.length >= desiredMinEdges) {
			break;
		}
	}

	const upperEdgeBound = Math.min(desiredMaxEdges, triangulationEdges.length);
	const lowerEdgeBound = Math.min(desiredMinEdges, upperEdgeBound);
	const targetEdges = lowerEdgeBound + Math.floor(rng() * Math.max(1, upperEdgeBound - lowerEdgeBound + 1));

	const vertexIds = targetVertices.map((v) => v.id);
	const degrees = new Map<string, number>();
	for (const id of vertexIds) {
		degrees.set(id, 0);
	}
	for (const [u, v] of triangulationEdges) {
		degrees.set(u, (degrees.get(u) ?? 0) + 1);
		degrees.set(v, (degrees.get(v) ?? 0) + 1);
	}

	const candidateOrder = shuffleArray(triangulationEdges, rng);
	const layerAEdges: Edge[] = [...candidateOrder];

	// In dual-layer mode, prune Layer A slightly sparser to make room for Layer B traces
	const layerATarget = dualLayer ? Math.max(vertexCount, Math.floor(targetEdges * 0.72)) : targetEdges;

	for (let i = layerAEdges.length - 1; i >= 0 && layerAEdges.length > layerATarget; i--) {
		const edge = layerAEdges[i];
		if (!edge) {
			continue;
		}
		const [u, v] = edge;
		const degU = degrees.get(u) ?? 0;
		const degV = degrees.get(v) ?? 0;
		if (degU <= 2 || degV <= 2) {
			continue;
		}

		const remaining = layerAEdges.filter((_, idx) => idx !== i);
		if (isGraphConnected(vertexIds, remaining)) {
			layerAEdges.splice(i, 1);
			degrees.set(u, degU - 1);
			degrees.set(v, degV - 1);
		}
	}

	let activeEdges: Edge[];
	if (dualLayer) {
		const taggedLayerA: Edge[] = layerAEdges.map(([u, v]) => [u, v, 0]);
		const desiredLayerBCount = Math.max(4, Math.floor(targetEdges * 0.45));
		const layerBEdges = buildSecondaryLayerEdges(targetVertices, taggedLayerA, desiredLayerBCount, rng);
		activeEdges = [...taggedLayerA, ...layerBEdges];
	} else {
		activeEdges = layerAEdges;
	}

	const verticesWithPins = pinnedVertices
		? selectPinnedVertices(targetVertices, config.pinnedCount, rng)
		: targetVertices;

	const scrambledVertices = scrambleVerticesOnCircle(
		verticesWithPins,
		activeEdges,
		config.minInitialCrossings,
		rng,
		dualLayer,
	);

	return {
		difficulty,
		seed: normalizedSeed,
		vertices: scrambledVertices,
		edges: activeEdges,
		moveCount: 0,
		...(dualLayer ? { dualLayer: true } : {}),
		...(pinnedVertices ? { pinnedVertices: true } : {}),
	};
}

export function moveVertex(
	board: BoardState,
	vertexId: string,
	x: number,
	y: number,
	incrementMove = true,
): BoardState {
	const clampedX = Math.min(0.96, Math.max(0.04, x));
	const clampedY = Math.min(0.96, Math.max(0.04, y));

	let changed = false;
	const vertices = board.vertices.map((vertex) => {
		if (vertex.id !== vertexId || vertex.pinned) {
			return vertex;
		}
		if (vertex.x === clampedX && vertex.y === clampedY) {
			return vertex;
		}
		changed = true;
		return {
			...vertex,
			x: clampedX,
			y: clampedY,
		};
	});

	if (!changed) {
		return board;
	}

	return {
		...board,
		vertices,
		moveCount: incrementMove ? board.moveCount + 1 : board.moveCount,
	};
}
