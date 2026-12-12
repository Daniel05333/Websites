import { beforeEach, describe, expect, it } from "vitest";
import { q } from "@/lib/db";
import { newToken, verifyPassword, hashPassword, manageToken, verifyManageToken } from "@/lib/crypto";
import { assertRole, memberForToken, MANAGERS } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { barbershop, resetDb, staffUser } from "./helpers";

beforeEach(resetDb);

async function sessionFor(userId: string, businessId: string) {
  const { token, hash } = newToken();
  await q("INSERT INTO sessions(token_hash, user_id, business_id, expires_at) VALUES ($1,$2,$3, now() + interval '1 day')", [hash, userId, businessId]);
  return token;
}

describe("authentication & authorization", () => {
  it("hashes passwords with scrypt and verifies them", async () => {
    const h = await hashPassword("correct-horse-battery");
    expect(h).not.toContain("correct");
    expect(await verifyPassword("correct-horse-battery", h)).toBe(true);
    expect(await verifyPassword("wrong-password", h)).toBe(false);
  });

  it("a session only grants access to a business the user is a member of", async () => {
    const a = await barbershop();
    const b = await barbershop();
    const owner = await staffUser(a.businessId, "owner");
    expect((await memberForToken(await sessionFor(owner.id, a.businessId)))?.businessId).toBe(a.businessId);
    // a forged session pointing at business B resolves to nobody
    expect(await memberForToken(await sessionFor(owner.id, b.businessId))).toBeNull();
    expect(await memberForToken("not-a-token")).toBeNull();
  });

  it("expired sessions are rejected", async () => {
    const a = await barbershop();
    const owner = await staffUser(a.businessId, "owner");
    const token = await sessionFor(owner.id, a.businessId);
    await q("UPDATE sessions SET expires_at = now() - interval '1 second'");
    expect(await memberForToken(token)).toBeNull();
  });

  it("staff cannot perform manager actions", async () => {
    const a = await barbershop();
    const staff = await staffUser(a.businessId, "staff", a.anna);
    const member = (await memberForToken(await sessionFor(staff.id, a.businessId)))!;
    expect(member.role).toBe("staff");
    expect(member.resourceId).toBe(a.anna);
    expect(() => assertRole(member, MANAGERS)).toThrow(/access/);
  });

  it("customer manage links are signed and cannot be forged", () => {
    const id = "6f1c2d4e-1111-4222-8333-944455556666";
    const token = manageToken(id);
    expect(verifyManageToken(token)).toBe(id);
    expect(verifyManageToken(`${id}.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`)).toBeNull();
    expect(verifyManageToken(token.replace(id, "6f1c2d4e-1111-4222-8333-944455556667"))).toBeNull();
  });

  it("rate limiter blocks after the limit", async () => {
    for (let i = 0; i < 3; i++) await rateLimit("test:key", 3, 60);
    await expect(rateLimit("test:key", 3, 60)).rejects.toThrow(/Too many/);
  });
});

describe("client IP for rate limiting", () => {
  it("uses the address appended by the trusted proxy, not the forgeable left part", async () => {
    const { clientIpFromHeaders } = await import("@/lib/ip");
    const { resetEnvCache } = await import("@/lib/env");
    const h = (v: Record<string, string>) => new Headers(v);
    process.env.TRUSTED_PROXY_HOPS = "1";
    resetEnvCache();
    expect(clientIpFromHeaders(h({ "x-forwarded-for": "6.6.6.6, 203.0.113.7" }))).toBe("203.0.113.7");
    expect(clientIpFromHeaders(h({ "x-forwarded-for": "203.0.113.7" }))).toBe("203.0.113.7");
    process.env.TRUSTED_PROXY_HOPS = "2";
    resetEnvCache();
    expect(clientIpFromHeaders(h({ "x-forwarded-for": "6.6.6.6, 198.51.100.1, 10.0.0.2" }))).toBe("198.51.100.1");
    process.env.TRUSTED_PROXY_HOPS = "0";
    resetEnvCache();
    expect(clientIpFromHeaders(h({ "x-forwarded-for": "6.6.6.6", "x-real-ip": "6.6.6.6" }))).toBe("unknown");
    delete process.env.TRUSTED_PROXY_HOPS;
    resetEnvCache();
  });
});
