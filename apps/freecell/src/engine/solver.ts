import { type FrenchCard, type FrenchSuit, isAlternatingFrenchColor, isRankStep } from '@arcade/lib-cards/french';
import {
	CASCADE_COUNT,
	type FreeCellBoardState,
	type FreeCellMove,
	type SolverOptions,
	type SolverResult,
	TOTAL_CARDS,
} from './types';
import {
	applyMove,
	applySafeAutoFoundationSweep,
	calculateSupermoveCapacity,
	canPlaceOnCascade,
	canPlaceOnFoundation,
	countEmptyCascades,
	countOccupiedFreeCells,
	findNextAutoCompleteMove,
	getFoundationTopRank,
	getMovableRunStartIndex,
	getTotalFoundationCards,
	isAutoCompleteReady,
	isWon,
} from './validator';

const SUIT_INDEX: Readonly<Record<FrenchSuit, number>> = {
	spades: 0,
	hearts: 1,
	diamonds: 2,
	clubs: 3,
};

const DEFAULT_MAX_STATES = 15_000;
const DEFAULT_HEURISTIC_WEIGHT = 3;

interface SearchNode {
	readonly board: FreeCellBoardState;
	readonly g: number;
	readonly f: number;
	readonly parent: SearchNode | null;
	readonly move: FreeCellMove | null;
	readonly autoMoves: readonly FreeCellMove[];
}

class MinHeap<T> {
	private readonly items: T[] = [];
	private readonly compare: (a: T, b: T) => number;

	constructor(compare: (a: T, b: T) => number) {
		this.compare = compare;
	}

	get size(): number {
		return this.items.length;
	}

	push(item: T): void {
		this.items.push(item);
		this.siftUp(this.items.length - 1);
	}

	pop(): T | undefined {
		if (this.items.length === 0) {
			return undefined;
		}
		const top = this.items[0];
		const last = this.items.pop() as T;
		if (this.items.length > 0) {
			this.items[0] = last;
			this.siftDown(0);
		}
		return top;
	}

	private siftUp(index: number): void {
		let current = index;
		while (current > 0) {
			const parent = (current - 1) >> 1;
			if (this.compare(this.items[current] as T, this.items[parent] as T) >= 0) {
				break;
			}
			const tmp = this.items[current] as T;
			this.items[current] = this.items[parent] as T;
			this.items[parent] = tmp;
			current = parent;
		}
	}

	private siftDown(index: number): void {
		let current = index;
		const length = this.items.length;

		while (true) {
			const left = (current << 1) + 1;
			const right = left + 1;
			let smallest = current;

			if (left < length && this.compare(this.items[left] as T, this.items[smallest] as T) < 0) {
				smallest = left;
			}
			if (right < length && this.compare(this.items[right] as T, this.items[smallest] as T) < 0) {
				smallest = right;
			}
			if (smallest === current) {
				break;
			}

			const tmp = this.items[current] as T;
			this.items[current] = this.items[smallest] as T;
			this.items[smallest] = tmp;
			current = smallest;
		}
	}
}

function encodeCardChar(card: FrenchCard): string {
	const code = SUIT_INDEX[card.suit] * 13 + card.rank;
	return String.fromCharCode(40 + code);
}

/**
 * Produces a symmetry-canonical state key by sorting free cells and cascades.
 * Collapses isomorphic permutations of free cells and columns into a single visited entry.
 */
function serializeCanonicalBoard(board: FreeCellBoardState): string {
	const foundationKey =
		String.fromCharCode(40 + getFoundationTopRank(board.foundations, 'spades')) +
		String.fromCharCode(40 + getFoundationTopRank(board.foundations, 'hearts')) +
		String.fromCharCode(40 + getFoundationTopRank(board.foundations, 'diamonds')) +
		String.fromCharCode(40 + getFoundationTopRank(board.foundations, 'clubs'));

	const freeCellChars: string[] = [];
	for (const card of board.freeCells) {
		if (card) {
			freeCellChars.push(encodeCardChar(card));
		}
	}
	freeCellChars.sort();

	const cascadeKeys: string[] = new Array(board.cascades.length);
	for (let col = 0; col < board.cascades.length; col += 1) {
		const cascade = board.cascades[col] as readonly FrenchCard[];
		let encoded = '';
		for (let i = 0; i < cascade.length; i += 1) {
			encoded += encodeCardChar(cascade[i] as FrenchCard);
		}
		cascadeKeys[col] = encoded;
	}
	cascadeKeys.sort();

	return `${foundationKey}|${freeCellChars.join('')}|${cascadeKeys.join(',')}`;
}

