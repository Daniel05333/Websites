// Write operations for the admin dashboard. All scoped by businessId, all audited.
import { randomBytes } from "node:crypto";
import { isPgError, one, q, tx } from "../db";
import { AppError } from "../errors";
import { audit } from "../audit";
import { addMember, createUser } from "./provision";
import { setBusinessSecret, type SecretName } from "../payments/service";
import type { Branding, Member, Role } from "../types";

type Actor = Pick<Member, "businessId" | "userId">;

const log = (a: Actor, action: string, entity: string, entityId: string | null, data?: unknown) =>
  audit({ businessId: a.businessId, userId: a.userId, action, entity, entityId, data });

function fkError(e: unknown): never {
  if (isPgError(e, "23503")) throw new AppError("invalid_reference", "One of the selected items does not belong to this business.", 422);
  throw e;
}

// ───────────────────────── Services ─────────────────────────

export interface ServiceInput {
  kind: "appointment" | "rental";
  name: string;
  description: string;
  category: string | null;
  image_url: string | null;
  duration_minutes: number | null;
  price_cents: number;
  buffer_before_minutes: number;
  buffer_after_minutes: number;
  rental_unit: "hour" | "day" | null;
  price_per_hour_cents: number | null;
  price_per_day_cents: number | null;
  price_per_week_cents: number | null;
  deposit_cents: number;
  min_units: number;
  max_units: number | null;
  pickup_time: string | null;
  return_time: string | null;
  allow_resource_choice: boolean;
  active: boolean;
  sort_order: number;
}

export async function saveService(a: Actor, id: string | null, input: ServiceInput, resourceIds: string[]) {
  const cols = Object.keys(input) as (keyof ServiceInput)[];
  const values = cols.map((c) => input[c]);
  try {
    return await tx(async (client) => {
      let serviceId = id;
      if (id) {
        const set = cols.map((c, i) => `${c} = $${i + 3}`).join(", ");
        const row = await one<{ id: string }>(`UPDATE services SET ${set} WHERE business_id=$1 AND id=$2 AND deleted_at IS NULL RETURNING id`, [a.businessId, id, ...values], client);
        if (!row) throw new AppError("not_found", "Service not found", 404);
      } else {
        const row = await one<{ id: string }>(
          `INSERT INTO services(business_id, ${cols.join(", ")}) VALUES ($1, ${cols.map((_, i) => `$${i + 2}`).join(", ")}) RETURNING id`,
          [a.businessId, ...values],
          client,
        );
        serviceId = row!.id;
      }
      await q("DELETE FROM service_resources WHERE business_id=$1 AND service_id=$2", [a.businessId, serviceId], client);
      for (const r of resourceIds)
        await q("INSERT INTO service_resources(business_id, service_id, resource_id) VALUES ($1,$2,$3)", [a.businessId, serviceId, r], client);
      await log(a, id ? "service.update" : "service.create", "service", serviceId, { name: input.name });
      return serviceId!;
    });
  } catch (e) {
    if (e instanceof AppError) throw e;
    if (isPgError(e, "23514")) throw new AppError("invalid", "Please check the service values (e.g. durations, prices, min/max).", 422);
    fkError(e);
  }
}

export async function deleteService(a: Actor, id: string) {
  await q("UPDATE services SET deleted_at = now(), active = false WHERE business_id=$1 AND id=$2", [a.businessId, id]);
  await log(a, "service.delete", "service", id);
}

// ───────────────────────── Resources ─────────────────────────

export interface ResourceInput {
  kind: "employee" | "asset";
  name: string;
  email: string | null;
  description: string;
  color: string;
  image_url: string | null;
  custom_hours: boolean;
  active: boolean;
  sort_order: number;
}

