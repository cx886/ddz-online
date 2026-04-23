import { createDeck, shuffleDeck } from "./game/deck.js";
export const rooms = new Map();
export const playerRoomMap = new Map();
export const nextSeat = (seat) => ((seat + 1) % 3);
export const createRoomStatePayload = (room, playerId) => {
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
export const createPublicGameState = (room) => ({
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
export const startGame = (room) => {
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
