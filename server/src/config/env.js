import dotenv from "dotenv";

dotenv.config();

const requiredVars = [
  "ALLOWED_ORIGINS",
  "DB_HOST",
  "DB_USER",
  "DB_NAME",
  "JWT_SECRET",
];

for (const name of requiredVars) {
  if (!process.env[name] || !process.env[name].trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

export const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (allowedOrigins.length === 0) {
  throw new Error("ALLOWED_ORIGINS must contain at least one valid origin");
}

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 5000),
  allowedOrigins,
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? "",
    name: process.env.DB_NAME,
    ssl: process.env.DB_SSL === "true",
  },
  jwtSecret: process.env.JWT_SECRET,
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.8-flash",
  youtubeApiKey: process.env.YOUTUBE_API_KEY || "",
};