/**
 * Estimates remaining work: h = (52 - foundationCards) + buriedPenalty + freeCellPressure.
 */
export function evaluateBoardHeuristic(board: FreeCellBoardState): number {
	const remainingCards = TOTAL_CARDS - getTotalFoundationCards(board.foundations);
	if (remainingCards === 0) {
		return 0;
	}

	const neededRanks: readonly [number, number, number, number] = [
		getFoundationTopRank(board.foundations, 'spades') + 1,
		getFoundationTopRank(board.foundations, 'hearts') + 1,
		getFoundationTopRank(board.foundations, 'diamonds') + 1,
		getFoundationTopRank(board.foundations, 'clubs') + 1,
	];

	let buriedPenalty = 0;
	let outOfOrderPairs = 0;

	for (const cascade of board.cascades) {
		const len = cascade.length;
		for (let i = 0; i < len; i += 1) {
			const card = cascade[i] as FrenchCard;
			const needed = neededRanks[SUIT_INDEX[card.suit]] as number;
			const cardsAbove = len - 1 - i;

			if (card.rank === needed) {
				buriedPenalty += cardsAbove * 2;
			} else if (card.rank === needed + 1) {
				buriedPenalty += cardsAbove;
			}

			if (i < len - 1) {
				const below = cascade[i + 1] as FrenchCard;
				if (!isAlternatingFrenchColor(card, below) || !isRankStep(below.rank, card.rank)) {
					outOfOrderPairs += 1;
				}
			}
		}
	}

	const occupiedFreeCells = countOccupiedFreeCells(board);
	const emptyCascades = countEmptyCascades(board);
	const score = remainingCards * 2 + buriedPenalty + outOfOrderPairs * 2 + occupiedFreeCells * 2 - emptyCascades * 2;

	return Math.max(0, score);
}

/**
 * Drains an auto-complete-ready board directly to the foundations, returning the exact move list.
 */
function drainAutoCompleteMoves(board: FreeCellBoardState): {
	readonly board: FreeCellBoardState;
	readonly moves: readonly FreeCellMove[];
} {
	const moves: FreeCellMove[] = [];
	let current = board;

	while (!isWon(current)) {
		const nextMove = findNextAutoCompleteMove(current);
		if (!nextMove) {
			break;
		}
		current = applyMove(current, nextMove);
		moves.push(nextMove);
	}

	return { board: current, moves };
}

/**
 * Generates pruned, symmetry-reduced candidate moves for the solver.
 */
