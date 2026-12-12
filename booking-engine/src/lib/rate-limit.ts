import { one } from "./db";

export class RateLimitError extends Error {
  constructor(public retryAfterSeconds: number) {
    super("Too many requests");
  }
}

/** Fixed-window limiter stored in Postgres so it holds across every app instance. */
export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<void> {
  const windowStart = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000);
  const row = await one<{ count: number }>(
    `INSERT INTO rate_limits(key, window_start, count) VALUES ($1, $2, 1)
     ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limits.count + 1
     RETURNING count`,
    [key, windowStart],
  );
  if (row && row.count > limit) {
    const retry = Math.ceil((windowStart.getTime() + windowSeconds * 1000 - Date.now()) / 1000);
    throw new RateLimitError(Math.max(1, retry));
  }
  // opportunistic cleanup
  if (Math.random() < 0.01) await one("DELETE FROM rate_limits WHERE window_start < now() - interval '1 day'");
}
