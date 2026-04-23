import cors from "cors";
import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { bindSocketHandlers } from "./socket/handlers.js";
const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN ?? "http://localhost:5173" }));
app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "ddz-server" });
});
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: { origin: process.env.CORS_ORIGIN ?? "http://localhost:5173" }
});
io.on("connection", (socket) => {
    bindSocketHandlers(io, socket);
});
const port = Number(process.env.PORT ?? 3001);
httpServer.listen(port, () => {
    console.log(`[ddz-server] listening on http://localhost:${port}`);
});
