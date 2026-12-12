import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { one, q } from "../db";
import { newToken, sha256, verifyPassword } from "../crypto";
import { isProduction } from "../env";
import { rateLimit, RateLimitError } from "../rate-limit";
import { audit } from "../audit";
import { forbidden } from "../errors";
import type { Role } from "../types";

export const SESSION_COOKIE = "bk_session";
const SESSION_DAYS = 14;

export interface Member {
  userId: string;
  name: string;
  email: string;
  businessId: string;
  businessName: string;
  businessSlug: string;
  role: Role;
  /** For staff: the employee resource they are linked to. */
  resourceId: string | null;
  isPlatformAdmin: boolean;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export type LoginResult = { ok: true } | { ok: false; error: string };

// A valid hash of a random password, used to keep timing equal for unknown emails.
const DUMMY_HASH =
  "scrypt$16384$c2FsdHNhbHRzYWx0c2FsdA==$0p0f3xLdMrmV3kq4oTz7mVb8T5xS8vD3lB0pxQXzS4l5i6n0cJ4N3tq5o6R9hJpK7aE1yZ9bQv0yF2u3Wc8x1g==";

export async function login(email: string, password: string): Promise<LoginResult> {
  const ip = await clientIp();
  try {
    await rateLimit(`login:ip:${ip}`, 20, 15 * 60);
    await rateLimit(`login:email:${email.toLowerCase()}`, 8, 15 * 60);
  } catch (e) {
    if (e instanceof RateLimitError) return { ok: false, error: "Too many login attempts. Try again in a few minutes." };
    throw e;
  }
  const user = await one<{ id: string; password_hash: string }>("SELECT id, password_hash FROM users WHERE email = $1", [email]);
  const valid = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !valid) {
    await audit({ businessId: null, userId: user?.id ?? null, action: "auth.login_failed", entity: "user", data: { email }, ip });
    return { ok: false, error: "Invalid email or password." };
  }
  const membership = await one<{ business_id: string }>(
    "SELECT business_id FROM memberships WHERE user_id = $1 ORDER BY created_at LIMIT 1",
    [user.id],
  );
  if (!membership) return { ok: false, error: "This account is not linked to a business." };
  const { token, hash } = newToken();
  const h = await headers();
  await q(
    `INSERT INTO sessions(token_hash, user_id, business_id, expires_at, ip, user_agent)
     VALUES ($1,$2,$3, now() + ($4 || ' days')::interval, $5, $6)`,
    [hash, user.id, membership.business_id, String(SESSION_DAYS), ip, h.get("user-agent")?.slice(0, 300) ?? null],
  );
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
  await audit({ businessId: membership.business_id, userId: user.id, action: "auth.login", entity: "user", entityId: user.id, ip });
  return { ok: true };
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await q("DELETE FROM sessions WHERE token_hash = $1", [sha256(token)]);
  jar.delete(SESSION_COOKIE);
}

/** Session token → member of the session's active business. Exported for tests. */
export async function memberForToken(token: string): Promise<Member | null> {
  return one<Member>(
    `SELECT u.id AS "userId", u.name, u.email::text, m.business_id AS "businessId", b.name AS "businessName", b.slug AS "businessSlug",
            m.role, m.resource_id AS "resourceId", u.is_platform_admin AS "isPlatformAdmin"
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN memberships m ON m.user_id = u.id AND m.business_id = s.business_id
       JOIN businesses b ON b.id = m.business_id AND b.active
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
}

export async function currentMember(): Promise<Member | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? memberForToken(token) : null;
}

export function assertRole(member: Member, roles: Role[]) {
  if (!roles.includes(member.role)) throw forbidden();
}

/**
 * Guard for every admin page and server action. Redirects to login when signed
 * out; throws 403 when the role is insufficient.
 */
export async function requireMember(roles: Role[] = ["owner", "admin", "staff"]): Promise<Member> {
  const member = await currentMember();
  if (!member) redirect("/admin/login");
  assertRole(member, roles);
  return member;
}

export const MANAGERS: Role[] = ["owner", "admin"];
export const OWNERS: Role[] = ["owner"];

export async function listMemberships(userId: string) {
  return q<{ business_id: string; name: string; role: Role }>(
    `SELECT m.business_id, b.name, m.role FROM memberships m JOIN businesses b ON b.id = m.business_id WHERE m.user_id = $1 ORDER BY b.name`,
    [userId],
  );
}

/** Switch active business; only to a business the user is a member of. */
export async function switchBusiness(businessId: string) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return false;
  const res = await q(
    `UPDATE sessions s SET business_id = $2
      WHERE s.token_hash = $1 AND EXISTS (SELECT 1 FROM memberships m WHERE m.user_id = s.user_id AND m.business_id = $2)
      RETURNING 1`,
    [sha256(token), businessId],
  );
  return res.length > 0;
}
