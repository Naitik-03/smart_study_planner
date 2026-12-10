import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import * as userModel from "../models/userModel.js";
import { AppError } from "../utils/appError.js";

const COOKIE_NAME = "token";
const TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function getCookieOptions() {
  const isProd = env.nodeEnv === "production";
  return {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    maxAge: TOKEN_MAX_AGE_MS,
    path: "/",
  };
}

function signSessionToken(user) {
  return jwt.sign(
    { sub: String(user.id), email: user.email },
    env.jwtSecret,
    { expiresIn: "7d" }
  );
}

export async function register(req, res) {
  const { name, email, password, timezone } = req.body;
  const existing = await userModel.findByEmail(email);
  if (existing) {
    throw new AppError(409, "EMAIL_EXISTS", "Email is already registered");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await userModel.createUser({ name, email, passwordHash, timezone });
  const token = signSessionToken(user);

  res.cookie(COOKIE_NAME, token, getCookieOptions());
  res.status(201).json({ user });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const record = await userModel.findByEmail(email);
  if (!record) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const matches = await bcrypt.compare(password, record.password_hash);
  if (!matches) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }

  const { password_hash: _hash, ...user } = record;
  const token = signSessionToken(user);

  res.cookie(COOKIE_NAME, token, getCookieOptions());
  res.json({ user });
}

export function logout(_req, res) {
  const isProd = env.nodeEnv === "production";
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    path: "/",
  });
  res.json({ ok: true });
}

export async function me(req, res) {
  const user = await userModel.findById(req.user.id);
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Account no longer exists");
  }
  res.json({ user });
}
