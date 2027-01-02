import type {
	BackgammonConfig,
	BackgammonGameResult,
	BackgammonMove,
	BackgammonPlayer,
	BackgammonState,
	MoveSource,
	MoveTarget,
	PointState,
	TurnSnapshot,
	WinType,
} from './types.ts';

export const BOARD_POINTS = 24;
export const CHECKERS_PER_PLAYER = 15;
export const MAX_CUBE_VALUE = 64;

export const DEFAULT_BACKGAMMON_CONFIG: BackgammonConfig = {
	mode: 'local',
	useDoublingCube: false,
	matchLength: 1,
	trackGammons: true,
};

export function getOpponent(player: BackgammonPlayer): BackgammonPlayer {
	return player === 'player1' ? 'player2' : 'player1';
}

/**
 * Creates the standard 24-point Backgammon starting position.
 * - player1 (Light) moves from index 23 -> 0 (Home board: 0..5, bears off < 0).
 * - player2 (Dark) moves from index 0 -> 23 (Home board: 18..23, bears off > 23).
 */
export function createInitialPoints(): PointState[] {
	const points: PointState[] = Array.from({ length: BOARD_POINTS }, () => ({
		owner: null,
		count: 0,
	}));

	// Player 1 (Light): 2 on 24 (idx 23), 5 on 13 (idx 12), 3 on 8 (idx 7), 5 on 6 (idx 5)
	points[23] = { owner: 'player1', count: 2 };
	points[12] = { owner: 'player1', count: 5 };
	points[7] = { owner: 'player1', count: 3 };
	points[5] = { owner: 'player1', count: 5 };

	// Player 2 (Dark): 2 on 1 (idx 0), 5 on 12 (idx 11), 3 on 17 (idx 16), 5 on 19 (idx 18)
	points[0] = { owner: 'player2', count: 2 };
	points[11] = { owner: 'player2', count: 5 };
	points[16] = { owner: 'player2', count: 3 };
	points[18] = { owner: 'player2', count: 5 };

	return points;
}

export function createInitialState(options?: {
	readonly config?: Partial<BackgammonConfig>;
	readonly player1Name?: string;
	readonly player2Name?: string;
	readonly startingPlayer?: BackgammonPlayer;
	readonly skipOpeningRoll?: boolean;
}): BackgammonState {
	const config: BackgammonConfig = {
		...DEFAULT_BACKGAMMON_CONFIG,
		...options?.config,
	};
	const startingPlayer: BackgammonPlayer = options?.startingPlayer ?? 'player1';

	return {
		points: createInitialPoints(),
		bar: { player1: 0, player2: 0 },
		borneOff: { player1: 0, player2: 0 },
		dice: null,
		remainingMoves: [],
		turn: startingPlayer,
		startingPlayer,
		phase: options?.skipOpeningRoll ? 'rolling' : 'opening_roll',
		turnHistory: [],
		config,
		cubeValue: 1,
		cubeOwner: null,
		cubeOffered: false,
		cubeOfferedBy: null,
		player1Name: options?.player1Name?.trim() || 'Guest',
		player2Name: options?.player2Name?.trim() || 'Player 2',
		matchScore: { player1: 0, player2: 0 },
		hitsInMatch: { player1: 0, player2: 0 },
		totalMoves: 0,
		lastMove: null,
		lastGameResult: null,
		winner: null,
		isComplete: false,
	};
}

function rollSingleDie(rng: () => number): number {
	return Math.floor(rng() * 6) + 1;
}

export function rollOpeningDice(state: BackgammonState, rng: () => number = Math.random): BackgammonState {
	if (state.isComplete) return state;

	let d1 = rollSingleDie(rng);
	let d2 = rollSingleDie(rng);
	let guard = 0;
	while (d1 === d2 && guard < 100) {
		d1 = rollSingleDie(rng);
		d2 = rollSingleDie(rng);
		guard += 1;
	}
	if (d1 === d2) {
		d2 = d1 === 6 ? 1 : d1 + 1;
	}

	const winner: BackgammonPlayer = d1 > d2 ? 'player1' : 'player2';
	const nextState: BackgammonState = {
		...state,
		turn: winner,
		startingPlayer: winner,
		dice: [d1, d2],
		remainingMoves: [d1, d2],
		phase: 'moving',
		turnHistory: [],
		lastMove: null,
	};

	return getLegalMoves(nextState).length > 0 ? nextState : { ...nextState, phase: 'no_moves' };
}

