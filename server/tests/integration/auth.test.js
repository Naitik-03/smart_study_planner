import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.ALLOWED_ORIGINS = "http://localhost:5173";
process.env.DB_HOST = "localhost";
process.env.DB_USER = "root";
process.env.DB_NAME = "smart_learning_planner_test";
process.env.JWT_SECRET = "test_secret_at_least_32_characters_long";

const mockUsers = new Map();
let nextId = 1;

vi.mock("../../src/models/userModel.js", () => ({
  findByEmail: vi.fn(async (email) => mockUsers.get(email) || null),
  findById: vi.fn(async (id) => {
    for (const user of mockUsers.values()) {
      if (user.id === id) {
        const { password_hash: _hash, ...safeUser } = user;
        return safeUser;
      }
    }
    return null;
  }),
  createUser: vi.fn(async ({ name, email, passwordHash, timezone }) => {
    const record = {
      id: nextId++,
      name,
      email,
      password_hash: passwordHash,
      timezone,
      xp: 0,
      created_at: new Date().toISOString(),
    };
    mockUsers.set(email, record);
    const { password_hash: _hash, ...safeUser } = record;
    return safeUser;
  }),
}));

const { default: app } = await import("../../src/app.js");

describe("Auth API", () => {
  beforeEach(() => {
    mockUsers.clear();
    nextId = 1;
  });

  it("registers a student, sets an httpOnly cookie, and returns /api/auth/me", async () => {
    const agent = request.agent(app);

    const registerRes = await agent.post("/api/auth/register").send({
      name: "Naitik",
      email: "naitik@example.com",
      password: "Password123",
      timezone: "Asia/Kolkata",
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.user.email).toBe("naitik@example.com");
    expect(registerRes.body.user.password_hash).toBeUndefined();
    expect(registerRes.headers["set-cookie"]?.[0]).toContain("HttpOnly");

    const meRes = await agent.get("/api/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.name).toBe("Naitik");
    expect(meRes.body.user.timezone).toBe("Asia/Kolkata");
  });

  it("rejects duplicate email registration with 409", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Naitik",
      email: "dup@example.com",
      password: "Password123",
    });

    const dupRes = await request(app).post("/api/auth/register").send({
      name: "Other",
      email: "dup@example.com",
      password: "Password123",
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe("EMAIL_EXISTS");
  });

  it("logs in an existing student and clears session on logout", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Riya",
      email: "riya@example.com",
      password: "Password123",
    });

    const agent = request.agent(app);
    const loginRes = await agent.post("/api/auth/login").send({
      email: "riya@example.com",
      password: "Password123",
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe("riya@example.com");

    const logoutRes = await agent
      .post("/api/auth/logout")
      .set("Origin", "http://localhost:5173");
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await agent.get("/api/auth/me");
    expect(meAfterLogout.status).toBe(401);
  });

  it("rejects invalid credentials, bad payloads, and disallowed CSRF origins", async () => {
    const badInput = await request(app).post("/api/auth/register").send({
      name: "A",
      email: "not-an-email",
      password: "short",
    });
    expect(badInput.status).toBe(400);
    expect(badInput.body.error.code).toBe("VALIDATION_ERROR");

    const badLogin = await request(app).post("/api/auth/login").send({
      email: "missing@example.com",
      password: "Password123",
    });
    expect(badLogin.status).toBe(401);

    const badOrigin = await request(app)
      .post("/api/auth/logout")
      .set("Origin", "https://evil.example.com");
    expect(badOrigin.status).toBe(403);
    expect(badOrigin.body.error.code).toBe("CORS_FORBIDDEN");

    const badReferer = await request(app)
      .post("/api/auth/logout")
      .set("Referer", "https://evil.example.com/attack");
    expect(badReferer.status).toBe(403);
    expect(badReferer.body.error.code).toBe("CSRF_FORBIDDEN");
  });
});
