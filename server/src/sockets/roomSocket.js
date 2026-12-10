import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { allowedOrigins, env } from "../config/env.js";
import * as roomModel from "../models/roomModel.js";
import * as userModel from "../models/userModel.js";

function parseCookieHeader(cookieHeader = "") {
  const cookies = {};
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    cookies[key] = decodeURIComponent(value);
  }
  return cookies;
}

export function attachRoomSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins, credentials: true },
  });

  // Map<roomId, Map<userId, { id, name }>>
  const roomPresence = new Map();

  function emitPresence(roomId) {
    const users = Array.from(roomPresence.get(roomId)?.values() || []);
    io.to(`room:${roomId}`).emit("room:presence", { roomId, users });
  }

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers?.cookie);
      const token = cookies.token;
      if (!token) {
        return next(new Error("UNAUTHORIZED"));
      }
      const payload = jwt.verify(token, env.jwtSecret);
      const user = await userModel.findById(Number(payload.sub));
      if (!user) {
        return next(new Error("UNAUTHORIZED"));
      }
      socket.user = { id: user.id, name: user.name, email: user.email };
      return next();
    } catch {
      return next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("room:join", async ({ roomId }, ack) => {
      const numericRoomId = Number(roomId);
      if (!Number.isInteger(numericRoomId) || numericRoomId <= 0) {
        ack?.({ error: "Invalid room ID" });
        return;
      }

      const room = await roomModel.findRoomByIdForMember(numericRoomId, socket.user.id);
      if (!room) {
        ack?.({ error: "Not a member of this study room" });
        return;
      }

      const channel = `room:${numericRoomId}`;
      await socket.join(channel);

      if (!roomPresence.has(numericRoomId)) {
        roomPresence.set(numericRoomId, new Map());
      }
      roomPresence.get(numericRoomId).set(socket.user.id, {
        id: socket.user.id,
        name: socket.user.name,
      });

      emitPresence(numericRoomId);
      socket.emit("timer:sync", {
        roomId: numericRoomId,
        timerStartedAt: room.timer_started_at,
      });
      ack?.({ ok: true, timerStartedAt: room.timer_started_at });
    });

    socket.on("timer:start", async ({ roomId }, ack) => {
      const numericRoomId = Number(roomId);
      const isMember = await roomModel.isUserMemberOfRoom(numericRoomId, socket.user.id);
      if (!isMember) {
        ack?.({ error: "Not authorized for this study room" });
        return;
      }

      const startedAt = new Date().toISOString();
      await roomModel.setRoomTimerStartedAt(numericRoomId, startedAt);

      io.to(`room:${numericRoomId}`).emit("timer:sync", {
        roomId: numericRoomId,
        timerStartedAt: startedAt,
        startedBy: socket.user.name,
      });
      ack?.({ ok: true, timerStartedAt: startedAt });
    });

    socket.on("timer:reset", async ({ roomId }, ack) => {
      const numericRoomId = Number(roomId);
      const isMember = await roomModel.isUserMemberOfRoom(numericRoomId, socket.user.id);
      if (!isMember) {
        ack?.({ error: "Not authorized for this study room" });
        return;
      }

      await roomModel.setRoomTimerStartedAt(numericRoomId, null);
      io.to(`room:${numericRoomId}`).emit("timer:sync", {
        roomId: numericRoomId,
        timerStartedAt: null,
      });
      ack?.({ ok: true });
    });

    socket.on("disconnecting", () => {
      for (const channel of socket.rooms) {
        if (!channel.startsWith("room:")) continue;
        const numericRoomId = Number(channel.slice(5));
        const present = roomPresence.get(numericRoomId);
        if (present) {
          present.delete(socket.user.id);
          emitPresence(numericRoomId);
        }
      }
    });
  });

  return io;
}
