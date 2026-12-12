import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { env } from "./env";

// pg returns DATE columns as JS Dates in local time by default; we want
// the plain 'YYYY-MM-DD' string so dates never shift with the server zone.
import { types } from "pg";
types.setTypeParser(1082, (v: string) => v);

declare global {
  var __bookingPool: Pool | undefined;
}

export function pool(): Pool {
  if (!globalThis.__bookingPool) {
    globalThis.__bookingPool = new Pool({
      connectionString: env().DATABASE_URL,
      max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    });
  }
  return globalThis.__bookingPool;
}

export type Queryable = Pick<PoolClient, "query">;

export async function q<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = [],
  client: Queryable = pool(),
): Promise<T[]> {
  const res = await client.query<T>(sql, params as unknown[]);
  return res.rows;
}

export async function one<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = [],
  client: Queryable = pool(),
): Promise<T | null> {
  const rows = await q<T>(sql, params, client);
  return rows[0] ?? null;
}

/** Run fn inside a transaction. Rolls back on any thrown error. */
export async function tx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export function isPgError(err: unknown, code: string, constraint?: string): boolean {
  const e = err as { code?: string; constraint?: string };
  return e?.code === code && (!constraint || e.constraint === constraint);
}

/**
 * Runs independent queries in parallel on the pool, but sequentially on a
 * single transaction client (a pg client can only run one query at a time).
 */
export async function all<T extends readonly (() => Promise<unknown>)[]>(
  client: Queryable | undefined,
  fns: T,
): Promise<{ -readonly [K in keyof T]: Awaited<ReturnType<T[K]>> }> {
  if (!client) return (await Promise.all(fns.map((f) => f()))) as never;
  const out: unknown[] = [];
  for (const f of fns) out.push(await f());
  return out as never;
}
