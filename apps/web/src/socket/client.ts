import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "@ddz/shared";

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;

export const getSocket = (): Socket<ServerToClientEvents, ClientToServerEvents> => {
  if (!socket) {
    const serverUrl =
      import.meta.env.VITE_SERVER_URL?.trim() || (import.meta.env.PROD ? window.location.origin : "http://localhost:3001");
    socket = io(serverUrl, {
      autoConnect: true
    });
  }
  return socket;
};