function generateSolverMoves(board: FreeCellBoardState): FreeCellMove[] {
	const moves: FreeCellMove[] = [];
	const firstEmptyFreeCell = board.freeCells.indexOf(null);
	const firstEmptyCascade = board.cascades.findIndex((col) => col.length === 0);

	// 1. Unsafe foundation moves (safe ones were already swept)
	for (let cellIndex = 0; cellIndex < board.freeCells.length; cellIndex += 1) {
		const card = board.freeCells[cellIndex];
		if (card && canPlaceOnFoundation(card, board.foundations)) {
			moves.push({
				from: { zone: 'freecell', index: cellIndex },
				to: { zone: 'foundation', suit: card.suit },
				cardCount: 1,
			});
		}
	}

	for (let colIndex = 0; colIndex < CASCADE_COUNT; colIndex += 1) {
		const cascade = board.cascades[colIndex] as readonly FrenchCard[];
		if (cascade.length === 0) {
			continue;
		}
		const bottomIndex = cascade.length - 1;
		const bottomCard = cascade[bottomIndex] as FrenchCard;
		if (canPlaceOnFoundation(bottomCard, board.foundations)) {
			moves.push({
				from: { zone: 'cascade', index: colIndex, cardIndex: bottomIndex },
				to: { zone: 'foundation', suit: bottomCard.suit },
				cardCount: 1,
			});
		}
	}

	// 2. Free cell -> non-empty cascade
	for (let cellIndex = 0; cellIndex < board.freeCells.length; cellIndex += 1) {
		const card = board.freeCells[cellIndex];
		if (!card) {
			continue;
		}
		for (let targetCol = 0; targetCol < CASCADE_COUNT; targetCol += 1) {
			const targetCascade = board.cascades[targetCol] as readonly FrenchCard[];
			if (targetCascade.length > 0 && canPlaceOnCascade(card, targetCascade)) {
				moves.push({
					from: { zone: 'freecell', index: cellIndex },
					to: { zone: 'cascade', index: targetCol },
					cardCount: 1,
				});
			}
		}
	}

	// 3. Cascade -> non-empty cascade
	for (let colIndex = 0; colIndex < CASCADE_COUNT; colIndex += 1) {
		const cascade = board.cascades[colIndex] as readonly FrenchCard[];
		if (cascade.length === 0) {
			continue;
		}
		const runStart = getMovableRunStartIndex(cascade);
		const nonEmptyCapacity = calculateSupermoveCapacity(board);
		const earliestIndex = Math.max(runStart, cascade.length - nonEmptyCapacity);

		for (let targetCol = 0; targetCol < CASCADE_COUNT; targetCol += 1) {
			if (targetCol === colIndex) {
				continue;
			}
			const targetCascade = board.cascades[targetCol] as readonly FrenchCard[];
			if (targetCascade.length === 0) {
				continue;
			}
			const targetBottom = targetCascade[targetCascade.length - 1] as FrenchCard;

			for (let startIdx = earliestIndex; startIdx < cascade.length; startIdx += 1) {
				const leadCard = cascade[startIdx] as FrenchCard;
				if (leadCard.rank === targetBottom.rank - 1 && isAlternatingFrenchColor(targetBottom, leadCard)) {
					moves.push({
						from: { zone: 'cascade', index: colIndex, cardIndex: startIdx },
						to: { zone: 'cascade', index: targetCol },
						cardCount: cascade.length - startIdx,
					});
					break;
				}
			}
		}
	}

	// 4. Moves into the first empty cascade (avoiding whole-cascade no-ops)
	if (firstEmptyCascade !== -1) {
		const emptyTargetCapacity = calculateSupermoveCapacity(board, firstEmptyCascade);

		for (let colIndex = 0; colIndex < CASCADE_COUNT; colIndex += 1) {
			const cascade = board.cascades[colIndex] as readonly FrenchCard[];
			if (cascade.length <= 1) {
				continue;
			}
			const runStart = getMovableRunStartIndex(cascade);
			const maxStart = Math.max(runStart, cascade.length - emptyTargetCapacity);

			// Only move a suffix if at least one card remains in the source cascade
			if (maxStart > 0) {
				moves.push({
					from: { zone: 'cascade', index: colIndex, cardIndex: maxStart },
					to: { zone: 'cascade', index: firstEmptyCascade },
					cardCount: cascade.length - maxStart,
				});
			}

			// Also allow moving just the bottom card if the full run is larger than 1
			const bottomIndex = cascade.length - 1;
			if (maxStart < bottomIndex) {
				moves.push({
					from: { zone: 'cascade', index: colIndex, cardIndex: bottomIndex },
					to: { zone: 'cascade', index: firstEmptyCascade },
					cardCount: 1,
				});
			}
		}

		for (let cellIndex = 0; cellIndex < board.freeCells.length; cellIndex += 1) {
			const card = board.freeCells[cellIndex];
			if (card) {
				moves.push({
					from: { zone: 'freecell', index: cellIndex },
					to: { zone: 'cascade', index: firstEmptyCascade },
					cardCount: 1,
				});
			}
		}
	}

	// 5. Cascade bottom -> first empty free cell
	if (firstEmptyFreeCell !== -1) {
		for (let colIndex = 0; colIndex < CASCADE_COUNT; colIndex += 1) {
			const cascade = board.cascades[colIndex] as readonly FrenchCard[];
			if (cascade.length === 0) {
				continue;
			}
			moves.push({
				from: { zone: 'cascade', index: colIndex, cardIndex: cascade.length - 1 },
				to: { zone: 'freecell', index: firstEmptyFreeCell },
				cardCount: 1,
			});
		}
	}

	return moves;
}

function reconstructSolution(goalNode: SearchNode, tailMoves: readonly FreeCellMove[]): FreeCellMove[] {
	const chain: SearchNode[] = [];
	let current: SearchNode | null = goalNode;
	while (current !== null) {
		chain.push(current);
		current = current.parent;
	}
	chain.reverse();

	const solution: FreeCellMove[] = [];
	for (const node of chain) {
		if (node.move) {
			solution.push(node.move);
		}
		for (const autoMove of node.autoMoves) {
			solution.push(autoMove);
		}
	}
	for (const tailMove of tailMoves) {
		solution.push(tailMove);
	}

	return solution;
}

