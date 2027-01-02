export type BackgammonPlayer = 'player1' | 'player2';

export type MatchLength = 1 | 3 | 5 | 7;

export type BackgammonMode = 'local' | 'online';

export type BackgammonPhase =
	| 'opening_roll'
	| 'rolling'
	| 'cube_offered'
	| 'moving'
	| 'no_moves'
	| 'game_over'
	| 'match_over';

export type WinType = 'standard' | 'gammon' | 'backgammon' | 'resign_cube';

export type MoveSource = number | 'bar';
export type MoveTarget = number | 'off';

export interface PointState {
	readonly owner: BackgammonPlayer | null;
	readonly count: number;
}

export interface BackgammonConfig {
	readonly mode: BackgammonMode;
	readonly useDoublingCube: boolean;
	readonly matchLength: MatchLength;
	readonly trackGammons: boolean;
}

export interface BackgammonMove {
	readonly from: MoveSource;
	readonly to: MoveTarget;
	readonly die: number;
	readonly isHit: boolean;
}

export interface TurnSnapshot {
	readonly points: readonly PointState[];
	readonly bar: Readonly<Record<BackgammonPlayer, number>>;
	readonly borneOff: Readonly<Record<BackgammonPlayer, number>>;
	readonly remainingMoves: readonly number[];
	readonly hitsInTurn: number;
	readonly lastMove: BackgammonMove | null;
}

export interface BackgammonGameResult {
	readonly winner: BackgammonPlayer;
	readonly winType: WinType;
	readonly pointsAwarded: number;
}

export interface BackgammonState {
	readonly points: readonly PointState[];
	readonly bar: Readonly<Record<BackgammonPlayer, number>>;
	readonly borneOff: Readonly<Record<BackgammonPlayer, number>>;
	readonly dice: readonly [number, number] | null;
	readonly remainingMoves: readonly number[];
	readonly turn: BackgammonPlayer;
	readonly startingPlayer: BackgammonPlayer;
	readonly phase: BackgammonPhase;
	readonly turnHistory: readonly TurnSnapshot[];
	readonly config: BackgammonConfig;
	readonly cubeValue: number;
	readonly cubeOwner: BackgammonPlayer | null;
	readonly cubeOffered: boolean;
	readonly cubeOfferedBy: BackgammonPlayer | null;
	readonly player1Name: string;
	readonly player2Name: string;
	readonly matchScore: Readonly<Record<BackgammonPlayer, number>>;
	readonly hitsInMatch: Readonly<Record<BackgammonPlayer, number>>;
	readonly totalMoves: number;
	readonly lastMove: BackgammonMove | null;
	readonly lastGameResult: BackgammonGameResult | null;
	readonly winner: BackgammonPlayer | null;
	readonly isComplete: boolean;
}

export type BackgammonOnlineAction =
	| {
			readonly type: 'COMMIT_TURN';
			readonly payload: {
				readonly nextState: BackgammonState;
			};
	  }
	| {
			readonly type: 'OFFER_DOUBLE';
	  }
	| {
			readonly type: 'ACCEPT_DOUBLE';
	  }
	| {
			readonly type: 'DECLINE_DOUBLE';
	  }
	| {
			readonly type: 'START_NEXT_GAME';
	  };
