import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mysql from "mysql2/promise";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const dbName = process.env.DB_NAME || "smart_learning_planner";
if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
  throw new Error("DB_NAME must contain only letters, numbers, and underscores");
}

const withSeed = process.argv.includes("--seed");

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD ?? "",
    ...(process.env.DB_SSL === "true" ? { ssl: { rejectUnauthorized: false } } : {}),
    multipleStatements: true,
    timezone: "Z",
  });

  try {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await conn.query(`USE \`${dbName}\``);

    const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
    await conn.query(schemaSql);
    console.log(`Schema applied to database "${dbName}".`);

    if (withSeed) {
      const seedSql = fs.readFileSync(path.join(__dirname, "seed.sql"), "utf8");
      await conn.query(seedSql);
      console.log(`Seed data applied to database "${dbName}".`);
    }

    const [tables] = await conn.query("SHOW TABLES");
    console.log("Tables:", tables.map((row) => Object.values(row)[0]).join(", "));
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("Database setup failed:", err.message);
  process.exit(1);
});
