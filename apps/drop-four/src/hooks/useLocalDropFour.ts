import { useCallback, useEffect, useState } from 'react';
import { createInitialState, isValidDrop, reduceDropFour } from '../engine/dropFourEngine.ts';
import { clearActiveGame, loadActiveGame, saveActiveGame } from '../engine/storage.ts';
import type { DropFourState } from '../engine/types.ts';

export interface UseLocalDropFourOptions {
	readonly enabled: boolean;
	readonly initialPlayer1Name: string;
	readonly initialPlayer2Name: string;
	readonly profileDisplayName?: string;
	readonly hasExplicitPlayer1: boolean;
}

export interface UseLocalDropFourReturn {
	readonly state: DropFourState;
	readonly dropDisc: (col: number) => DropFourState | null;
	readonly resetGame: () => void;
	readonly clearSaved: () => Promise<void>;
}

/**
 * Strictly 2-player local Pass & Play state hook for Drop Four (zero network overhead).
 */
export function useLocalDropFour({
	enabled,
	initialPlayer1Name,
	initialPlayer2Name,
	profileDisplayName,
	hasExplicitPlayer1,
}: UseLocalDropFourOptions): UseLocalDropFourReturn {
	const [state, setState] = useState<DropFourState>(() =>
		createInitialState('red', initialPlayer1Name || 'Player 1', initialPlayer2Name || 'Player 2'),
	);

	// Sync Player 1 name with user profile when no explicit query param was provided
	useEffect(() => {
		if (!enabled || hasExplicitPlayer1) return;
		const trimmed = profileDisplayName?.trim();
		if (!trimmed) return;

		setState((prev) => {
			if (prev.moveCount === 0 && prev.player1Name !== trimmed) {
				return { ...prev, player1Name: trimmed };
			}
			return prev;
		});
	}, [enabled, hasExplicitPlayer1, profileDisplayName]);

	// Resume saved active game if ?resume=true and not ?new=true
	useEffect(() => {
		if (!enabled || typeof window === 'undefined') return;
		const params = new URLSearchParams(window.location.search);
		if (params.get('resume') === 'true' && params.get('new') !== 'true') {
			void loadActiveGame().then((saved) => {
				if (saved && !saved.isComplete) {
					setState(saved);
				}
			});
		}
	}, [enabled]);

	const dropDisc = useCallback(
		(col: number): DropFourState | null => {
			if (!enabled || !isValidDrop(state, col, state.currentTurn)) {
				return null;
			}

			const nextState = reduceDropFour(state, {
				type: 'DROP_DISC',
				payload: { col, senderDisc: state.currentTurn },
			});

			setState(nextState);

			if (nextState.isComplete) {
				void clearActiveGame();
			} else {
				void saveActiveGame(nextState);
			}

			return nextState;
		},
		[enabled, state],
	);

	const resetGame = useCallback(() => {
		if (!enabled) return;
		void clearActiveGame();
		setState((prev) => reduceDropFour(prev, { type: 'RESET_GAME' }));
	}, [enabled]);

	const clearSaved = useCallback(async () => {
		await clearActiveGame();
	}, []);

	return {
		state,
		dropDisc,
		resetGame,
		clearSaved,
	};
}
