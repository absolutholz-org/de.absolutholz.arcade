import type { FocusEventHandler, KeyboardEventHandler, MouseEventHandler, PointerEventHandler, ReactNode } from 'react';
import type { PLAYING_CARD_SLOT_ELEMENTS, PLAYING_CARD_SLOT_SUITS } from './_PlayingCardSlot.constants';

export type PlayingCardSlotSuit = (typeof PLAYING_CARD_SLOT_SUITS)[number];
export type PlayingCardSlotElement = (typeof PLAYING_CARD_SLOT_ELEMENTS)[number];

export interface PlayingCardSlotProps {
	/** Accessible label describing the empty pile, foundation, or free cell. */
	ariaLabel: string;
	/** Semantic root element (`button` for interactive drop/recycle targets, `div` for static wells). */
	as?: PlayingCardSlotElement;
	/** Optional French suit watermark displayed inside foundation slots. */
	suitWatermark?: PlayingCardSlotSuit;
	/** Optional short visual label inside the empty well (e.g. localized rank mark). */
	label?: string;
	/** Highlights the slot as an active valid drop or placement destination. */
	highlighted?: boolean;
	/** Disables interaction on button slots. */
	disabled?: boolean;
	/** Optional custom emblem or icon content inside the slot. */
	children?: ReactNode;
	id?: string;
	className?: string;
	tabIndex?: number;
	onClick?: MouseEventHandler<HTMLElement>;
	onKeyDown?: KeyboardEventHandler<HTMLElement>;
	onPointerDown?: PointerEventHandler<HTMLElement>;
	onPointerUp?: PointerEventHandler<HTMLElement>;
	onFocus?: FocusEventHandler<HTMLElement>;
	onBlur?: FocusEventHandler<HTMLElement>;
}
