import { create } from "zustand";
import type { Card, PublicGameState, RoomStatePayload } from "@ddz/shared";

interface AppState {
  nickname: string;
  roomState: RoomStatePayload | null;
  gameState: PublicGameState | null;
  handCards: Card[];
  selectedCardIds: string[];
  errorMessage: string;
  setNickname: (name: string) => void;
  setRoomState: (state: RoomStatePayload) => void;
  setGameState: (state: PublicGameState) => void;
  setHandCards: (cards: Card[]) => void;
  toggleCard: (cardId: string) => void;
  clearSelection: () => void;
  setError: (msg: string) => void;
  resetRoomSession: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  nickname: "",
  roomState: null,
  gameState: null,
  handCards: [],
  selectedCardIds: [],
  errorMessage: "",
  setNickname: (name) => set({ nickname: name }),
  setRoomState: (state) =>
    set({
      roomState: state,
      handCards: state.you?.handCards ?? []
    }),
  setGameState: (state) => set({ gameState: state }),
  setHandCards: (cards) => set({ handCards: cards }),
  toggleCard: (cardId) =>
    set((prev) => ({
      selectedCardIds: prev.selectedCardIds.includes(cardId)
        ? prev.selectedCardIds.filter((id) => id !== cardId)
        : [...prev.selectedCardIds, cardId]
    })),
  clearSelection: () => set({ selectedCardIds: [] }),
  setError: (msg) => set({ errorMessage: msg }),
  resetRoomSession: () =>
    set({
      roomState: null,
      gameState: null,
      handCards: [],
      selectedCardIds: [],
      errorMessage: ""
    })
}));