export function rollDice(
	state: BackgammonState,
	rng: () => number = Math.random,
	fixedDice?: readonly [number, number],
): BackgammonState {
	if (state.isComplete) return state;
	if (state.phase !== 'rolling' && state.phase !== 'opening_roll') return state;

	const d1 = fixedDice ? fixedDice[0] : rollSingleDie(rng);
	const d2 = fixedDice ? fixedDice[1] : rollSingleDie(rng);
	const remainingMoves = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];

	const nextState: BackgammonState = {
		...state,
		dice: [d1, d2],
		remainingMoves,
		phase: 'moving',
		turnHistory: [],
		lastMove: null,
	};

	return getLegalMoves(nextState).length > 0 ? nextState : { ...nextState, phase: 'no_moves' };
}

export function isInHomeBoard(player: BackgammonPlayer, index: number): boolean {
	return player === 'player1' ? index >= 0 && index <= 5 : index >= 18 && index <= 23;
}

export function canBearOff(
	points: readonly PointState[],
	bar: Readonly<Record<BackgammonPlayer, number>>,
	player: BackgammonPlayer,
): boolean {
	if (bar[player] > 0) return false;
	for (let i = 0; i < BOARD_POINTS; i += 1) {
		const pt = points[i];
		if (pt && pt.owner === player && pt.count > 0 && !isInHomeBoard(player, i)) {
			return false;
		}
	}
	return true;
}

function getFurthestHomePoint(points: readonly PointState[], player: BackgammonPlayer): number {
	if (player === 'player1') {
		for (let i = 5; i >= 0; i -= 1) {
			const pt = points[i];
			if (pt && pt.owner === 'player1' && pt.count > 0) return i;
		}
		return -1;
	}
	for (let i = 18; i <= 23; i += 1) {
		const pt = points[i];
		if (pt && pt.owner === 'player2' && pt.count > 0) return i;
	}
	return -1;
}

function isPointOpen(points: readonly PointState[], index: number, player: BackgammonPlayer): boolean {
	const pt = points[index];
	if (!pt) return false;
	return pt.owner === null || pt.owner === player || pt.count <= 1;
}

function getRawMovesForDie(
	points: readonly PointState[],
	bar: Readonly<Record<BackgammonPlayer, number>>,
	player: BackgammonPlayer,
	die: number,
): BackgammonMove[] {
	const opponent = getOpponent(player);
	const moves: BackgammonMove[] = [];

	// Rule 1: Bar entry mandatory first
	if (bar[player] > 0) {
		const targetIndex = player === 'player1' ? BOARD_POINTS - die : die - 1;
		if (isPointOpen(points, targetIndex, player)) {
			const targetPt = points[targetIndex];
			moves.push({
				from: 'bar',
				to: targetIndex,
				die,
				isHit: Boolean(targetPt && targetPt.owner === opponent && targetPt.count === 1),
			});
		}
		return moves;
	}

	const bearingOffAllowed = canBearOff(points, bar, player);
	const furthestHome = bearingOffAllowed ? getFurthestHomePoint(points, player) : -1;

	for (let i = 0; i < BOARD_POINTS; i += 1) {
		const pt = points[i];
		if (!pt || pt.owner !== player || pt.count === 0) continue;

		const rawTarget = player === 'player1' ? i - die : i + die;

		if (rawTarget >= 0 && rawTarget < BOARD_POINTS) {
			if (isPointOpen(points, rawTarget, player)) {
				const targetPt = points[rawTarget];
				moves.push({
					from: i,
					to: rawTarget,
					die,
					isHit: Boolean(targetPt && targetPt.owner === opponent && targetPt.count === 1),
				});
			}
		} else if (bearingOffAllowed) {
			// Exact bear off
			const isExact = player === 'player1' ? rawTarget === -1 : rawTarget === BOARD_POINTS;
			// Overshoot allowed only from the furthest occupied home point
			const isOvershootFromFurthest =
				(player === 'player1' ? rawTarget < -1 : rawTarget > BOARD_POINTS) && i === furthestHome;

			if (isExact || isOvershootFromFurthest) {
				moves.push({
					from: i,
					to: 'off',
					die,
					isHit: false,
				});
			}
		}
	}

	return moves;
}