/**
 * Bounded weighted A* FreeCell solver.
 * Verifies solvability for both 4-free-cell (`easy`/`medium`/`hard`) and 2-free-cell (`expert`) boards,
 * returning a replayable move sequence when solvable within `maxStates`.
 */
export function solveFreeCell(initialBoard: FreeCellBoardState, options: SolverOptions = {}): SolverResult {
	const maxStates = options.maxStates ?? DEFAULT_MAX_STATES;
	const heuristicWeight = options.heuristicWeight ?? DEFAULT_HEURISTIC_WEIGHT;

	const initialSweep = applySafeAutoFoundationSweep(initialBoard);
	const rootNode: SearchNode = {
		board: initialSweep.board,
		g: 0,
		f: evaluateBoardHeuristic(initialSweep.board) * heuristicWeight,
		parent: null,
		move: null,
		autoMoves: initialSweep.moves,
	};

	if (isWon(rootNode.board)) {
		return {
			solvable: true,
			solution: reconstructSolution(rootNode, []),
			statesExplored: 1,
			timedOut: false,
		};
	}

	if (isAutoCompleteReady(rootNode.board)) {
		const drained = drainAutoCompleteMoves(rootNode.board);
		if (isWon(drained.board)) {
			return {
				solvable: true,
				solution: reconstructSolution(rootNode, drained.moves),
				statesExplored: 1,
				timedOut: false,
			};
		}
	}

	const openSet = new MinHeap<SearchNode>((a, b) => a.f - b.f || a.g - b.g);
	const visited = new Set<string>();

	const rootKey = serializeCanonicalBoard(rootNode.board);
	visited.add(rootKey);
	openSet.push(rootNode);

	let statesExplored = 0;

	while (openSet.size > 0 && statesExplored < maxStates) {
		const current = openSet.pop() as SearchNode;
		statesExplored += 1;

		const candidates = generateSolverMoves(current.board);

		for (const move of candidates) {
			const movedBoard = applyMove(current.board, move);
			const swept = applySafeAutoFoundationSweep(movedBoard);
			const nextBoard = swept.board;
			const nextG = current.g + 1;

			if (isWon(nextBoard)) {
				const winNode: SearchNode = {
					board: nextBoard,
					g: nextG,
					f: nextG,
					parent: current,
					move,
					autoMoves: swept.moves,
				};
				return {
					solvable: true,
					solution: reconstructSolution(winNode, []),
					statesExplored,
					timedOut: false,
				};
			}

			if (isAutoCompleteReady(nextBoard)) {
				const drained = drainAutoCompleteMoves(nextBoard);
				if (isWon(drained.board)) {
					const winNode: SearchNode = {
						board: nextBoard,
						g: nextG,
						f: nextG,
						parent: current,
						move,
						autoMoves: swept.moves,
					};
					return {
						solvable: true,
						solution: reconstructSolution(winNode, drained.moves),
						statesExplored,
						timedOut: false,
					};
				}
			}

			const key = serializeCanonicalBoard(nextBoard);
			if (visited.has(key)) {
				continue;
			}
			visited.add(key);

			const h = evaluateBoardHeuristic(nextBoard);
			openSet.push({
				board: nextBoard,
				g: nextG,
				f: nextG + h * heuristicWeight,
				parent: current,
				move,
				autoMoves: swept.moves,
			});
		}
	}

	return {
		solvable: false,
		solution: [],
		statesExplored,
		timedOut: openSet.size > 0,
	};
}

/**
 * Returns the first recommended move for the current board using the bounded solver,
 * falling back to the lowest-heuristic legal move if the solver budget is reached.
 */
export function findHintMove(board: FreeCellBoardState, options: SolverOptions = {}): FreeCellMove | null {
	if (isWon(board)) {
		return null;
	}

	const solved = solveFreeCell(board, {
		maxStates: options.maxStates ?? 2_000,
		heuristicWeight: options.heuristicWeight ?? DEFAULT_HEURISTIC_WEIGHT,
	});

	if (solved.solvable && solved.solution.length > 0) {
		return solved.solution[0] ?? null;
	}

	const candidates = generateSolverMoves(board);
	if (candidates.length === 0) {
		return null;
	}

	let bestMove: FreeCellMove | null = null;
	let bestScore = Number.POSITIVE_INFINITY;

	for (const move of candidates) {
		const nextBoard = applyMove(board, move);
		const score = evaluateBoardHeuristic(nextBoard);
		if (score < bestScore) {
			bestScore = score;
			bestMove = move;
		}
	}

	return bestMove;
}
