import jwt from "jsonwebtoken";
import { allowedOrigins, env } from "../config/env.js";
import { AppError } from "../utils/appError.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function requireAuth(req, _res, next) {
  const token = req.cookies?.token;
  if (!token) {
    return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = { id: Number(payload.sub), email: payload.email };
    return next();
  } catch {
    return next(new AppError(401, "UNAUTHORIZED", "Invalid or expired session"));
  }
}

// Verify Origin/Referer against ALLOWED_ORIGINS for cookie-authenticated writes.
export function verifyCsrfOrigin(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const originHeader = req.get("origin");
  if (originHeader) {
    if (!allowedOrigins.includes(originHeader)) {
      return next(new AppError(403, "CSRF_FORBIDDEN", "Origin not allowed"));
    }
    return next();
  }

  const referer = req.get("referer");
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (!allowedOrigins.includes(refererOrigin)) {
        return next(new AppError(403, "CSRF_FORBIDDEN", "Referer origin not allowed"));
      }
      return next();
    } catch {
      return next(new AppError(403, "CSRF_FORBIDDEN", "Invalid referer header"));
    }
  }

  if (env.nodeEnv === "production") {
    return next(new AppError(403, "CSRF_FORBIDDEN", "Missing origin header"));
  }

  return next();
}