function applyRawMove(
	points: readonly PointState[],
	bar: Readonly<Record<BackgammonPlayer, number>>,
	borneOff: Readonly<Record<BackgammonPlayer, number>>,
	player: BackgammonPlayer,
	move: BackgammonMove,
): {
	points: PointState[];
	bar: Record<BackgammonPlayer, number>;
	borneOff: Record<BackgammonPlayer, number>;
} {
	const opponent = getOpponent(player);
	const nextPoints: PointState[] = points.map((p) => ({ ...p }));
	const nextBar: Record<BackgammonPlayer, number> = { ...bar };
	const nextBorneOff: Record<BackgammonPlayer, number> = { ...borneOff };

	// Remove from source
	if (move.from === 'bar') {
		nextBar[player] = Math.max(0, nextBar[player] - 1);
	} else {
		const src = nextPoints[move.from];
		if (src) {
			const nextCount = Math.max(0, src.count - 1);
			nextPoints[move.from] = {
				owner: nextCount > 0 ? src.owner : null,
				count: nextCount,
			};
		}
	}

	// Add to destination
	if (move.to === 'off') {
		nextBorneOff[player] += 1;
	} else {
		const dst = nextPoints[move.to];
		if (dst && dst.owner === opponent && dst.count === 1) {
			nextBar[opponent] += 1;
			nextPoints[move.to] = { owner: player, count: 1 };
		} else {
			nextPoints[move.to] = {
				owner: player,
				count: (dst?.count ?? 0) + 1,
			};
		}
	}

	return { points: nextPoints, bar: nextBar, borneOff: nextBorneOff };
}

function removeOneDie(dice: readonly number[], die: number): number[] {
	const idx = dice.indexOf(die);
	if (idx === -1) return [...dice];
	return [...dice.slice(0, idx), ...dice.slice(idx + 1)];
}

/**
 * Computes the maximum number of dice that can be played from a board position.
 */
function findMaxPlayableDice(
	points: readonly PointState[],
	bar: Readonly<Record<BackgammonPlayer, number>>,
	borneOff: Readonly<Record<BackgammonPlayer, number>>,
	player: BackgammonPlayer,
	remainingMoves: readonly number[],
): number {
	if (remainingMoves.length === 0 || borneOff[player] >= CHECKERS_PER_PLAYER) {
		return 0;
	}

	const uniqueDice = Array.from(new Set(remainingMoves));
	let best = 0;

	for (const die of uniqueDice) {
		const rawMoves = getRawMovesForDie(points, bar, player, die);
		const nextRemaining = removeOneDie(remainingMoves, die);

		for (const move of rawMoves) {
			const next = applyRawMove(points, bar, borneOff, player, move);
			const sub = 1 + findMaxPlayableDice(next.points, next.bar, next.borneOff, player, nextRemaining);
			if (sub > best) {
				best = sub;
				if (best === remainingMoves.length) {
					return best;
				}
			}
		}
	}

	return best;
}

/**
 * Returns all strictly legal moves for the current state, enforcing:
 * 1. Bar entry priority
 * 2. Mandatory full-die usage (must play maximum number of dice possible)
 * 3. Mandatory higher-die rule (when only 1 of 2 distinct dice can be played)
 */
export function getLegalMoves(state: BackgammonState): BackgammonMove[] {
	if (state.phase !== 'moving' || state.remainingMoves.length === 0 || state.isComplete) {
		return [];
	}

	const { points, bar, borneOff, turn, remainingMoves } = state;
	const uniqueDice = Array.from(new Set(remainingMoves));
	const candidates: { move: BackgammonMove; totalUsable: number }[] = [];
	let maxTotalUsable = 0;

	for (const die of uniqueDice) {
		const rawMoves = getRawMovesForDie(points, bar, turn, die);
		const nextRemaining = removeOneDie(remainingMoves, die);

		for (const move of rawMoves) {
			const next = applyRawMove(points, bar, borneOff, turn, move);
			const totalUsable = 1 + findMaxPlayableDice(next.points, next.bar, next.borneOff, turn, nextRemaining);
			if (totalUsable > maxTotalUsable) {
				maxTotalUsable = totalUsable;
			}
			candidates.push({ move, totalUsable });
		}
	}

	if (maxTotalUsable === 0) {
		return [];
	}

	let filtered = candidates.filter((c) => c.totalUsable === maxTotalUsable).map((c) => c.move);

	// Mandatory higher-die rule: if only 1 die can be used and two distinct dice are available,
	// and both dice have legal single moves, only the higher die is legal.
	if (maxTotalUsable === 1 && uniqueDice.length === 2) {
		const higherDie = Math.max(uniqueDice[0] ?? 0, uniqueDice[1] ?? 0);
		const higherMoves = filtered.filter((m) => m.die === higherDie);
		if (higherMoves.length > 0) {
			filtered = higherMoves;
		}
	}

	// Deduplicate identical (from, to, die) moves
	const seen = new Set<string>();
	const result: BackgammonMove[] = [];
	for (const move of filtered) {
		const key = `${move.from}->${move.to}:${move.die}`;
		if (!seen.has(key)) {
			seen.add(key);
			result.push(move);
		}
	}

	return result;
}