export async function saveResource(a: Actor, id: string | null, input: ResourceInput, serviceIds: string[]) {
  try {
    return await tx(async (client) => {
      let rid = id;
      const vals = [input.kind, input.name, input.email, input.description, input.color, input.image_url, input.custom_hours, input.active, input.sort_order];
      if (id) {
        const row = await one<{ id: string }>(
          `UPDATE resources SET kind=$3, name=$4, email=$5, description=$6, color=$7, image_url=$8, custom_hours=$9, active=$10, sort_order=$11
            WHERE business_id=$1 AND id=$2 AND deleted_at IS NULL RETURNING id`,
          [a.businessId, id, ...vals],
          client,
        );
        if (!row) throw new AppError("not_found", "Not found", 404);
      } else {
        rid = (await one<{ id: string }>(
          `INSERT INTO resources(business_id, kind, name, email, description, color, image_url, custom_hours, active, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
          [a.businessId, ...vals],
          client,
        ))!.id;
      }
      await q("DELETE FROM service_resources WHERE business_id=$1 AND resource_id=$2", [a.businessId, rid], client);
      for (const s of serviceIds)
        await q("INSERT INTO service_resources(business_id, service_id, resource_id) VALUES ($1,$2,$3)", [a.businessId, s, rid], client);
      await log(a, id ? "resource.update" : "resource.create", "resource", rid, { name: input.name });
      return rid!;
    });
  } catch (e) {
    if (e instanceof AppError) throw e;
    fkError(e);
  }
}

export async function deleteResource(a: Actor, id: string) {
  const future = await one<{ n: number }>(
    "SELECT count(*)::int AS n FROM bookings WHERE business_id=$1 AND resource_id=$2 AND status IN ('confirmed','pending') AND ends_at > now()",
    [a.businessId, id],
  );
  if (future && future.n > 0) throw new AppError("has_bookings", `This item still has ${future.n} upcoming booking(s). Reschedule or cancel them first.`, 409);
  await q("UPDATE resources SET deleted_at = now(), active = false WHERE business_id=$1 AND id=$2", [a.businessId, id]);
  await q("DELETE FROM service_resources WHERE business_id=$1 AND resource_id=$2", [a.businessId, id]);
  await log(a, "resource.delete", "resource", id);
}

// ───────────────────────── Schedules ─────────────────────────

export type WeeklyRow = { weekday: number; start: string; end: string };

async function assertResource(a: Actor, resourceId: string | null) {
  if (!resourceId) return;
  const ok = await one("SELECT 1 FROM resources WHERE business_id=$1 AND id=$2", [a.businessId, resourceId]);
  if (!ok) throw new AppError("not_found", "Not found", 404);
}

export async function setWeeklyHours(a: Actor, resourceId: string | null, rows: WeeklyRow[]) {
  await assertResource(a, resourceId);
  for (const r of rows) if (r.end <= r.start && r.end !== "24:00") throw new AppError("invalid_hours", `Closing time must be after opening time (${r.start}–${r.end}).`, 422);
  await tx(async (client) => {
    await q("DELETE FROM working_hours WHERE business_id=$1 AND resource_id IS NOT DISTINCT FROM $2", [a.businessId, resourceId], client);
    for (const r of rows)
      await q("INSERT INTO working_hours(business_id, resource_id, weekday, start_time, end_time) VALUES ($1,$2,$3,$4,$5)", [a.businessId, resourceId, r.weekday, r.start, r.end], client);
  });
  await log(a, "hours.update", resourceId ? "resource" : "business", resourceId ?? a.businessId, { rows });
}

export async function getWeeklyHours(businessId: string, resourceId: string | null) {
  return q<{ weekday: number; start: string; end: string }>(
    `SELECT weekday, to_char(start_time, 'HH24:MI') AS start, CASE WHEN end_time = '24:00' THEN '24:00' ELSE to_char(end_time, 'HH24:MI') END AS end
       FROM working_hours WHERE business_id=$1 AND resource_id IS NOT DISTINCT FROM $2 ORDER BY weekday, start_time`,
    [businessId, resourceId],
  );
}

export async function addException(a: Actor, resourceId: string | null, date: string, start: string | null, end: string | null, label: string) {
  await assertResource(a, resourceId);
  if ((start && !end) || (!start && end) || (start && end && end <= start)) throw new AppError("invalid_hours", "Enter both times, with the end after the start — or leave both empty for a closed day.", 422);
  await q("INSERT INTO schedule_exceptions(business_id, resource_id, date, start_time, end_time, label) VALUES ($1,$2,$3,$4,$5,$6)", [a.businessId, resourceId, date, start, end, label]);
  await log(a, "exception.create", "schedule", resourceId, { date, start, end, label });
}

export async function deleteException(a: Actor, id: string) {
  await q("DELETE FROM schedule_exceptions WHERE business_id=$1 AND id=$2", [a.businessId, id]);
  await log(a, "exception.delete", "schedule", id);
}

export async function listExceptions(businessId: string, resourceId: string | null) {
  return q<{ id: string; date: string; start: string | null; end: string | null; label: string }>(
    `SELECT id, date, to_char(start_time,'HH24:MI') AS start, to_char(end_time,'HH24:MI') AS end, label FROM schedule_exceptions
      WHERE business_id=$1 AND resource_id IS NOT DISTINCT FROM $2 AND date >= current_date - 1 ORDER BY date, start_time NULLS FIRST`,
    [businessId, resourceId],
  );
}

export async function addBlock(a: Actor, resourceId: string | null, startsAt: Date, endsAt: Date, reason: string) {
  await assertResource(a, resourceId);
  if (!(endsAt > startsAt)) throw new AppError("invalid_range", "The end must be after the start.", 422);
  await q("INSERT INTO blocked_periods(business_id, resource_id, starts_at, ends_at, reason) VALUES ($1,$2,$3,$4,$5)", [a.businessId, resourceId, startsAt, endsAt, reason]);
  await log(a, "block.create", "schedule", resourceId, { startsAt, endsAt, reason });
}

export async function deleteBlock(a: Actor, id: string) {
  await q("DELETE FROM blocked_periods WHERE business_id=$1 AND id=$2", [a.businessId, id]);
  await log(a, "block.delete", "schedule", id);
}

export async function listBlocks(businessId: string, resourceId: string | null | "all") {
  return q<{ id: string; resource_id: string | null; resource_name: string | null; starts_at: Date; ends_at: Date; reason: string }>(
    `SELECT bp.id, bp.resource_id, r.name AS resource_name, bp.starts_at, bp.ends_at, bp.reason FROM blocked_periods bp
       LEFT JOIN resources r ON r.id = bp.resource_id
      WHERE bp.business_id=$1 AND ($2::text = 'all' OR bp.resource_id IS NOT DISTINCT FROM $3::uuid) AND bp.ends_at > now() - interval '1 day'
      ORDER BY bp.starts_at`,
    [businessId, resourceId === "all" ? "all" : "one", resourceId === "all" ? null : resourceId],
  );
}

// ───────────────────────── Business settings ─────────────────────────

export async function updateBusinessProfile(
  a: Actor,
  p: { name: string; email: string | null; phone: string | null; address: string | null; logo_url: string | null; timezone: string; currency: string; locale: string },
) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: p.timezone });
  } catch {
    throw new AppError("invalid_timezone", "Unknown time zone.", 422);
  }
  await q(
    `UPDATE businesses SET name=$2, email=$3, phone=$4, address=$5, logo_url=$6, timezone=$7, currency=$8, locale=$9, updated_at=now() WHERE id=$1`,
    [a.businessId, p.name, p.email, p.phone, p.address, p.logo_url, p.timezone, p.currency.toUpperCase(), p.locale],
  );
  await log(a, "business.update", "business", a.businessId, p);
}

export async function updateBranding(a: Actor, branding: Branding) {
  await q("UPDATE businesses SET branding=$2, updated_at=now() WHERE id=$1", [a.businessId, JSON.stringify(branding)]);
  await log(a, "branding.update", "business", a.businessId, branding);
}

export async function updateBookingRules(
  a: Actor,
  s: {
    slot_interval_minutes: number; min_notice_minutes: number; max_advance_days: number; max_simultaneous: number | null;
    require_approval: boolean; allow_customer_cancel: boolean; cancel_cutoff_hours: number; cancellation_policy: string;
  },
) {
  await q(
    `UPDATE booking_settings SET slot_interval_minutes=$2, min_notice_minutes=$3, max_advance_days=$4, max_simultaneous=$5,
       require_approval=$6, allow_customer_cancel=$7, cancel_cutoff_hours=$8, cancellation_policy=$9, updated_at=now() WHERE business_id=$1`,
    [a.businessId, s.slot_interval_minutes, s.min_notice_minutes, s.max_advance_days, s.max_simultaneous, s.require_approval, s.allow_customer_cancel, s.cancel_cutoff_hours, s.cancellation_policy],
  );
  await log(a, "settings.booking", "business", a.businessId, s);
}

export async function updateNotifications(
  a: Actor,
  s: { notify_owner: boolean; notify_owner_email: string | null; notify_employee: boolean; send_customer_confirmation: boolean; reminder_hours_before: number | null; email_sender_name: string | null; email_reply_to: string | null },
) {
  await q(
    `UPDATE booking_settings SET notify_owner=$2, notify_owner_email=$3, notify_employee=$4, send_customer_confirmation=$5,
       reminder_hours_before=$6, email_sender_name=$7, email_reply_to=$8, updated_at=now() WHERE business_id=$1`,
    [a.businessId, s.notify_owner, s.notify_owner_email, s.notify_employee, s.send_customer_confirmation, s.reminder_hours_before, s.email_sender_name, s.email_reply_to],
  );
  await log(a, "settings.notifications", "business", a.businessId, s);
}

export async function updatePayments(
  a: Actor,
  s: { payment_mode: string; payment_provider: string; deposit_percent: number; payment_hold_minutes: number },
  secrets: Partial<Record<SecretName, string>>,
) {
  for (const [name, value] of Object.entries(secrets)) if (value) await setBusinessSecret(a.businessId, name as SecretName, value);
  const online = s.payment_mode === "deposit" || s.payment_mode === "full";
  if (online) {
    if (s.payment_provider === "none") throw new AppError("invalid", "Choose Stripe or Mollie to take online payments.", 422);
    const have = new Set((await q<{ name: string }>("SELECT name FROM business_secrets WHERE business_id=$1", [a.businessId])).map((r) => r.name));
    const needed = s.payment_provider === "stripe" ? ["stripe_secret_key", "stripe_webhook_secret"] : ["mollie_api_key"];
    const missing = needed.filter((n) => !have.has(n));
    if (missing.length) throw new AppError("missing_keys", `Add the ${missing.join(" and ").replaceAll("_", " ")} first.`, 422);
  }
  await q(
    `UPDATE booking_settings SET payment_mode=$2, payment_provider=$3, deposit_percent=$4, payment_hold_minutes=$5, updated_at=now() WHERE business_id=$1`,
    [a.businessId, s.payment_mode, s.payment_provider, s.deposit_percent, s.payment_hold_minutes],
  );
  await log(a, "settings.payments", "business", a.businessId, { ...s, secretsUpdated: Object.keys(secrets).filter((k) => secrets[k as SecretName]) });
}

// ───────────────────────── Email templates ─────────────────────────

export async function saveTemplate(a: Actor, type: string, subject: string, body: string, enabled: boolean) {
  await q(
    `INSERT INTO email_templates(business_id, type, subject, body, enabled) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (business_id, type) DO UPDATE SET subject=EXCLUDED.subject, body=EXCLUDED.body, enabled=EXCLUDED.enabled, updated_at=now()`,
    [a.businessId, type, subject, body, enabled],
  );
  await log(a, "template.update", "email_template", type);
}

export async function resetTemplate(a: Actor, type: string) {
  await q("DELETE FROM email_templates WHERE business_id=$1 AND type=$2", [a.businessId, type]);
  await log(a, "template.reset", "email_template", type);
}

// ───────────────────────── Team accounts ─────────────────────────

export async function inviteMember(a: Actor, p: { email: string; name: string; role: Role; resourceId: string | null }) {
  if (p.resourceId) await assertResource(a, p.resourceId);
  const existing = await one<{ id: string }>("SELECT id FROM users WHERE email=$1", [p.email]);
  let password: string | null = null;
  let userId = existing?.id;
  if (!userId) {
    password = randomBytes(12).toString("base64url");
    userId = (await createUser(p.email, p.name, password)).id;
  }
  await addMember(userId, a.businessId, p.role, p.role === "staff" ? p.resourceId : null);
  await log(a, "member.invite", "user", userId, { email: p.email, role: p.role });
  return { password };
}

export async function removeMember(a: Actor, userId: string) {
  if (userId === a.userId) throw new AppError("invalid", "You can't remove yourself.", 422);
  const owners = await one<{ n: number }>("SELECT count(*)::int AS n FROM memberships WHERE business_id=$1 AND role='owner' AND user_id <> $2", [a.businessId, userId]);
  const target = await one<{ role: Role }>("SELECT role FROM memberships WHERE business_id=$1 AND user_id=$2", [a.businessId, userId]);
  if (target?.role === "owner" && owners!.n === 0) throw new AppError("invalid", "A business needs at least one owner.", 422);
  await q("DELETE FROM memberships WHERE business_id=$1 AND user_id=$2", [a.businessId, userId]);
  await q("DELETE FROM sessions WHERE user_id=$1 AND business_id=$2", [userId, a.businessId]);
  await log(a, "member.remove", "user", userId);
}

export async function listMembers(businessId: string) {
  return q<{ user_id: string; name: string; email: string; role: Role; resource_name: string | null }>(
    `SELECT u.id AS user_id, u.name, u.email::text, m.role, r.name AS resource_name FROM memberships m
       JOIN users u ON u.id = m.user_id LEFT JOIN resources r ON r.id = m.resource_id
      WHERE m.business_id=$1 ORDER BY m.role, u.name`,
    [businessId],
  );
}
