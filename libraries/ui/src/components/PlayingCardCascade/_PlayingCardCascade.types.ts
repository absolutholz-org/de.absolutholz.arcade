import type { ReactNode } from 'react';
import type {
	PLAYING_CARD_CASCADE_DENSITIES,
	PLAYING_CARD_CASCADE_ORIENTATIONS,
	PLAYING_CARD_CASCADE_ROLES,
} from './_PlayingCardCascade.constants';

export type PlayingCardCascadeOrientation = (typeof PLAYING_CARD_CASCADE_ORIENTATIONS)[number];
export type PlayingCardCascadeDensity = (typeof PLAYING_CARD_CASCADE_DENSITIES)[number];
export type PlayingCardCascadeRole = (typeof PLAYING_CARD_CASCADE_ROLES)[number];

export interface PlayingCardCascadeProps {
	/** Pile stacking direction (`vertical` tableau, `horizontal` fan/waste, `flat` stacked pile). */
	orientation?: PlayingCardCascadeOrientation;
	/** Overlap density tier; automatically derived from pile length when omitted. */
	density?: PlayingCardCascadeDensity;
	/** Accessible label describing the pile or tableau column. */
	ariaLabel?: string;
	/** Optional semantic container role. */
	role?: PlayingCardCascadeRole;
	id?: string;
	className?: string;
	children?: ReactNode;
}
