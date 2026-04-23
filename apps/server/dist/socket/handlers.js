import { nanoid } from "nanoid";
import { C2S, S2C } from "@ddz/shared";
import { analyzePlayPatterns, canBeat } from "../game/rules.js";
import { createPublicGameState, createRoomStatePayload, nextSeat, playerRoomMap, rooms, startGame } from "../rooms.js";
const getNicknameBySeat = (room, seat) => {
    return room.players.find((p) => p.seat === seat)?.nickname ?? `座位${seat}`;
};
const broadcastRoomState = (io, room) => {
    for (const player of room.players) {
        io.to(player.socketId).emit(S2C.ROOM_STATE, createRoomStatePayload(room, player.playerId));
    }
};
const getPlayer = (socket) => {
    const roomId = playerRoomMap.get(socket.id);
    if (!roomId)
        return null;
    const room = rooms.get(roomId);
    if (!room)
        return null;
    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player)
        return null;
    return { room, player };
};
const trySettleGame = (io, room, player) => {
    if (player.handCards.length !== 0)
        return false;
    room.phase = "finished";
    room.winnerSeat = player.seat;
    room.actionMessage = `${player.nickname} 获胜，本局结束`;
    room.players.forEach((p) => {
        p.ready = false;
    });
    io.to(room.roomId).emit(S2C.GAME_STATE, createPublicGameState(room));
    io.to(room.roomId).emit(S2C.GAME_OVER, { winnerSeat: player.seat });
    broadcastRoomState(io, room);
    return true;
};
const validateCardsOwnership = (player, cardIds) => {
    const handSet = new Set(player.handCards.map((c) => c.id));
    for (const cardId of cardIds) {
        if (!handSet.has(cardId))
            return null;
    }
    const selected = player.handCards.filter((c) => cardIds.includes(c.id));
    if (selected.length !== cardIds.length)
        return null;
    return selected;
};
const removePlayedCards = (player, cards) => {
    const removeSet = new Set(cards.map((c) => c.id));
    player.handCards = player.handCards.filter((c) => !removeSet.has(c.id));
};
const endRoundOnPlayerLeave = (io, room, player) => {
    room.players.forEach((p) => {
        p.ready = false;
    });
    room.phase = "finished";
    room.winnerSeat = null;
    room.landlordSeat = null;
    room.landlordCandidateSeat = null;
    room.bidCount = 0;
    room.bottomCards = [];
    room.currentTurnSeat = null;
    room.lastPlaySeat = null;
    room.lastPlayCards = [];
    room.lastPlayPattern = null;
    room.passStreak = 0;
    room.actionMessage = `${player.nickname} 退出了房间，本局结束`;
    io.to(room.roomId).emit(S2C.GAME_STATE, createPublicGameState(room));
};
export const bindSocketHandlers = (io, socket) => {
    socket.on(C2S.ROOM_CREATE, ({ nickname }, cb) => {
        const roomId = nanoid(6).toUpperCase();
        const playerId = nanoid(10);
        const room = {
            roomId,
            players: [
                {
                    playerId,
                    socketId: socket.id,
                    nickname: nickname.trim() || "Player",
                    seat: 0,
                    ready: false,
                    connected: true,
                    handCards: []
                }
            ],
            phase: "waiting",
            currentTurnSeat: null,
            landlordSeat: null,
            landlordCandidateSeat: null,
            bidCount: 0,
            bottomCards: [],
            lastPlaySeat: null,
            lastPlayCards: [],
            lastPlayPattern: null,
            passStreak: 0,
            winnerSeat: null,
            actionMessage: `${nickname.trim() || "Player"} 创建了房间`
        };
        rooms.set(roomId, room);
        playerRoomMap.set(socket.id, roomId);
        socket.join(roomId);
        broadcastRoomState(io, room);
        cb?.({
            roomId,
            roomState: createRoomStatePayload(room, playerId)
        });
    });
    socket.on(C2S.ROOM_JOIN, ({ roomId, nickname }, cb) => {
        const room = rooms.get(roomId.trim().toUpperCase());
        if (!room) {
            cb?.({ ok: false, reason: "房间不存在" });
            return;
        }
        const existingInRoom = room.players.find((p) => p.socketId === socket.id);
        if (existingInRoom) {
            existingInRoom.connected = true;
            if (nickname.trim()) {
                existingInRoom.nickname = nickname.trim();
            }
            playerRoomMap.set(socket.id, room.roomId);
            socket.join(room.roomId);
            broadcastRoomState(io, room);
            cb?.({
                ok: true,
                roomState: createRoomStatePayload(room, existingInRoom.playerId)
            });
            return;
        }
        const existingRoomId = playerRoomMap.get(socket.id);
        if (existingRoomId && existingRoomId !== room.roomId) {
            cb?.({ ok: false, reason: "你已在其他房间" });
            return;
        }
        if (room.players.length >= 3) {
            cb?.({ ok: false, reason: "房间已满" });
            return;
        }
        if (room.phase === "playing" || room.phase === "bidding") {
            cb?.({ ok: false, reason: "游戏已开始" });
            return;
        }
        const occupied = new Set(room.players.map((p) => p.seat));
        const seat = [0, 1, 2].find((s) => !occupied.has(s));
        if (seat === undefined) {
            cb?.({ ok: false, reason: "没有可用座位" });
            return;
        }
        room.players.push({
            playerId: nanoid(10),
            socketId: socket.id,
            nickname: nickname.trim() || "Player",
            seat,
            ready: false,
            connected: true,
            handCards: []
        });
        room.actionMessage = `${nickname.trim() || "Player"} 加入了房间`;
        playerRoomMap.set(socket.id, room.roomId);
        socket.join(room.roomId);
        broadcastRoomState(io, room);
        cb?.({
            ok: true,
            roomState: createRoomStatePayload(room, room.players[room.players.length - 1]?.playerId)
        });
    });
    socket.on(C2S.ROOM_LEAVE, (cb) => {
        const got = getPlayer(socket);
        if (!got) {
            cb?.({ ok: true });
            return;
        }
        const { room, player } = got;
        room.players = room.players.filter((p) => p.socketId !== socket.id);
        playerRoomMap.delete(socket.id);
        socket.leave(room.roomId);
        if (!room.players.length) {
            rooms.delete(room.roomId);
            cb?.({ ok: true });
            return;
        }
        room.actionMessage = `${player.nickname} 退出了房间`;
        room.players.forEach((p) => {
            p.ready = false;
        });
        if (room.phase === "playing" || room.phase === "bidding") {
            endRoundOnPlayerLeave(io, room, player);
        }
        broadcastRoomState(io, room);
        cb?.({ ok: true });
    });
    socket.on(C2S.GAME_READY, () => {
        const got = getPlayer(socket);
        if (!got)
            return;
        const { room, player } = got;
        if (room.phase === "playing" || room.phase === "bidding") {
            socket.emit(S2C.GAME_ERROR, { message: "当前对局进行中，暂不能准备下一把" });
            return;
        }
        player.ready = true;
        room.actionMessage = `${player.nickname} 已准备`;
        broadcastRoomState(io, room);
        if (room.players.length === 3 && room.players.every((p) => p.ready)) {
            startGame(room);
            room.actionMessage = `抢地主开始，${getNicknameBySeat(room, room.currentTurnSeat ?? 0)} 先抢`;
            for (const p of room.players) {
                io.to(p.socketId).emit(S2C.GAME_START, { handCards: p.handCards });
            }
            io.to(room.roomId).emit(S2C.GAME_STATE, createPublicGameState(room));
            broadcastRoomState(io, room);
        }
    });
    socket.on(C2S.GAME_UNREADY, () => {
        const got = getPlayer(socket);
        if (!got)
            return;
        const { room, player } = got;
        if (room.phase === "playing" || room.phase === "bidding") {
            socket.emit(S2C.GAME_ERROR, { message: "当前对局进行中，不能取消准备" });
            return;
        }
        player.ready = false;
        room.actionMessage = `${player.nickname} 取消了准备`;
        broadcastRoomState(io, room);
    });
    socket.on(C2S.GAME_BID, ({ rob }) => {
        const got = getPlayer(socket);
        if (!got)
            return;
        const { room, player } = got;
        if (room.phase !== "bidding")
            return;
        if (room.currentTurnSeat !== player.seat) {
            socket.emit(S2C.GAME_ERROR, { message: "还没轮到你抢地主" });
            return;
        }
        if (rob) {
            room.landlordCandidateSeat = player.seat;
            room.actionMessage = `${player.nickname} 抢地主`;
        }
        else {
            room.actionMessage = `${player.nickname} 不抢`;
        }
        room.bidCount += 1;
        if (room.bidCount < 3) {
            room.currentTurnSeat = nextSeat(player.seat);
            io.to(room.roomId).emit(S2C.GAME_STATE, createPublicGameState(room));
            broadcastRoomState(io, room);
            return;
        }
        const fallbackSeat = room.players[Math.floor(Math.random() * room.players.length)]?.seat ?? 0;
        const landlordSeat = room.landlordCandidateSeat ?? fallbackSeat;
        const landlord = room.players.find((p) => p.seat === landlordSeat);
        if (!landlord)
            return;
        room.landlordSeat = landlordSeat;
        landlord.handCards = [...landlord.handCards, ...room.bottomCards].sort((a, b) => a.order - b.order);
        room.phase = "playing";
        room.currentTurnSeat = landlordSeat;
        room.lastPlaySeat = null;
        room.lastPlayCards = [];
        room.lastPlayPattern = null;
        room.passStreak = 0;
        room.actionMessage = `${landlord.nickname} 成为地主，开始出牌`;
        io.to(room.roomId).emit(S2C.GAME_STATE, createPublicGameState(room));
        broadcastRoomState(io, room);
    });
    socket.on(C2S.GAME_PLAY_CARDS, ({ cardIds }) => {
        const got = getPlayer(socket);
        if (!got)
            return;
        const { room, player } = got;
        if (room.phase !== "playing")
            return;
        if (room.currentTurnSeat !== player.seat) {
            socket.emit(S2C.GAME_ERROR, { message: "还没轮到你出牌" });
            return;
        }
        if (!cardIds.length) {
            socket.emit(S2C.GAME_ERROR, { message: "请选择要出的牌" });
            return;
        }
        const selectedCards = validateCardsOwnership(player, cardIds);
        if (!selectedCards) {
            socket.emit(S2C.GAME_ERROR, { message: "出牌数据不合法" });
            return;
        }
        const candidatePatterns = analyzePlayPatterns(selectedCards);
        if (!candidatePatterns.length) {
            socket.emit(S2C.GAME_ERROR, { message: "不符合斗地主牌型规则" });
            return;
        }
        let chosenPattern = candidatePatterns[0];
        if (room.lastPlayPattern) {
            const beatable = candidatePatterns
                .filter((pattern) => canBeat(pattern, room.lastPlayPattern))
                .sort((a, b) => a.primaryOrder - b.primaryOrder);
            if (!beatable.length) {
                socket.emit(S2C.GAME_ERROR, { message: "你的牌无法压过上一手" });
                return;
            }
            chosenPattern = beatable[0];
        }
        removePlayedCards(player, selectedCards);
        room.lastPlayCards = selectedCards;
        room.lastPlaySeat = player.seat;
        room.lastPlayPattern = chosenPattern;
        room.passStreak = 0;
        room.actionMessage = `${player.nickname} 出牌：${selectedCards.map((c) => c.rank).join(" ")}`;
        if (trySettleGame(io, room, player)) {
            return;
        }
        room.currentTurnSeat = nextSeat(player.seat);
        io.to(room.roomId).emit(S2C.GAME_STATE, createPublicGameState(room));
        broadcastRoomState(io, room);
    });
    socket.on(C2S.GAME_PASS, () => {
        const got = getPlayer(socket);
        if (!got)
            return;
        const { room, player } = got;
        if (room.phase !== "playing")
            return;
        if (room.currentTurnSeat !== player.seat) {
            socket.emit(S2C.GAME_ERROR, { message: "还没轮到你操作" });
            return;
        }
        if (!room.lastPlayPattern) {
            socket.emit(S2C.GAME_ERROR, { message: "新一轮首家必须出牌" });
            return;
        }
        room.passStreak += 1;
        room.currentTurnSeat = nextSeat(player.seat);
        room.actionMessage = `${player.nickname} 选择不出`;
        if (room.passStreak >= 2) {
            room.passStreak = 0;
            room.lastPlayCards = [];
            room.lastPlaySeat = null;
            room.lastPlayPattern = null;
            room.actionMessage = `新一轮开始，${getNicknameBySeat(room, room.currentTurnSeat)} 先出`;
        }
        io.to(room.roomId).emit(S2C.GAME_STATE, createPublicGameState(room));
        broadcastRoomState(io, room);
    });
    socket.on("disconnect", () => {
        const roomId = playerRoomMap.get(socket.id);
        if (!roomId)
            return;
        const room = rooms.get(roomId);
        playerRoomMap.delete(socket.id);
        if (!room)
            return;
        const player = room.players.find((p) => p.socketId === socket.id);
        if (!player)
            return;
        room.players = room.players.filter((p) => p.socketId !== socket.id);
        if (!room.players.length) {
            rooms.delete(room.roomId);
            return;
        }
        room.actionMessage = `${player.nickname} 退出了房间`;
        room.players.forEach((p) => {
            p.ready = false;
        });
        if (room.phase === "playing" || room.phase === "bidding") {
            endRoundOnPlayerLeave(io, room, player);
        }
        broadcastRoomState(io, room);
    });
};
