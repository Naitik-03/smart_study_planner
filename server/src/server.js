import http from "node:http";
import app from "./app.js";
import pool from "./config/db.js";
import { env } from "./config/env.js";
import { startNightlyRescheduleJob } from "./jobs/nightlyReschedule.js";
import { attachRoomSocket } from "./sockets/roomSocket.js";

const httpServer = http.createServer(app);
attachRoomSocket(httpServer);

async function start() {
  await pool.query("SELECT 1");
  startNightlyRescheduleJob();
  httpServer.listen(env.port, () => {
    console.log(`Server listening on port ${env.port}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err.message || err.code || err);
  process.exit(1);
});