export function getLegalDestinationsForSource(state: BackgammonState, source: MoveSource): BackgammonMove[] {
	const legal = getLegalMoves(state).filter((m) => m.from === source);
	// If two different dice reach the same destination (e.g., overshoot bear-off with 5 or 6),
	// prefer the smaller die first to preserve larger dice when possible, or keep unique targets.
	const byTarget = new Map<MoveTarget, BackgammonMove>();
	for (const move of legal) {
		const existing = byTarget.get(move.to);
		if (!existing || move.die < existing.die) {
			byTarget.set(move.to, move);
		}
	}
	return Array.from(byTarget.values());
}

export function applyMove(state: BackgammonState, move: BackgammonMove): BackgammonState {
	if (state.phase !== 'moving' || state.isComplete) return state;

	const legal = getLegalMoves(state);
	const matched = legal.find((m) => m.from === move.from && m.to === move.to && m.die === move.die);
	if (!matched) return state;

	const snapshot: TurnSnapshot = {
		points: state.points.map((p) => ({ ...p })),
		bar: { ...state.bar },
		borneOff: { ...state.borneOff },
		remainingMoves: [...state.remainingMoves],
		hitsInTurn: 0,
		lastMove: state.lastMove,
	};

	const next = applyRawMove(state.points, state.bar, state.borneOff, state.turn, matched);
	const nextRemaining = removeOneDie(state.remainingMoves, matched.die);
	const nextHitsInMatch = matched.isHit
		? { ...state.hitsInMatch, [state.turn]: state.hitsInMatch[state.turn] + 1 }
		: state.hitsInMatch;

	const nextHistory: TurnSnapshot[] = [
		...state.turnHistory,
		{
			...snapshot,
			hitsInTurn: matched.isHit ? 1 : 0,
		},
	];

	return {
		...state,
		points: next.points,
		bar: next.bar,
		borneOff: next.borneOff,
		remainingMoves: nextRemaining,
		turnHistory: nextHistory,
		hitsInMatch: nextHitsInMatch,
		totalMoves: state.totalMoves + 1,
		lastMove: matched,
	};
}

export function undoMove(state: BackgammonState): BackgammonState {
	if (state.phase !== 'moving' || state.turnHistory.length === 0) return state;

	const lastSnapshot = state.turnHistory[state.turnHistory.length - 1];
	if (!lastSnapshot) return state;

	const nextHitsInMatch =
		lastSnapshot.hitsInTurn > 0
			? {
					...state.hitsInMatch,
					[state.turn]: Math.max(0, state.hitsInMatch[state.turn] - lastSnapshot.hitsInTurn),
				}
			: state.hitsInMatch;

	return {
		...state,
		points: lastSnapshot.points,
		bar: lastSnapshot.bar,
		borneOff: lastSnapshot.borneOff,
		remainingMoves: lastSnapshot.remainingMoves,
		turnHistory: state.turnHistory.slice(0, -1),
		hitsInMatch: nextHitsInMatch,
		totalMoves: Math.max(0, state.totalMoves - 1),
		lastMove: lastSnapshot.lastMove,
	};
}

export function canConfirmTurn(state: BackgammonState): boolean {
	if (state.isComplete) return false;
	if (state.phase === 'no_moves') return true;
	if (state.phase !== 'moving') return false;
	if (state.borneOff[state.turn] >= CHECKERS_PER_PLAYER) return true;
	return state.remainingMoves.length === 0 || getLegalMoves(state).length === 0;
}

export function determineWinType(state: BackgammonState, winner: BackgammonPlayer): WinType {
	if (!state.config.trackGammons) return 'standard';
	const loser = getOpponent(winner);

	if (state.borneOff[loser] > 0) {
		return 'standard';
	}

	// Check if loser still has a checker on the bar or inside the winner's home board
	if (state.bar[loser] > 0) {
		return 'backgammon';
	}

	for (let i = 0; i < BOARD_POINTS; i += 1) {
		const pt = state.points[i];
		if (pt && pt.owner === loser && pt.count > 0 && isInHomeBoard(winner, i)) {
			return 'backgammon';
		}
	}

	return 'gammon';
}

