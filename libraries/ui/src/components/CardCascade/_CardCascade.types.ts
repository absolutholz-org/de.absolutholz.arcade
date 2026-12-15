import type { ReactNode } from 'react';
import type { CARD_CASCADE_DENSITIES, CARD_CASCADE_ORIENTATIONS, CARD_CASCADE_ROLES } from './_CardCascade.constants';

export type CardCascadeOrientation = (typeof CARD_CASCADE_ORIENTATIONS)[number];
export type CardCascadeDensity = (typeof CARD_CASCADE_DENSITIES)[number];
export type CardCascadeRole = (typeof CARD_CASCADE_ROLES)[number];

export interface CardCascadeProps {
	/** Pile stacking direction (`vertical` tableau, `horizontal` fan/waste, `flat` stacked pile). */
	orientation?: CardCascadeOrientation;
	/** Overlap density tier; automatically derived from pile length when omitted. */
	density?: CardCascadeDensity;
	/** Accessible label describing the pile or tableau column. */
	ariaLabel?: string;
	/** Optional semantic container role. */
	role?: CardCascadeRole;
	id?: string;
	className?: string;
	children?: ReactNode;
}
