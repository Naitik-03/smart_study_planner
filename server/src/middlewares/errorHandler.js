import { env } from "../config/env.js";
import { AppError } from "../utils/appError.js";

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message },
    });
  }

  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({
      error: { code: "INVALID_JSON", message: "Malformed JSON request body" },
    });
  }

  if (err?.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      error: { code: "DUPLICATE_ENTRY", message: "Resource already exists" },
    });
  }

  if (err?.message === "Not allowed by CORS") {
    return res.status(403).json({
      error: { code: "CORS_FORBIDDEN", message: "Origin not allowed" },
    });
  }

  if (env.nodeEnv !== "test") {
    console.error(err);
  }

  return res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
  });
}
