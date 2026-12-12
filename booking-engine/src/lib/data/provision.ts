// Creating businesses and users. Used by the CLI, the seed and tests.
import { one, q, tx } from "../db";
import { hashPassword } from "../crypto";
import type { Role } from "../types";

export interface NewBusiness {
  slug: string;
  name: string;
  timezone?: string;
  currency?: string;
  locale?: string;
  email?: string;
  phone?: string;
  address?: string;
  /** Opening hours, ISO weekday → [start, end][]. Default Mon–Fri 09:00–17:00. */
  hours?: Record<number, [string, string][]>;
}

export async function createBusiness(input: NewBusiness): Promise<{ id: string }> {
  return tx(async (client) => {
    const b = (await one<{ id: string }>(
      `INSERT INTO businesses(slug, name, timezone, currency, locale, email, phone, address)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [input.slug, input.name, input.timezone ?? "Europe/Amsterdam", input.currency ?? "EUR", input.locale ?? "nl-NL", input.email ?? null, input.phone ?? null, input.address ?? null],
      client,
    ))!;
    await q("INSERT INTO booking_settings(business_id) VALUES ($1)", [b.id], client);
    const weekday: [string, string][] = [["09:00", "17:00"]];
    const hours = input.hours ?? { 1: weekday, 2: weekday, 3: weekday, 4: weekday, 5: weekday };
    for (const [day, periods] of Object.entries(hours))
      for (const [start, end] of periods)
        await q("INSERT INTO working_hours(business_id, weekday, start_time, end_time) VALUES ($1,$2,$3,$4)", [b.id, Number(day), start, end], client);
    return b;
  });
}

export async function createUser(email: string, name: string, password: string): Promise<{ id: string }> {
  if (password.length < 10) throw new Error("Password must be at least 10 characters.");
  const hash = await hashPassword(password);
  return (await one<{ id: string }>(
    `INSERT INTO users(email, name, password_hash) VALUES ($1,$2,$3)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
    [email, name, hash],
  ))!;
}

export async function addMember(userId: string, businessId: string, role: Role, resourceId: string | null = null) {
  await q(
    `INSERT INTO memberships(user_id, business_id, role, resource_id) VALUES ($1,$2,$3,$4)
     ON CONFLICT (user_id, business_id) DO UPDATE SET role = EXCLUDED.role, resource_id = EXCLUDED.resource_id`,
    [userId, businessId, role, resourceId],
  );
}

export async function createResource(
  businessId: string,
  r: { kind: "employee" | "asset"; name: string; email?: string; color?: string; customHours?: boolean; description?: string },
): Promise<{ id: string }> {
  return (await one<{ id: string }>(
    `INSERT INTO resources(business_id, kind, name, email, color, custom_hours, description) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [businessId, r.kind, r.name, r.email ?? null, r.color ?? "#6366f1", r.customHours ?? false, r.description ?? ""],
  ))!;
}

export async function assignResources(businessId: string, serviceId: string, resourceIds: string[]) {
  await tx(async (client) => {
    await q("DELETE FROM service_resources WHERE business_id=$1 AND service_id=$2", [businessId, serviceId], client);
    for (const id of resourceIds)
      await q("INSERT INTO service_resources(business_id, service_id, resource_id) VALUES ($1,$2,$3)", [businessId, serviceId, id], client);
  });
}