export function getWinMultiplier(winType: WinType): number {
	switch (winType) {
		case 'backgammon':
			return 3;
		case 'gammon':
			return 2;
		default:
			return 1;
	}
}

function finalizeGameWin(state: BackgammonState, winner: BackgammonPlayer, winType: WinType): BackgammonState {
	const cubeMultiplier = state.config.useDoublingCube ? state.cubeValue : 1;
	const pointsAwarded = winType === 'resign_cube' ? cubeMultiplier : getWinMultiplier(winType) * cubeMultiplier;

	const nextScore: Record<BackgammonPlayer, number> = {
		...state.matchScore,
		[winner]: state.matchScore[winner] + pointsAwarded,
	};

	const isMatchOver = nextScore[winner] >= state.config.matchLength;
	const result: BackgammonGameResult = {
		winner,
		winType,
		pointsAwarded,
	};

	return {
		...state,
		matchScore: nextScore,
		lastGameResult: result,
		turnHistory: [],
		remainingMoves: [],
		cubeOffered: false,
		cubeOfferedBy: null,
		phase: isMatchOver ? 'match_over' : 'game_over',
		winner: isMatchOver ? winner : null,
		isComplete: isMatchOver,
	};
}

export function confirmTurn(state: BackgammonState): BackgammonState {
	if (!canConfirmTurn(state)) return state;

	if (state.borneOff[state.turn] >= CHECKERS_PER_PLAYER) {
		const winType = determineWinType(state, state.turn);
		return finalizeGameWin(state, state.turn, winType);
	}

	return {
		...state,
		turn: getOpponent(state.turn),
		phase: 'rolling',
		dice: null,
		remainingMoves: [],
		turnHistory: [],
	};
}

export function canOfferDouble(state: BackgammonState): boolean {
	if (!state.config.useDoublingCube) return false;
	if (state.phase !== 'rolling' || state.isComplete) return false;
	if (state.cubeValue >= MAX_CUBE_VALUE) return false;
	return state.cubeOwner === null || state.cubeOwner === state.turn;
}

export function offerDouble(state: BackgammonState): BackgammonState {
	if (!canOfferDouble(state)) return state;
	return {
		...state,
		phase: 'cube_offered',
		cubeOffered: true,
		cubeOfferedBy: state.turn,
	};
}

export function acceptDouble(state: BackgammonState): BackgammonState {
	if (state.phase !== 'cube_offered' || !state.cubeOffered || !state.cubeOfferedBy) {
		return state;
	}
	const responder = getOpponent(state.cubeOfferedBy);
	return {
		...state,
		phase: 'rolling',
		cubeValue: Math.min(MAX_CUBE_VALUE, state.cubeValue * 2),
		cubeOwner: responder,
		cubeOffered: false,
		cubeOfferedBy: null,
		turn: state.cubeOfferedBy,
	};
}

export function declineDouble(state: BackgammonState): BackgammonState {
	if (state.phase !== 'cube_offered' || !state.cubeOffered || !state.cubeOfferedBy) {
		return state;
	}
	return finalizeGameWin(state, state.cubeOfferedBy, 'resign_cube');
}

export function startNextGame(state: BackgammonState): BackgammonState {
	if (state.phase !== 'game_over' || state.isComplete) return state;
	const nextStarter = getOpponent(state.startingPlayer);
	return {
		...state,
		points: createInitialPoints(),
		bar: { player1: 0, player2: 0 },
		borneOff: { player1: 0, player2: 0 },
		dice: null,
		remainingMoves: [],
		turn: nextStarter,
		startingPlayer: nextStarter,
		phase: 'rolling',
		turnHistory: [],
		cubeValue: 1,
		cubeOwner: null,
		cubeOffered: false,
		cubeOfferedBy: null,
		lastMove: null,
		lastGameResult: null,
	};
}

export function startRematch(state: BackgammonState): BackgammonState {
	const nextStarter = getOpponent(state.startingPlayer);
	return createInitialState({
		config: state.config,
		player1Name: state.player1Name,
		player2Name: state.player2Name,
		startingPlayer: nextStarter,
		skipOpeningRoll: true,
	});
}

export function calculatePipCount(state: BackgammonState, player: BackgammonPlayer): number {
	let pips = state.bar[player] * 25;
	for (let i = 0; i < BOARD_POINTS; i += 1) {
		const pt = state.points[i];
		if (pt && pt.owner === player && pt.count > 0) {
			const distance = player === 'player1' ? i + 1 : BOARD_POINTS - i;
			pips += pt.count * distance;
		}
	}
	return pips;
}
