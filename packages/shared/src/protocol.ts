import type { Card, PublicGameState, RoomStatePayload } from "./game-types";

export const C2S = {
  ROOM_CREATE: "room:create",
  ROOM_JOIN: "room:join",
  ROOM_LEAVE: "room:leave",
  GAME_READY: "game:ready",
  GAME_UNREADY: "game:unready",
  GAME_BID: "game:bid",
  GAME_PLAY_CARDS: "game:playCards",
  GAME_PASS: "game:pass"
} as const;

export const S2C = {
  ROOM_STATE: "room:state",
  GAME_START: "game:start",
  GAME_STATE: "game:state",
  GAME_ERROR: "game:error",
  GAME_OVER: "game:over"
} as const;

export interface ServerToClientEvents {
  [S2C.ROOM_STATE]: (payload: RoomStatePayload) => void;
  [S2C.GAME_START]: (payload: { handCards: Card[] }) => void;
  [S2C.GAME_STATE]: (payload: PublicGameState) => void;
  [S2C.GAME_ERROR]: (payload: { message: string }) => void;
  [S2C.GAME_OVER]: (payload: { winnerSeat: 0 | 1 | 2 }) => void;
}

export interface ClientToServerEvents {
  [C2S.ROOM_CREATE]: (payload: { nickname: string }, cb?: (res: { roomId: string; roomState: RoomStatePayload }) => void) => void;
  [C2S.ROOM_JOIN]: (
    payload: { roomId: string; nickname: string },
    cb?: (res: { ok: boolean; reason?: string; roomState?: RoomStatePayload }) => void
  ) => void;
  [C2S.ROOM_LEAVE]: (cb?: (res: { ok: boolean }) => void) => void;
  [C2S.GAME_READY]: () => void;
  [C2S.GAME_UNREADY]: () => void;
  [C2S.GAME_BID]: (payload: { rob: boolean }) => void;
  [C2S.GAME_PLAY_CARDS]: (payload: { cardIds: string[] }) => void;
  [C2S.GAME_PASS]: () => void;
}
