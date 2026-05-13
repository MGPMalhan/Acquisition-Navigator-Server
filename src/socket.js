import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { MessageThread } from "./models/MessageThread.js";

export function setupSocket(httpServer, app) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "*",
      methods: ["GET", "POST"],
    },
  });

  app.set("io", io);

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        String(socket.handshake.headers?.authorization || "").replace(
          /^Bearer\s+/i,
          ""
        );
      if (!token) return next(new Error("Unauthorized"));
      if (!process.env.JWT_SECRET) return next(new Error("Unauthorized"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.sub;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("thread:join", async (threadId, cb) => {
      try {
        if (!threadId) return cb?.({ ok: false });
        const thread = await MessageThread.findById(threadId);
        if (!thread) return cb?.({ ok: false });
        const ok = thread.participants.some(
          (p) => p.toString() === socket.userId
        );
        if (!ok) return cb?.({ ok: false });
        socket.join(`thread:${threadId}`);
        cb?.({ ok: true });
      } catch {
        cb?.({ ok: false });
      }
    });
  });

  return io;
}
