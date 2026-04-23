import cors from "cors";
import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import type { ClientToServerEvents, ServerToClientEvents } from "@ddz/shared";
import { bindSocketHandlers } from "./socket/handlers.js";

const allowedOrigins = (process.env.CORS_ORIGINS ?? process.env.CORS_ORIGIN ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const isOriginAllowed = (origin?: string): boolean => {
  if (!origin) return true;
  if (allowedOrigins.includes("*")) return true;
  return allowedOrigins.includes(origin);
};

const app = express();
app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS blocked origin: ${origin ?? "unknown"}`));
    }
  })
);

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "ddz-server" });
});

const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin(origin, callback) {
      callback(null, isOriginAllowed(origin));
    }
  }
});

io.on("connection", (socket) => {
  bindSocketHandlers(io, socket);
});

const port = Number(process.env.PORT ?? 3001);
httpServer.listen(port, () => {
  console.log(`[ddz-server] listening on http://localhost:${port}`);
});
