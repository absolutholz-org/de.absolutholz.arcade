import type { FocusEventHandler, KeyboardEventHandler, MouseEventHandler, PointerEventHandler, ReactNode } from 'react';
import type { CARD_ELEMENTS, CARD_SUITS } from './_PlayingCard.constants';

export type PlayingCardSuit = (typeof CARD_SUITS)[number];
export type PlayingCardElement = (typeof CARD_ELEMENTS)[number];

export interface PlayingCardProps {
	/** Whether the card face is revealed (`true`) or showing its geometric back (`false`). */
	faceUp: boolean;
	/** Accessible spoken label for screen readers (e.g. "Queen of Hearts" or "Face-down card"). */
	ariaLabel: string;
	/** Localized corner index label for standard French faces (e.g. "A", "10", "B", "D", "V", "R"). */
	rankLabel?: string;
	/** Standard French suit pip rendered in corners and center when `children` is omitted. */
	suit?: PlayingCardSuit;
	/** Enables accessible four-color suit ink mapping (Spades ink, Hearts danger, Diamonds info, Clubs success). */
	fourColor?: boolean;
	/** Custom face content replacing the default French suit/rank layout when `faceUp` is true. */
	children?: ReactNode;
	/** Visual and non-color selected state (outline + check indicator). */
	selected?: boolean;
	/** Visual hint destination or suggested move highlight. */
	hinted?: boolean;
	/** Disables interaction on button cards and dims appearance. */
	disabled?: boolean;
	/** Semantic root element (`button` for interactive cards, `div` for static display). */
	as?: PlayingCardElement;
	/** Explicit aria-pressed state for toggle-selectable button cards. */
	ariaPressed?: boolean;
	id?: string;
	className?: string;
	tabIndex?: number;
	onClick?: MouseEventHandler<HTMLElement>;
	onDoubleClick?: MouseEventHandler<HTMLElement>;
	onKeyDown?: KeyboardEventHandler<HTMLElement>;
	onPointerDown?: PointerEventHandler<HTMLElement>;
	onPointerUp?: PointerEventHandler<HTMLElement>;
	onFocus?: FocusEventHandler<HTMLElement>;
	onBlur?: FocusEventHandler<HTMLElement>;
}
