import http from "node:http";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { io as ioClient } from "../../../client/node_modules/socket.io-client/build/esm/index.js";

process.env.NODE_ENV = "test";
process.env.ALLOWED_ORIGINS = "http://localhost:5173";
process.env.DB_HOST = "localhost";
process.env.DB_USER = "root";
process.env.DB_NAME = "smart_learning_planner_test";
process.env.JWT_SECRET = "test_secret_at_least_32_characters_long";

const store = {
  users: new Map(),
  rooms: new Map(),
  members: new Map(),
  seq: { user: 1, room: 1 },
};

vi.mock("../../src/models/userModel.js", () => ({
  findByEmail: vi.fn(async (email) => store.users.get(email) || null),
  findById: vi.fn(async (id) => {
    for (const user of store.users.values()) {
      if (user.id === id) {
        const { password_hash: _hash, ...safeUser } = user;
        return safeUser;
      }
    }
    return null;
  }),
  createUser: vi.fn(async ({ name, email, passwordHash, timezone }) => {
    const record = {
      id: store.seq.user++,
      name,
      email,
      password_hash: passwordHash,
      timezone,
      xp: 0,
      created_at: new Date().toISOString(),
    };
    store.users.set(email, record);
    const { password_hash: _hash, ...safeUser } = record;
    return safeUser;
  }),
}));

function buildMembersList(roomId) {
  const userIds = store.members.get(roomId) || new Set();
  const allUsers = Array.from(store.users.values());
  return Array.from(userIds).map((uid) => {
    const u = allUsers.find((user) => user.id === uid);
    return { id: uid, name: u?.name || "Student" };
  });
}

vi.mock("../../src/models/roomModel.js", () => ({
  createRoom: vi.fn(async ({ ownerId, name, joinCode }) => {
    const room = {
      id: store.seq.room++,
      owner_id: ownerId,
      name,
      join_code: joinCode,
      timer_started_at: null,
      created_at: new Date().toISOString(),
    };
    store.rooms.set(room.id, room);
    store.members.set(room.id, new Set([ownerId]));
    return { ...room, members: buildMembersList(room.id) };
  }),
  findRoomsForUser: vi.fn(async (userId) => {
    return Array.from(store.rooms.values())
      .filter((r) => store.members.get(r.id)?.has(userId))
      .map((r) => ({ ...r, member_count: store.members.get(r.id).size }));
  }),
  joinRoomByCode: vi.fn(async (joinCode, userId) => {
    const room = Array.from(store.rooms.values()).find((r) => r.join_code === joinCode);
    if (!room) return null;
    store.members.get(room.id).add(userId);
    return { ...room, members: buildMembersList(room.id) };
  }),
  findRoomByIdForMember: vi.fn(async (roomId, userId) => {
    const room = store.rooms.get(roomId);
    if (!room || !store.members.get(roomId)?.has(userId)) return null;
    return { ...room, members: buildMembersList(roomId) };
  }),
  isUserMemberOfRoom: vi.fn(async (roomId, userId) => {
    return Boolean(store.members.get(roomId)?.has(userId));
  }),
  setRoomTimerStartedAt: vi.fn(async (roomId, isoOrNull) => {
    const room = store.rooms.get(roomId);
    if (room) room.timer_started_at = isoOrNull;
  }),
}));

const { default: app } = await import("../../src/app.js");
const { attachRoomSocket } = await import("../../src/sockets/roomSocket.js");

