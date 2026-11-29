import type { ReactNode } from 'react';

export interface GameHeaderProps {
	/**
	 * Navigation target URL for returning to the lobby.
	 */
	backHref?: string;
	/**
	 * Accessible label and tooltip for the back/lobby button.
	 */
	backLabel?: string;
	/**
	 * Optional click callback when the lobby/back button is triggered.
	 */
	onBackClick?: () => void;
	/**
	 * Optional difficulty or level indicator string or node (e.g. 'Easy', 'Hard').
	 */
	difficulty?: ReactNode;
	/**
	 * Slot or node for elapsed timer, strictly centered.
	 */
	timer?: ReactNode;
	/**
	 * Trigger callback for opening game rules dialog.
	 */
	onOpenRules?: () => void;
	/**
	 * Accessible label and tooltip for rules trigger.
	 */
	rulesLabel?: string;
	/**
	 * Trigger callback for opening game settings dialog.
	 */
	onOpenSettings?: () => void;
	/**
	 * Accessible label and tooltip for settings trigger.
	 */
	settingsLabel?: string;
	/**
	 * Optional additional action buttons or controls rendered in the right utility cluster.
	 */
	actions?: ReactNode;
}
