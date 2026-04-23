import { useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { C2S, S2C, type PublicGameState, type RoomStatePayload, type Card } from "@ddz/shared";
import { getSocket } from "../socket/client";
import { useAppStore } from "../store/useAppStore";

export const GamePage = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const socket = getSocket();
  const joinAttemptedRoomRef = useRef<string | null>(null);
  const {
    roomState,
    gameState,
    handCards,
    selectedCardIds,
    errorMessage,
    setRoomState,
    setGameState,
    setHandCards,
    toggleCard,
    clearSelection,
    setError,
    resetRoomSession
  } = useAppStore();

  useEffect(() => {
    const onRoomState = (payload: RoomStatePayload) => {
      setRoomState(payload);
    };
    const onGameState = (payload: PublicGameState) => {
      setGameState(payload);
    };
    const onGameStart = (payload: { handCards: Card[] }) => {
      setHandCards(payload.handCards);
      clearSelection();
    };
    const onGameError = (payload: { message: string }) => {
      setError(payload.message);
    };
    const onGameOver = (payload: { winnerSeat: 0 | 1 | 2 }) => {
      setError(`游戏结束，赢家座位: ${payload.winnerSeat}`);
    };

    socket.on(S2C.ROOM_STATE, onRoomState);
    socket.on(S2C.GAME_STATE, onGameState);
    socket.on(S2C.GAME_START, onGameStart);
    socket.on(S2C.GAME_ERROR, onGameError);
    socket.on(S2C.GAME_OVER, onGameOver);

    return () => {
      socket.off(S2C.ROOM_STATE, onRoomState);
      socket.off(S2C.GAME_STATE, onGameState);
      socket.off(S2C.GAME_START, onGameStart);
      socket.off(S2C.GAME_ERROR, onGameError);
      socket.off(S2C.GAME_OVER, onGameOver);
    };
  }, [socket, setRoomState, setGameState, setHandCards, clearSelection, setError]);

  useEffect(() => {
    if (!roomId) {
      navigate("/");
      return;
    }
    if (joinAttemptedRoomRef.current !== roomId) {
      joinAttemptedRoomRef.current = null;
    }

    if (roomState?.roomId === roomId && roomState.you) {
      joinAttemptedRoomRef.current = roomId;
      return;
    }
    if (joinAttemptedRoomRef.current === roomId) return;

    joinAttemptedRoomRef.current = roomId;
    const nickname = useAppStore.getState().nickname || "Player";
    socket.emit(C2S.ROOM_JOIN, { roomId, nickname }, (res) => {
      if (!res.ok) {
        joinAttemptedRoomRef.current = null;
        setError(res.reason ?? "加入房间失败");
        return;
      }
      if (res.roomState) {
        setRoomState(res.roomState);
      }
    });
  }, [roomId, navigate, socket, roomState?.roomId, roomState?.you, setError, setRoomState]);

  const me = roomState?.you;
  const mySeat = me?.seat;
  const myReady = me ? roomState?.players.find((p) => p.playerId === me.playerId)?.ready ?? false : false;
  const isMyTurn = mySeat !== undefined && gameState?.currentTurnSeat === mySeat;
  const isBidding = gameState?.phase === "bidding";
  const isPlaying = gameState?.phase === "playing";
  const players = roomState?.players ?? [];
  const readyCount = players.filter((p) => p.ready).length;
  const onlineCount = players.filter((p) => p.connected).length;
  const phaseLabel =
    gameState?.phase === "bidding" ? "抢地主中" : gameState?.phase === "playing" ? "对局进行中" : gameState?.phase === "finished" ? "本局已结束" : "等待开始";
  const handCountMap = new Map((gameState?.players ?? []).map((p) => [p.playerId, p.handCount]));
  const lastPlayPlayerName =
    gameState?.lastPlaySeat !== null && gameState?.lastPlaySeat !== undefined
      ? gameState.players.find((p) => p.seat === gameState.lastPlaySeat)?.nickname ?? `座位${gameState.lastPlaySeat}`
      : "";
  const lastPlayCardsText =
    gameState?.lastPlayCards?.length ? gameState.lastPlayCards.map((c) => c.rank).join(" ") : "暂无";
  const realtimeMessage = gameState?.actionMessage || roomState?.actionMessage || "";

  return (
    <div className="page">
      <h2>房间: {roomState?.roomId ?? roomId}</h2>
      <p style={{ marginTop: 0 }}>
        房间人数：{players.length}/3，在线：{onlineCount}，已准备：{readyCount}，状态：{phaseLabel}
      </p>
      {realtimeMessage ? <p style={{ color: "#f0b429", marginTop: 0 }}>实时状态：{realtimeMessage}</p> : null}
      <div className="row action-row">
        <button
          className="btn"
          onClick={() =>
            socket.emit(C2S.ROOM_LEAVE, () => {
              resetRoomSession();
              navigate("/", { replace: true });
            })
          }
        >
          退出房间
        </button>
        <button className="btn" disabled={isPlaying || myReady} onClick={() => socket.emit(C2S.GAME_READY)}>
          准备
        </button>
        <button className="btn" disabled={isPlaying || !myReady} onClick={() => socket.emit(C2S.GAME_UNREADY)}>
          取消准备
        </button>
      </div>
      <div className="row action-row">
        {isBidding ? (
          <>
            <button className="btn bid-btn rob" disabled={!isMyTurn} onClick={() => socket.emit(C2S.GAME_BID, { rob: true })}>
              抢地主
            </button>
            <button className="btn bid-btn pass" disabled={!isMyTurn} onClick={() => socket.emit(C2S.GAME_BID, { rob: false })}>
              不抢
            </button>
          </>
        ) : null}
        <button
          className="btn"
          disabled={!isPlaying || !isMyTurn || selectedCardIds.length === 0}
          onClick={() => {
            socket.emit(C2S.GAME_PLAY_CARDS, { cardIds: selectedCardIds });
            clearSelection();
          }}
        >
          出牌
        </button>
        <button className="btn" disabled={!isPlaying || !isMyTurn} onClick={() => socket.emit(C2S.GAME_PASS)}>
          不出
        </button>
      </div>

      <div style={{ height: 12 }} />
      <div className="card">
        <h3>玩家</h3>
        {players.length ? (
          players.map((p) => (
            <p key={p.playerId}>
              座位 {p.seat} - {p.nickname}
              {gameState?.players?.find((gp) => gp.playerId === p.playerId)?.role === "landlord" ? "（地主）" : ""}
              {gameState?.players?.find((gp) => gp.playerId === p.playerId)?.role === "farmer" ? "（农民）" : ""}
              {isPlaying ? ` - 手牌 ${handCountMap.get(p.playerId) ?? 0} 张` : ` - ${p.ready ? "已准备" : "未准备"}`}
              {" - "}
              {p.connected ? "在线" : "离线"}
              {gameState?.currentTurnSeat === p.seat ? "（当前回合）" : ""}
            </p>
          ))
        ) : (
          <p>等待玩家加入...</p>
        )}
      </div>

      <div style={{ height: 12 }} />
      {gameState?.landlordSeat !== null && gameState?.landlordSeat !== undefined ? (
        <div className="card">
          <h3>地主信息</h3>
          <p style={{ margin: 0 }}>
            地主：{gameState.players.find((p) => p.seat === gameState.landlordSeat)?.nickname ?? `座位${gameState.landlordSeat}`}
            {"，底牌："}
            {gameState.bottomCards.length ? gameState.bottomCards.map((c) => c.rank).join(" ") : "未揭示"}
          </p>
        </div>
      ) : null}

      <div style={{ height: 12 }} />
      <div className="card">
        <h3>上一手</h3>
        {gameState?.lastPlayCards?.length ? (
          <p style={{ margin: 0 }}>{lastPlayPlayerName} 出牌：{lastPlayCardsText}</p>
        ) : (
          <p style={{ margin: 0 }}>暂无</p>
        )}
      </div>

      <div style={{ height: 12 }} />
      <div className="card">
        <h3>我的手牌</h3>
        <div className="cards">
          {handCards.map((card) => (
            <button
              type="button"
              key={card.id}
              className={`poker ${selectedCardIds.includes(card.id) ? "selected" : ""}`}
              onClick={() => toggleCard(card.id)}
            >
              {card.rank}
            </button>
          ))}
        </div>
      </div>

      {errorMessage ? <p style={{ color: "#f86a6a" }}>{errorMessage}</p> : null}
    </div>
  );
};
