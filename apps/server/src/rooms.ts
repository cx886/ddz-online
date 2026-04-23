import type { Card, PlayerSeat, PublicGameState, RoomStatePayload } from "@ddz/shared";
import { createDeck, shuffleDeck } from "./game/deck.js";
import type { PlayPattern } from "./game/rules.js";

export interface Player {
  playerId: string;
  socketId: string;
  nickname: string;
  seat: PlayerSeat;
  ready: boolean;
  connected: boolean;
  handCards: Card[];
}

export interface Room {
  roomId: string;
  players: Player[];
  phase: "waiting" | "bidding" | "playing" | "finished";
  currentTurnSeat: PlayerSeat | null;
  landlordSeat: PlayerSeat | null;
  landlordCandidateSeat: PlayerSeat | null;
  bidCount: number;
  bottomCards: Card[];
  lastPlaySeat: PlayerSeat | null;
  lastPlayCards: Card[];
  lastPlayPattern: PlayPattern | null;
  passStreak: number;
  winnerSeat: PlayerSeat | null;
  actionMessage: string;
}

export const rooms = new Map<string, Room>();
export const playerRoomMap = new Map<string, string>();

export const nextSeat = (seat: PlayerSeat): PlayerSeat => ((seat + 1) % 3) as PlayerSeat;

export const createRoomStatePayload = (room: Room, playerId?: string): RoomStatePayload => {
  const me = playerId ? room.players.find((p) => p.playerId === playerId) : undefined;
  return {
    roomId: room.roomId,
    players: room.players.map((p) => ({
      playerId: p.playerId,
      nickname: p.nickname,
      seat: p.seat,
      ready: p.ready,
      connected: p.connected
    })),
    you: me
      ? {
          playerId: me.playerId,
          seat: me.seat,
          handCards: [...me.handCards].sort((a, b) => a.order - b.order)
        }
      : undefined,
    actionMessage: room.actionMessage
  };
};

export const createPublicGameState = (room: Room): PublicGameState => ({
  roomId: room.roomId,
  phase: room.phase,
  players: room.players.map((p) => ({
    playerId: p.playerId,
    nickname: p.nickname,
    seat: p.seat,
    handCount: p.handCards.length,
    ready: p.ready,
    connected: p.connected,
    role: room.landlordSeat === null ? null : room.landlordSeat === p.seat ? "landlord" : "farmer"
  })),
  currentTurnSeat: room.currentTurnSeat,
  landlordSeat: room.landlordSeat,
  bottomCards: room.landlordSeat === null ? [] : room.bottomCards,
  lastPlaySeat: room.lastPlaySeat,
  lastPlayCards: room.lastPlayCards,
  passStreak: room.passStreak,
  winnerSeat: room.winnerSeat,
  actionMessage: room.actionMessage
});

export const startGame = (room: Room): void => {
  const deck = shuffleDeck(createDeck());
  // Each round requires players to ready again after it ends.
  room.players.forEach((player) => {
    player.ready = false;
  });
  room.players.forEach((player, idx) => {
    const start = idx * 17;
    player.handCards = deck.slice(start, start + 17).sort((a, b) => a.order - b.order);
  });
  room.bottomCards = deck.slice(51);
  room.phase = "bidding";
  room.landlordSeat = null;
  room.landlordCandidateSeat = null;
  room.bidCount = 0;
  room.actionMessage = "抢地主开始";
  room.lastPlaySeat = null;
  room.lastPlayCards = [];
  room.lastPlayPattern = null;
  room.passStreak = 0;
  room.winnerSeat = null;
  room.currentTurnSeat = room.players[Math.floor(Math.random() * room.players.length)]?.seat ?? 0;
};
