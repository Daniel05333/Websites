import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./errors";
import { RateLimitError, rateLimit } from "./rate-limit";

export function json(data: unknown, init: ResponseInit = {}) {
  return NextResponse.json(data, { ...init, headers: { "Cache-Control": "no-store", ...(init.headers ?? {}) } });
}

export function errorResponse(e: unknown) {
  if (e instanceof AppError) return json({ error: { code: e.code, message: e.message, details: e.details } }, { status: e.status });
  if (e instanceof ZodError)
    return json(
      { error: { code: "validation", message: "Please check the highlighted fields.", details: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) } },
      { status: 422 },
    );
  if (e instanceof RateLimitError)
    return json({ error: { code: "rate_limited", message: "Too many requests. Please wait a moment." } }, { status: 429, headers: { "Retry-After": String(e.retryAfterSeconds) } });
  console.error("[api] unhandled error", e);
  return json({ error: { code: "internal", message: "Something went wrong." } }, { status: 500 });
}

/** Wraps a route handler with uniform error handling. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function ipOf(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export async function limitByIp(req: Request, bucket: string, limit: number, windowSeconds: number) {
  await rateLimit(`${bucket}:${ipOf(req)}`, limit, windowSeconds);
}
