// Client IP for rate limiting and the audit log.
// The left part of X-Forwarded-For is written by the client and can be forged;
// each proxy appends the address it saw. So we count TRUSTED_PROXY_HOPS entries
// from the right (default 1: one platform proxy such as Vercel, nginx or Caddy).
import { env } from "./env";

export function clientIpFromHeaders(h: Pick<Headers, "get">): string {
  const hops = env().TRUSTED_PROXY_HOPS;
  const chain = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (hops > 0 && chain.length) return chain[Math.max(0, chain.length - hops)];
  return (hops > 0 && h.get("x-real-ip")) || "unknown";
}
