import { getDb } from "./db";

export function hitRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const db = getDb();
  db.prepare(
    `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN reset_at <= ? THEN 1 ELSE count + 1 END,
       reset_at = CASE WHEN reset_at <= ? THEN ? ELSE reset_at END`,
  ).run(key, now + windowMs, now, now, now + windowMs);

  const row = db.prepare("SELECT count, reset_at FROM rate_limits WHERE key = ?").get(key) as {
    count: number;
    reset_at: number;
  };
  return {
    allowed: Number(row.count) <= limit,
    retryAfterSec: Math.max(1, Math.ceil((Number(row.reset_at) - now) / 1000)),
  };
}

export function resetRateLimit(key: string): void {
  getDb().prepare("DELETE FROM rate_limits WHERE key = ?").run(key);
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 64);
  return request.headers.get("x-real-ip")?.slice(0, 64) || "local";
}
