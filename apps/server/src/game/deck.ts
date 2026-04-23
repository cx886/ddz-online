import type { Card, CardRank, CardSuit } from "@ddz/shared";

const NORMAL_RANKS: CardRank[] = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"];
const SUITS: CardSuit[] = ["S", "H", "C", "D"];

const rankOrderMap: Record<CardRank, number> = {
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  "7": 7,
  "8": 8,
  "9": 9,
  "10": 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
  "2": 15,
  小王: 16,
  大王: 17
};

export const getCardOrder = (rank: CardRank): number => rankOrderMap[rank];

export const createDeck = (): Card[] => {
  const deck: Card[] = [];
  for (const rank of NORMAL_RANKS) {
    for (const suit of SUITS) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
        order: getCardOrder(rank)
      });
    }
  }

  deck.push({ id: "J-SMALL", suit: "J", rank: "小王", order: getCardOrder("小王") });
  deck.push({ id: "J-BIG", suit: "J", rank: "大王", order: getCardOrder("大王") });

  return deck;
};

export const shuffleDeck = (cards: Card[]): Card[] => {
  const cloned = [...cards];
  for (let i = cloned.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cloned[i], cloned[j]] = [cloned[j], cloned[i]];
  }
  return cloned;
};
