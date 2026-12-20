import type { FrenchCard, FrenchSuit } from '@arcade/lib-cards/french';
import {
	type KlondikeBoardState,
	type KlondikeMove,
	type SolverOptions,
	type SolverResult,
	TABLEAU_COUNT,
	TOTAL_CARDS,
} from './types';
import {
	applyMove,
	applySafeAutoFoundationSweep,
	canDrawStock,
	canPlaceOnFoundation,
	canPlaceOnTableau,
	canRecycleStock,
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

const DEFAULT_MAX_STATES = 8_000;
const DEFAULT_HEURISTIC_WEIGHT = 3;

interface SearchNode {
	readonly board: KlondikeBoardState;
	readonly g: number;
	readonly f: number;
	readonly parent: SearchNode | null;
	readonly move: KlondikeMove | null;
	readonly autoMoves: readonly KlondikeMove[];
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
	const code = SUIT_INDEX[card.suit] * 13 + card.rank + (card.faceUp ? 52 : 0);
	return String.fromCharCode(40 + code);
}

function encodeCardList(cards: readonly FrenchCard[]): string {
	let encoded = '';
	for (let i = 0; i < cards.length; i += 1) {
		encoded += encodeCardChar(cards[i] as FrenchCard);
	}
	return encoded;
}

/**
 * Produces a symmetry-canonical state key by sorting tableau columns.
 * Includes `stockPasses` only when `maxStockPasses !== null` so unlimited-pass modes
 * collapse stock recycling loops into already-visited states.
 */
function serializeCanonicalBoard(board: KlondikeBoardState): string {
	const foundationKey =
		String.fromCharCode(40 + getFoundationTopRank(board.foundations, 'spades')) +
		String.fromCharCode(40 + getFoundationTopRank(board.foundations, 'hearts')) +
		String.fromCharCode(40 + getFoundationTopRank(board.foundations, 'diamonds')) +
		String.fromCharCode(40 + getFoundationTopRank(board.foundations, 'clubs'));

	const stockKey = encodeCardList(board.stock);
	const wasteKey = encodeCardList(board.waste);

	const tableauKeys: string[] = new Array(board.tableau.length);
	for (let col = 0; col < board.tableau.length; col += 1) {
		tableauKeys[col] = encodeCardList(board.tableau[col] as readonly FrenchCard[]);
	}
	tableauKeys.sort();

	const passKey = board.maxStockPasses !== null ? `|${board.stockPasses}` : '';
	return `${foundationKey}|${stockKey}|${wasteKey}${passKey}|${tableauKeys.join(',')}`;
}

/**
 * Estimates remaining work: strongly rewards uncovering face-down tableau cards
 * and moving cards from stock/waste/tableau into foundations.
 */
export function evaluateBoardHeuristic(board: KlondikeBoardState): number {
	const remainingCards = TOTAL_CARDS - getTotalFoundationCards(board.foundations);
	if (remainingCards === 0) {
		return 0;
	}

	let faceDownCount = 0;
	let emptyColumns = 0;

	for (const column of board.tableau) {
		if (column.length === 0) {
			emptyColumns += 1;
			continue;
		}
		for (const card of column) {
			if (!card.faceUp) {
				faceDownCount += 1;
			}
		}
	}

	const stockWasteCount = board.stock.length + board.waste.length;
	const score = remainingCards * 4 + faceDownCount * 10 + stockWasteCount * 2 - emptyColumns * 2;
	return Math.max(0, score);
}

/**
 * Drains an auto-complete-ready board directly to the foundations, returning the exact move list.
 */
function drainAutoCompleteMoves(board: KlondikeBoardState): {
	readonly board: KlondikeBoardState;
	readonly moves: readonly KlondikeMove[];
} {
	const moves: KlondikeMove[] = [];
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
 * Generates pruned, symmetry-reduced candidate moves for the Klondike solver.
 */
function generateSolverMoves(board: KlondikeBoardState): KlondikeMove[] {
	const moves: KlondikeMove[] = [];
	const firstEmptyCol = board.tableau.findIndex((col) => col.length === 0);

	// 1. Unsafe foundation moves (safe ones were already swept)
	if (board.waste.length > 0) {
		const wasteTop = board.waste[board.waste.length - 1] as FrenchCard;
		if (canPlaceOnFoundation(wasteTop, board.foundations)) {
			moves.push({ type: 'waste-to-foundation', suit: wasteTop.suit });
		}
	}

	for (let fromCol = 0; fromCol < TABLEAU_COUNT; fromCol += 1) {
		const column = board.tableau[fromCol] as readonly FrenchCard[];
		if (column.length === 0) {
			continue;
		}
		const bottomCard = column[column.length - 1] as FrenchCard;
		if (bottomCard.faceUp && canPlaceOnFoundation(bottomCard, board.foundations)) {
			moves.push({ type: 'tableau-to-foundation', fromCol, suit: bottomCard.suit });
		}
	}

	// 2. Tableau -> Tableau (prioritize full face-up runs that uncover face-down cards or empty columns,
	//    plus partial runs that immediately expose a foundation-eligible card)
	for (let fromCol = 0; fromCol < TABLEAU_COUNT; fromCol += 1) {
		const column = board.tableau[fromCol] as readonly FrenchCard[];
		if (column.length === 0) {
			continue;
		}
		const runStart = getMovableRunStartIndex(column);
		if (runStart === -1) {
			continue;
		}

		// Candidate start indices: full runStart, plus any partial split that exposes a foundation card
		const candidateStarts: number[] = [runStart];
		for (let idx = runStart + 1; idx < column.length; idx += 1) {
			const exposedAbove = column[idx - 1] as FrenchCard;
			if (exposedAbove.faceUp && canPlaceOnFoundation(exposedAbove, board.foundations)) {
				candidateStarts.push(idx);
			}
		}

		for (const cardIndex of candidateStarts) {
			const leadCard = column[cardIndex] as FrenchCard;

			if (leadCard.rank === 13) {
				// Avoid no-op King shift from index 0 to an empty column
				if (cardIndex > 0 && firstEmptyCol !== -1) {
					moves.push({
						type: 'tableau-to-tableau',
						fromCol,
						cardIndex,
						toCol: firstEmptyCol,
					});
				}
				continue;
			}

			for (let toCol = 0; toCol < TABLEAU_COUNT; toCol += 1) {
				if (toCol === fromCol) {
					continue;
				}
				const targetCol = board.tableau[toCol] as readonly FrenchCard[];
				if (targetCol.length > 0 && canPlaceOnTableau(leadCard, targetCol)) {
					moves.push({
						type: 'tableau-to-tableau',
						fromCol,
						cardIndex,
						toCol,
					});
				}
			}
		}
	}

	// 3. Waste -> Tableau
	if (board.waste.length > 0) {
		const wasteTop = board.waste[board.waste.length - 1] as FrenchCard;
		if (wasteTop.rank === 13) {
			if (firstEmptyCol !== -1) {
				moves.push({ type: 'waste-to-tableau', toCol: firstEmptyCol });
			}
		} else {
			for (let toCol = 0; toCol < TABLEAU_COUNT; toCol += 1) {
				const targetCol = board.tableau[toCol] as readonly FrenchCard[];
				if (targetCol.length > 0 && canPlaceOnTableau(wasteTop, targetCol)) {
					moves.push({ type: 'waste-to-tableau', toCol });
				}
			}
		}
	}

	// 4. Stock draw or recycle
	if (canDrawStock(board)) {
		moves.push({ type: 'draw-stock' });
	} else if (canRecycleStock(board)) {
		moves.push({ type: 'recycle-stock' });
	}

	return moves;
}

function reconstructSolution(goalNode: SearchNode, tailMoves: readonly KlondikeMove[]): KlondikeMove[] {
	const chain: SearchNode[] = [];
	let current: SearchNode | null = goalNode;
	while (current !== null) {
		chain.push(current);
		current = current.parent;
	}
	chain.reverse();

	const solution: KlondikeMove[] = [];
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
 * Bounded weighted A* Klondike solver.
 * Verifies winnable deals for Draw 1 (`easy`) and Draw 3 (`hard`) within `maxStates`,
 * returning a replayable move sequence when solvable.
 */
export function solveKlondike(initialBoard: KlondikeBoardState, options: SolverOptions = {}): SolverResult {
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

	visited.add(serializeCanonicalBoard(rootNode.board));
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
export function findHintMove(board: KlondikeBoardState, options: SolverOptions = {}): KlondikeMove | null {
	if (isWon(board)) {
		return null;
	}

	const solved = solveKlondike(board, {
		maxStates: options.maxStates ?? 1_500,
		heuristicWeight: options.heuristicWeight ?? DEFAULT_HEURISTIC_WEIGHT,
	});

	if (solved.solvable && solved.solution.length > 0) {
		return solved.solution[0] ?? null;
	}

	const candidates = generateSolverMoves(board);
	if (candidates.length === 0) {
		return null;
	}

	let bestMove: KlondikeMove | null = null;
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
