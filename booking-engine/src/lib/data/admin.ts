// Read models for the admin dashboard. Every function requires the businessId
// of the signed-in member; staff are additionally limited to their resource.
import { DateTime } from "luxon";
import { one, q } from "../db";
import type { BookingStatus, BusinessRow, Member } from "../types";

export interface BookingListRow {
  id: string;
  reference: string;
  status: BookingStatus;
  payment_status: string;
  starts_at: Date;
  ends_at: Date;
  price_cents: number;
  currency: string;
  service_name: string;
  service_kind: "appointment" | "rental";
  service_rental_unit: "hour" | "day" | null;
  resource_id: string;
  resource_name: string;
  resource_color: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  notes: string;
  source: string;
}

const LIST_SQL = `
  SELECT b.id, b.reference, b.status, b.payment_status, b.starts_at, b.ends_at, b.price_cents, b.currency, b.notes, b.source,
         s.name AS service_name, s.kind AS service_kind, s.rental_unit AS service_rental_unit, r.id AS resource_id, r.name AS resource_name, r.color AS resource_color,
         c.id AS customer_id, c.first_name || ' ' || c.last_name AS customer_name, c.email::text AS customer_email, c.phone AS customer_phone
    FROM bookings b
    JOIN services s ON s.id = b.service_id
    JOIN resources r ON r.id = b.resource_id
    JOIN customers c ON c.id = b.customer_id`;

export interface BookingFilters {
  q?: string;
  from?: string; // local date
  to?: string;
  resourceId?: string;
  serviceId?: string;
  status?: string;
  customerId?: string;
  limit?: number;
  offset?: number;
}

/** Staff only ever see bookings of their own resource. */
function scope(member: Member, params: unknown[], where: string[]) {
  params.push(member.businessId);
  where.push(`b.business_id = $${params.length}`);
  if (member.role === "staff") {
    params.push(member.resourceId ?? "00000000-0000-0000-0000-000000000000");
    where.push(`b.resource_id = $${params.length}`);
  }
}

