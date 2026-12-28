export const CARD_SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;

export const CARD_ELEMENTS = ['button', 'div'] as const;

/** Localized court rank corner indices (EN/PT: J/Q/K, DE: B/D/K, FR: V/D/R) rendered with a large center letter. */
export const COURT_RANK_LABELS: ReadonlySet<string> = new Set(['J', 'Q', 'K', 'B', 'D', 'V', 'R']);

export const CARD_SUIT_PATHS = {
	spades: 'M12 2C12 2 4 9.2 4 14.2C4 17.1 6.2 19 8.7 19C10.1 19 11.2 18.3 11.8 17.4C11.7 19.2 10.9 20.8 9.2 22H14.8C13.1 20.8 12.3 19.2 12.2 17.4C12.8 18.3 13.9 19 15.3 19C17.8 19 20 17.1 20 14.2C20 9.2 12 2 12 2Z',
	hearts: 'M12 21.2C12 21.2 3.5 15.1 3.5 8.9C3.5 5.6 6 3.2 8.9 3.2C10.6 3.2 11.6 4.1 12 5.2C12.4 4.1 13.4 3.2 15.1 3.2C18 3.2 20.5 5.6 20.5 8.9C20.5 15.1 12 21.2 12 21.2Z',
	diamonds: 'M12 2L20.5 12L12 22L3.5 12L12 2Z',
	clubs: 'M12 2.5C9.7 2.5 7.8 4.4 7.8 6.7C7.8 7.9 8.3 9 9.1 9.7C8.5 9.5 7.9 9.3 7.2 9.3C4.9 9.3 3 11.2 3 13.5C3 15.8 4.9 17.7 7.2 17.7C8.9 17.7 10.4 16.7 11.1 15.2C11 17.8 10.2 20.1 8.8 21.5H15.2C13.8 20.1 13 17.8 12.9 15.2C13.6 16.7 15.1 17.7 16.8 17.7C19.1 17.7 21 15.8 21 13.5C21 11.2 19.1 9.3 16.8 9.3C16.1 9.3 15.5 9.5 14.9 9.7C15.7 9 16.2 7.9 16.2 6.7C16.2 4.4 14.3 2.5 12 2.5Z',
} as const;

export const CARD_SELECTED_CHECK_PATH = 'M5 12.5L9.5 17L19 7.5';