describe("Study Rooms REST & Socket.IO API", () => {
  let server;
  let ioServer;
  let baseUrl;

  beforeEach(async () => {
    store.users.clear();
    store.rooms.clear();
    store.members.clear();
    store.seq = { user: 1, room: 1 };

    if (!server) {
      server = http.createServer(app);
      ioServer = attachRoomSocket(server);
      await new Promise((resolve) => {
        server.listen(0, "127.0.0.1", resolve);
      });
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
    }
  });

  afterAll(async () => {
    if (ioServer) await ioServer.close();
    if (server) await new Promise((resolve) => server.close(resolve));
  });

  it("creates and joins rooms via code, enforces membership, and syncs presence + shared timer over sockets", async () => {
    const aliceAgent = request.agent(app);
    const aliceReg = await aliceAgent.post("/api/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "Password123",
    });
    const aliceCookie = aliceReg.headers["set-cookie"][0].split(";")[0];

    const bobAgent = request.agent(app);
    const bobReg = await bobAgent.post("/api/auth/register").send({
      name: "Bob",
      email: "bob@example.com",
      password: "Password123",
    });
    const bobCookie = bobReg.headers["set-cookie"][0].split(";")[0];

    const outsiderAgent = request.agent(app);
    const outsiderReg = await outsiderAgent.post("/api/auth/register").send({
      name: "Eve",
      email: "eve@example.com",
      password: "Password123",
    });
    const outsiderCookie = outsiderReg.headers["set-cookie"][0].split(";")[0];

    const createRes = await aliceAgent.post("/api/rooms").send({ name: "CS Finals Group" });
    expect(createRes.status).toBe(201);
    const { id: roomId, join_code: joinCode } = createRes.body.room;

    const bobJoin = await bobAgent.post("/api/rooms/join").send({ joinCode });
    expect(bobJoin.status).toBe(200);
    expect(bobJoin.body.room.members).toHaveLength(2);

    const outsiderGet = await outsiderAgent.get(`/api/rooms/${roomId}`);
    expect(outsiderGet.status).toBe(404);

    // Unauthenticated socket should be rejected.
    await expect(
      new Promise((resolve, reject) => {
        const unauth = ioClient(baseUrl, { transports: ["websocket"], reconnection: false });
        unauth.on("connect", () => {
          unauth.close();
          reject(new Error("Should not connect without auth cookie"));
        });
        unauth.on("connect_error", (err) => {
          unauth.close();
          resolve(err.message);
        });
      })
    ).resolves.toBe("UNAUTHORIZED");

    const aliceSocket = ioClient(baseUrl, {
      transports: ["websocket"],
      extraHeaders: { cookie: aliceCookie },
    });
    const bobSocket = ioClient(baseUrl, {
      transports: ["websocket"],
      extraHeaders: { cookie: bobCookie },
    });
    const outsiderSocket = ioClient(baseUrl, {
      transports: ["websocket"],
      extraHeaders: { cookie: outsiderCookie },
    });

    await Promise.all([
      new Promise((r) => aliceSocket.on("connect", r)),
      new Promise((r) => bobSocket.on("connect", r)),
      new Promise((r) => outsiderSocket.on("connect", r)),
    ]);

    const outsiderJoinAck = await new Promise((resolve) => {
      outsiderSocket.emit("room:join", { roomId }, resolve);
    });
    expect(outsiderJoinAck.error).toBeTruthy();

    const aliceJoinAck = await new Promise((resolve) => {
      aliceSocket.emit("room:join", { roomId }, resolve);
    });
    expect(aliceJoinAck.ok).toBe(true);

    const presencePromise = new Promise((resolve) => {
      aliceSocket.on("room:presence", (payload) => {
        if (payload.users.length === 2) resolve(payload);
      });
    });

    await new Promise((resolve) => {
      bobSocket.emit("room:join", { roomId }, resolve);
    });

    const presence = await presencePromise;
    expect(presence.users.map((u) => u.name).sort()).toEqual(["Alice", "Bob"]);

    const timerSyncPromise = new Promise((resolve) => {
      bobSocket.on("timer:sync", (payload) => {
        if (payload.timerStartedAt) resolve(payload);
      });
    });

    await new Promise((resolve) => {
      aliceSocket.emit("timer:start", { roomId }, resolve);
    });

    const sync = await timerSyncPromise;
    expect(sync.roomId).toBe(roomId);
    expect(sync.timerStartedAt).toBeTruthy();

    aliceSocket.close();
    bobSocket.close();
    outsiderSocket.close();
  });
});