export async function listBookings(member: Member, business: BusinessRow, f: BookingFilters) {
  const params: unknown[] = [];
  const where: string[] = [];
  scope(member, params, where);
  const zone = business.timezone;
  if (f.from) {
    params.push(DateTime.fromISO(f.from, { zone }).toJSDate());
    where.push(`b.starts_at >= $${params.length}`);
  }
  if (f.to) {
    params.push(DateTime.fromISO(f.to, { zone }).plus({ days: 1 }).toJSDate());
    where.push(`b.starts_at < $${params.length}`);
  }
  if (f.resourceId) {
    params.push(f.resourceId);
    where.push(`b.resource_id = $${params.length}`);
  }
  if (f.serviceId) {
    params.push(f.serviceId);
    where.push(`b.service_id = $${params.length}`);
  }
  if (f.customerId) {
    params.push(f.customerId);
    where.push(`b.customer_id = $${params.length}`);
  }
  if (f.status) {
    params.push(f.status);
    where.push(`b.status = $${params.length}::booking_status`);
  }
  if (f.q) {
    params.push(`%${f.q.replace(/[%_\\]/g, "\\$&")}%`);
    const p = `$${params.length}`;
    where.push(`(b.reference ILIKE ${p} OR c.first_name || ' ' || c.last_name ILIKE ${p} OR c.email ILIKE ${p} OR c.phone ILIKE ${p})`);
  }
  params.push(Math.min(f.limit ?? 50, 200), f.offset ?? 0);
  const rows = await q<BookingListRow & { total: number }>(
    `${LIST_SQL.replace("SELECT b.id,", "SELECT count(*) OVER()::int AS total, b.id,")} WHERE ${where.join(" AND ")}
     ORDER BY b.starts_at ${f.from || f.to ? "ASC" : "DESC"} LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return { rows, total: rows[0]?.total ?? 0 };
}

export async function bookingsInRange(member: Member, from: Date, to: Date, opts: { resourceIds?: string[]; includeCancelled?: boolean } = {}) {
  const params: unknown[] = [];
  const where: string[] = [];
  scope(member, params, where);
  params.push(from, to);
  where.push(`b.starts_at < $${params.length} AND b.ends_at > $${params.length - 1}`);
  if (opts.resourceIds?.length) {
    params.push(opts.resourceIds);
    where.push(`b.resource_id = ANY($${params.length}::uuid[])`);
  }
  if (!opts.includeCancelled) where.push(`b.status NOT IN ('cancelled','rejected','expired')`);
  return q<BookingListRow>(`${LIST_SQL} WHERE ${where.join(" AND ")} ORDER BY b.starts_at`, params);
}

export async function getBookingDetail(member: Member, bookingId: string) {
  const params: unknown[] = [];
  const where: string[] = [];
  scope(member, params, where);
  params.push(bookingId);
  where.push(`b.id = $${params.length}`);
  const booking = await one<BookingListRow & { internal_notes: string; hold_expires_at: Date | null; rental_units: number | null; amount_paid_cents: number; amount_due_now_cents: number; cancel_reason: string | null; created_at: Date; service_id: string }>(
    `${LIST_SQL.replace("b.notes, b.source,", "b.notes, b.source, b.internal_notes, b.hold_expires_at, b.rental_units, b.amount_paid_cents, b.amount_due_now_cents, b.cancel_reason, b.created_at, b.service_id,")} WHERE ${where.join(" AND ")}`,
    params,
  );
  if (!booking) return null;
  const [events, emails, payments] = await Promise.all([
    q<{ id: number; actor: string; type: string; data: Record<string, unknown>; created_at: Date; user_name: string | null }>(
      `SELECT e.id, e.actor, e.type, e.data, e.created_at, u.name AS user_name FROM booking_events e LEFT JOIN users u ON u.id = e.actor_user_id
        WHERE e.business_id = $1 AND e.booking_id = $2 ORDER BY e.created_at`,
      [member.businessId, bookingId],
    ),
    q<{ id: string; type: string; recipient: string; subject: string; status: string; last_error: string | null; send_after: Date; sent_at: Date | null; attempts: number }>(
      `SELECT id, type, recipient::text, subject, status, last_error, send_after, sent_at, attempts FROM email_notifications
        WHERE business_id = $1 AND booking_id = $2 ORDER BY created_at`,
      [member.businessId, bookingId],
    ),
    q<{ id: string; provider: string; kind: string; amount_cents: number; status: string; verified_at: Date | null; created_at: Date }>(
      `SELECT id, provider, kind, amount_cents, status, verified_at, created_at FROM payments WHERE business_id = $1 AND booking_id = $2 ORDER BY created_at`,
      [member.businessId, bookingId],
    ),
  ]);
  return { booking, events, emails, payments };
}

export async function dashboardStats(member: Member, business: BusinessRow) {
  const zone = business.timezone;
  const now = DateTime.now().setZone(zone);
  const dayStart = now.startOf("day").toJSDate();
  const dayEnd = now.endOf("day").toJSDate();
  const monthStart = now.startOf("month").toJSDate();
  const params: unknown[] = [];
  const where: string[] = [];
  scope(member, params, where);
  params.push(dayStart, dayEnd, monthStart);
  const [s] = await q<{
    today: number; upcoming: number; total: number; pending: number; cancelled_month: number;
    revenue_month: number; revenue_expected: number;
  }>(
    `SELECT
       count(*) FILTER (WHERE b.status IN ('confirmed','pending','completed') AND b.starts_at BETWEEN $${params.length - 2} AND $${params.length - 1})::int AS today,
       count(*) FILTER (WHERE b.status IN ('confirmed','pending') AND b.starts_at > now())::int AS upcoming,
       count(*) FILTER (WHERE b.status NOT IN ('expired'))::int AS total,
       count(*) FILTER (WHERE b.status = 'pending' AND (b.hold_expires_at IS NULL))::int AS pending,
       count(*) FILTER (WHERE b.status = 'cancelled' AND b.cancelled_at >= $${params.length})::int AS cancelled_month,
       coalesce(sum(b.price_cents) FILTER (WHERE b.status IN ('confirmed','completed') AND b.starts_at >= $${params.length} AND b.starts_at < now()), 0)::int AS revenue_month,
       coalesce(sum(b.price_cents) FILTER (WHERE b.status IN ('confirmed') AND b.starts_at >= now()), 0)::int AS revenue_expected
     FROM bookings b WHERE ${where.join(" AND ")}`,
    params,
  );
  const working = await q<{ id: string; name: string; color: string; booked_today: number }>(
    `SELECT r.id, r.name, r.color,
            (SELECT count(*) FROM bookings b WHERE b.resource_id = r.id AND b.status IN ('confirmed','pending') AND b.starts_at BETWEEN $2 AND $3)::int AS booked_today
       FROM resources r
      WHERE r.business_id = $1 AND r.kind = 'employee' AND r.active AND r.deleted_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM blocked_periods bp WHERE bp.resource_id = r.id AND bp.starts_at <= now() AND bp.ends_at > now())
        AND NOT EXISTS (SELECT 1 FROM schedule_exceptions se WHERE se.resource_id = r.id AND se.date = $4 AND se.start_time IS NULL)
      ORDER BY r.sort_order, r.name`,
    [business.id, dayStart, dayEnd, now.toISODate()],
  );
  return { ...s, availableEmployees: working };
}

export async function listCustomers(member: Member, search?: string) {
  const params: unknown[] = [member.businessId];
  let filter = "";
  if (search) {
    params.push(`%${search.replace(/[%_\\]/g, "\\$&")}%`);
    filter = `AND (c.first_name || ' ' || c.last_name ILIKE $2 OR c.email ILIKE $2 OR c.phone ILIKE $2)`;
  }
  let staffFilter = "";
  if (member.role === "staff") {
    params.push(member.resourceId ?? "00000000-0000-0000-0000-000000000000");
    staffFilter = `AND EXISTS (SELECT 1 FROM bookings x WHERE x.customer_id = c.id AND x.resource_id = $${params.length})`;
  }
  return q<{ id: string; first_name: string; last_name: string; email: string; phone: string; bookings: number; last_visit: Date | null; next_visit: Date | null }>(
    `SELECT c.id, c.first_name, c.last_name, c.email::text, c.phone,
            (SELECT count(*) FROM bookings b WHERE b.customer_id = c.id)::int AS bookings,
            (SELECT max(starts_at) FROM bookings b WHERE b.customer_id = c.id AND b.starts_at < now() AND b.status IN ('confirmed','completed')) AS last_visit,
            (SELECT min(starts_at) FROM bookings b WHERE b.customer_id = c.id AND b.starts_at >= now() AND b.status IN ('confirmed','pending')) AS next_visit
       FROM customers c WHERE c.business_id = $1 ${filter} ${staffFilter}
      ORDER BY c.updated_at DESC LIMIT 200`,
    params,
  );
}

export async function getCustomer(member: Member, id: string) {
  return one<{ id: string; first_name: string; last_name: string; email: string; phone: string; created_at: Date }>(
    `SELECT c.id, c.first_name, c.last_name, c.email::text, c.phone, c.created_at FROM customers c
      WHERE c.business_id = $1 AND c.id = $2
        AND ($3::uuid IS NULL OR EXISTS (SELECT 1 FROM bookings x WHERE x.customer_id = c.id AND x.resource_id = $3::uuid))`,
    [member.businessId, id, member.role === "staff" ? member.resourceId ?? "00000000-0000-0000-0000-000000000000" : null],
  );
}
