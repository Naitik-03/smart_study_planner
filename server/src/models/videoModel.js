import pool from "../config/db.js";

export async function findCachedVideos(queryKey) {
  const [rows] = await pool.query(
    "SELECT query_key, results_json, fetched_at FROM video_cache WHERE query_key = ? LIMIT 1",
    [queryKey]
  );
  if (!rows[0]) return null;

  const rawJson = rows[0].results_json;
  const videos = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;
  return {
    queryKey: rows[0].query_key,
    videos,
    fetchedAt: rows[0].fetched_at,
  };
}

export async function upsertCachedVideos(queryKey, videos, fetchedAt) {
  const payload = JSON.stringify(videos);
  const mysqlTime = new Date(fetchedAt).toISOString().slice(0, 19).replace("T", " ");
  await pool.query(
    `INSERT INTO video_cache (query_key, results_json, fetched_at)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE results_json = VALUES(results_json), fetched_at = VALUES(fetched_at)`,
    [queryKey, payload, mysqlTime]
  );
}
