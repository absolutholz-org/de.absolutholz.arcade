import type { FrenchCard } from '@arcade/lib-cards/french';

export type PlayerId = 'player1' | 'player2';
export type RoundWinner = PlayerId | 'tie' | null;
export type MatchWinner = PlayerId | 'draw' | null;

export type WarBurnCount = 1 | 3;
export type ShortDeckRule = 'all-in' | 'lose';
export type CollectionOrder = 'shuffled' | 'fixed';
export type EndCondition = 'classic' | 'round-limit' | 'card-target';

export interface WarConfig {
	readonly acesHigh: boolean;
	readonly warBurnCount: WarBurnCount;
	readonly shortDeckRule: ShortDeckRule;
	readonly collectionOrder: CollectionOrder;
	readonly endCondition: EndCondition;
	readonly roundLimit: number;
	readonly cardTarget: number;
}

export const DEFAULT_WAR_CONFIG: WarConfig = {
	acesHigh: true,
	warBurnCount: 3,
	shortDeckRule: 'all-in',
	collectionOrder: 'shuffled',
	endCondition: 'classic',
	roundLimit: 50,
	cardTarget: 36,
};

export interface WarState {
	readonly config: WarConfig;
	readonly seed: number;
	readonly rngStep: number;
	readonly player1Deck: readonly FrenchCard[];
	readonly player2Deck: readonly FrenchCard[];
	readonly player1Card: FrenchCard | null;
	readonly player2Card: FrenchCard | null;
	readonly player1BurnCards: readonly FrenchCard[];
	readonly player2BurnCards: readonly FrenchCard[];
	readonly potCards: readonly FrenchCard[];
	readonly lastPotSize: number;
	readonly inWar: boolean;
	readonly warDepth: number;
	readonly maxWarDepth: number;
	readonly warsTriggered: number;
	readonly roundCount: number;
	readonly lastWinner: RoundWinner;
	readonly matchWinner: MatchWinner;
}

export interface WarSettings extends Record<string, unknown> {
	readonly fourColor: boolean;
}

export const DEFAULT_WAR_SETTINGS: WarSettings = {
	fourColor: false,
};

export interface WarSessionSnapshot {
	readonly state: WarState;
	readonly player1Name: string;
	readonly player2Name: string;
	readonly elapsedSeconds: number;
	readonly updatedAt: number;
}
