export type PlayerSeat = 0 | 1 | 2;

export type CardSuit = "S" | "H" | "C" | "D" | "J";

export type CardRank =
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "J"
  | "Q"
  | "K"
  | "A"
  | "2"
  | "小王"
  | "大王";

export interface Card {
  id: string;
  suit: CardSuit;
  rank: CardRank;
  order: number;
}

export type GamePhase = "waiting" | "bidding" | "playing" | "finished";
export type PlayerRole = "landlord" | "farmer" | null;

export interface PlayerPublicState {
  playerId: string;
  nickname: string;
  seat: PlayerSeat;
  handCount: number;
  ready: boolean;
  connected: boolean;
  role: PlayerRole;
}

export interface PublicGameState {
  roomId: string;
  phase: GamePhase;
  players: PlayerPublicState[];
  currentTurnSeat: PlayerSeat | null;
  landlordSeat: PlayerSeat | null;
  bottomCards: Card[];
  lastPlaySeat: PlayerSeat | null;
  lastPlayCards: Card[];
  passStreak: number;
  winnerSeat: PlayerSeat | null;
  actionMessage: string;
}

export interface RoomStatePayload {
  roomId: string;
  players: Array<{
    playerId: string;
    nickname: string;
    seat: PlayerSeat;
    ready: boolean;
    connected: boolean;
  }>;
  you?: {
    playerId: string;
    seat: PlayerSeat;
    handCards: Card[];
  };
  actionMessage: string;
}
