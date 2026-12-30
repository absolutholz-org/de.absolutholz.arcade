export interface WarSchema {
	readonly title: string;
	readonly description: string;
	readonly playButton: string;
	readonly lobby: {
		readonly setupHeading: string;
		readonly player1Label: string;
		readonly player2Label: string;
		readonly player1Default: string;
		readonly player2Default: string;
		readonly startGame: string;
		readonly rulesHeading: string;
		readonly acesHighLabel: string;
		readonly acesHighOn: string;
		readonly acesHighOff: string;
		readonly warBurnLabel: string;
		readonly warBurn1: string;
		readonly warBurn3: string;
		readonly shortDeckLabel: string;
		readonly shortDeckAllIn: string;
		readonly shortDeckLose: string;
		readonly collectionOrderLabel: string;
		readonly collectionShuffled: string;
		readonly collectionFixed: string;
		readonly endConditionLabel: string;
		readonly endConditionClassic: string;
		readonly endConditionRoundLimit: string;
		readonly endConditionCardTarget: string;
	};
	readonly arena: {
		readonly cardsCount: string;
		readonly holdToReady: string;
		readonly holding: string;
		readonly lockedRelease: string;
		readonly waitingOpponent: string;
		readonly warBanner: string;
		readonly warTieOnRank: string;
		readonly chainedWarBanner: string;
		readonly potCount: string;
		readonly roundNumber: string;
		readonly winsRound: string;
		readonly tieTriggersWar: string;
		readonly winsMatch: string;
		readonly drawMatch: string;
		readonly readyPrompt: string;
		readonly deckAriaLabel: string;
		readonly emptySlotAriaLabel: string;
		readonly burnCardsLabel: string;
		readonly keyboardHint: string;
		readonly announcedFlip: string;
	};
	readonly warOverlay: {
		readonly ariaLabel: string;
		readonly title: string;
		readonly chainedTitle: string;
		readonly dealingBurn: string;
		readonly holdDecider: string;
		readonly chainedTie: string;
		readonly winnerBanner: string;
		readonly drawBanner: string;
		readonly continueButton: string;
		readonly archivedPileLabel: string;
		readonly deciderSlotLabel: string;
	};
	readonly cards: {
		readonly rankShort: {
			readonly '1': string;
			readonly '2': string;
			readonly '3': string;
			readonly '4': string;
			readonly '5': string;
			readonly '6': string;
			readonly '7': string;
			readonly '8': string;
			readonly '9': string;
			readonly '10': string;
			readonly '11': string;
			readonly '12': string;
			readonly '13': string;
		};
		readonly rankName: {
			readonly '1': string;
			readonly '2': string;
			readonly '3': string;
			readonly '4': string;
			readonly '5': string;
			readonly '6': string;
			readonly '7': string;
			readonly '8': string;
			readonly '9': string;
			readonly '10': string;
			readonly '11': string;
			readonly '12': string;
			readonly '13': string;
		};
		readonly suits: {
			readonly spades: string;
			readonly hearts: string;
			readonly diamonds: string;
			readonly clubs: string;
		};
		readonly cardOf: string;
		readonly faceDown: string;
	};
	readonly controls: {
		readonly backToLobby: string;
		readonly rules: string;
		readonly restart: string;
	};
	readonly settings: {
		readonly title: string;
		readonly fourColor: {
			readonly label: string;
			readonly description: string;
		};
	};
	readonly buckets: {
		readonly classic: string;
		readonly 'round-limit': string;
		readonly 'card-target': string;
	};
	readonly victory: {
		readonly title: string;
		readonly drawTitle: string;
		readonly winnerMessage: string;
		readonly drawMessage: string;
		readonly playAgain: string;
		readonly backToMenu: string;
		readonly roundsPlayed: string;
		readonly warsTriggered: string;
		readonly deepestWar: string;
		readonly timeElapsed: string;
	};
}

export type WarTranslationContract = WarSchema;
