import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { C2S } from "@ddz/shared";
import { getSocket } from "../socket/client";
import { useAppStore } from "../store/useAppStore";

export const LobbyPage = () => {
  const navigate = useNavigate();
  const { nickname, setNickname, setError, setRoomState, errorMessage } = useAppStore();
  const [roomIdInput, setRoomIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const socket = getSocket();

  const createRoom = () => {
    if (!nickname.trim()) {
      setError("请输入昵称");
      return;
    }
    setLoading(true);
    socket.emit(C2S.ROOM_CREATE, { nickname }, (res) => {
      setLoading(false);
      setRoomState(res.roomState);
      navigate(`/room/${res.roomId}`);
    });
  };

  const joinRoom = () => {
    if (!nickname.trim()) {
      setError("请输入昵称");
      return;
    }
    if (!roomIdInput.trim()) {
      setError("请输入房间号");
      return;
    }
    setLoading(true);
    socket.emit(C2S.ROOM_JOIN, { roomId: roomIdInput, nickname }, (res) => {
      setLoading(false);
      if (!res.ok) {
        setError(res.reason ?? "加入失败");
        return;
      }
      if (res.roomState) {
        setRoomState(res.roomState);
      }
      navigate(`/room/${roomIdInput.trim().toUpperCase()}`);
    });
  };

  return (
    <div className="page lobby-page">
      <div className="lobby-shell">
        <div className="lobby-header">
          <h1>斗地主联机大厅</h1>
          <p>创建房间后把房间号分享给朋友，三人准备即可开局。</p>
        </div>

        <div className="card lobby-card">
          <div className="field-group">
            <label className="field-label">昵称</label>
            <input
              className="input lobby-input"
              placeholder="请输入你的昵称"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>

          <button className="btn lobby-btn" onClick={createRoom} disabled={loading}>
            创建新房间
          </button>

          <div className="lobby-divider">或</div>

          <div className="field-group">
            <label className="field-label">房间号</label>
            <div className="row">
              <input
                className="input lobby-input"
                placeholder="输入房间号"
                value={roomIdInput}
                onChange={(e) => setRoomIdInput(e.target.value.toUpperCase())}
              />
              <button className="btn lobby-btn secondary" onClick={joinRoom} disabled={loading}>
                加入房间
              </button>
            </div>
          </div>

          {errorMessage ? <p className="lobby-error">{errorMessage}</p> : <p className="lobby-tip">提示：房间最多 3 人。</p>}
        </div>
      </div>
    </div>
  );
};
