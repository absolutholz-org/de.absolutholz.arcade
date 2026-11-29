import type { ReactNode } from 'react';

export interface GameLayoutProps {
	/**
	 * Top navigation header zone. Typically receives <GameHeader />.
	 */
	header: ReactNode;
	/**
	 * Optional informational bar above the board (e.g. timer, counters, status meters).
	 */
	status?: ReactNode;
	/**
	 * Main interactive game board/canvas area.
	 */
	children: ReactNode;
	/**
	 * Optional game-specific controls rendered below the board (e.g. keypad, action buttons).
	 */
	controls?: ReactNode;
	/**
	 * Bottom dock for common game controls (e.g. Undo, Redo, Restart, New Game).
	 */
	toolbar?: ReactNode;
}
