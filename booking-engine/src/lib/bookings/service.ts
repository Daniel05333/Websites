// Booking lifecycle. Every function takes an explicit businessId that comes
// from the server (public slug lookup or the admin session), never from the
// request body, and every query is scoped to it.
import type { PoolClient } from "pg";
import { DateTime } from "luxon";
import { isPgError, one, q, tx } from "../db";
import { bookingReference } from "../crypto";
import { AppError, notFound, slotTaken } from "../errors";
import { getBusinessById, getSettings } from "../data/business";
import { availableResourcesAt, checkRental, resourceIsFree, type RentalRequest } from "../availability/engine";
import { loadEngineInput, rentalRule, serviceTiming } from "../availability/load";
import { addDays, todayIn, MINUTE } from "../availability/time";
import { amountDueNow, servicePrice } from "../pricing";
import { dispatchForBooking, queueBookingEmails, type BookingEmailEvent } from "../email/outbox";
import { audit } from "../audit";
import type { BookingRow, BookingStatus, BusinessRow, ServiceRow, SettingsRow } from "../types";
import { loadBookingContext } from "./context";

export interface Actor {
  type: "customer" | "staff" | "system" | "payment";
  userId?: string | null;
  ip?: string | null;
}

export interface CustomerInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export interface TimeRequest {
  /** Appointment start as an ISO instant. */
  start?: string;
  /** Rental period. */
  rental?: RentalRequest;
}

export interface CreateBookingInput extends TimeRequest {
  businessId: string;
  serviceId: string;
  resourceId?: string | null;
  customer: CustomerInput;
  notes?: string;
  idempotencyKey?: string | null;
  source: "online" | "admin";
  actor: Actor;
  /** Admin only: allow outside working hours / notice rules. Overlaps are never allowed. */
  overrideRules?: boolean;
  /** Admin only: create as pending instead of confirmed. */
  adminStatus?: "confirmed" | "pending";
}

export interface CreatedBooking {
  booking: BookingRow;
  duplicate: boolean;
  /** Set when the customer must pay online before the booking is confirmed. */
  requiresPayment: boolean;
}

/** Serialises booking writes per business. Combined with the exclusion constraint. */
export async function lockBusiness(client: PoolClient, businessId: string) {
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1::text, 42))", [businessId]);
}

/** Releases slots held for payments that never completed. */
export async function expireStaleHolds(client: PoolClient, businessId: string) {
  const expired = await q<{ id: string }>(
    `UPDATE bookings SET status = 'expired', payment_status = CASE WHEN payment_status = 'awaiting_payment' THEN 'failed' ELSE payment_status END, updated_at = now()
      WHERE business_id = $1 AND status = 'pending' AND hold_expires_at IS NOT NULL AND hold_expires_at < now()
      RETURNING id`,
    [businessId],
    client,
  );
  for (const b of expired)
    await q(
      `INSERT INTO booking_events(business_id, booking_id, actor, type, data) VALUES ($1,$2,'system','expired','{"reason":"payment hold expired"}')`,
      [businessId, b.id],
      client,
    );
  return expired.length;
}

interface ResolvedTime {
  start: Date;
  end: Date;
  blockStart: Date;
  blockEnd: Date;
  units: number | null;
  resourceId: string;
}

/** Re-checks availability with fresh data inside the transaction and picks a resource. */
async function resolveTime(
  client: PoolClient,
  business: BusinessRow,
  settings: SettingsRow,
  service: ServiceRow,
  req: TimeRequest & { resourceId?: string | null; overrideRules?: boolean; excludeBookingId?: string | null },
): Promise<ResolvedTime> {
  const zone = business.timezone;
  const effectiveSettings = req.overrideRules
    ? { ...settings, min_notice_minutes: 0, max_advance_days: 730, max_simultaneous: null }
    : settings;
  const resourceFilter = req.resourceId ?? null;

  if (service.kind === "appointment") {
    if (!req.start) throw new AppError("invalid_time", "A start time is required.");
    const start = Date.parse(req.start);
    if (!Number.isFinite(start)) throw new AppError("invalid_time", "Invalid start time.");
    if (!req.overrideRules && start < Date.now()) throw slotTaken();
    const date = todayIn(zone, start);
    const input = await loadEngineInput(
      { business, settings: effectiveSettings, serviceId: service.id, resourceId: resourceFilter, fromDate: date, toDate: date, excludeBookingId: req.excludeBookingId },
      client,
    );
    if (input.resources.length === 0) throw new AppError("invalid_resource", "This employee or resource is not available for this service.");
    const timing = serviceTiming(service);
    const candidates = req.overrideRules
      ? input.resources.filter((r) => resourceIsFree(r, start, timing)).map((r) => r.id)
      : availableResourcesAt(input, start, timing);
    if (candidates.length === 0) throw slotTaken();
    // spread load: prefer the candidate with the fewest bookings that day
    const busyCount = (id: string) => input.resources.find((r) => r.id === id)!.busy.length;
    const resourceId = [...candidates].sort((a, b) => busyCount(a) - busyCount(b))[0];
    const end = start + timing.durationMinutes * MINUTE;
    return {
      start: new Date(start),
      end: new Date(end),
      blockStart: new Date(start - timing.bufferBeforeMinutes * MINUTE),
      blockEnd: new Date(end + timing.bufferAfterMinutes * MINUTE),
      units: null,
      resourceId,
    };
  }

  // rental
  const rental = req.rental;
  if (!rental) throw new AppError("invalid_time", "A rental period is required.");
  const fromDate = rental.pickupDate ?? rental.date;
  const toDate = rental.returnDate ?? rental.date;
  if (!fromDate || !toDate || !/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate))
    throw new AppError("invalid_time", "Invalid rental dates.");
  const rule = rentalRule(service);
  const input = await loadEngineInput(
    { business, settings: effectiveSettings, serviceId: service.id, resourceId: resourceFilter, fromDate, toDate: addDays(toDate, 1), excludeBookingId: req.excludeBookingId },
    client,
  );
  if (input.resources.length === 0) throw new AppError("invalid_resource", "This item is not available for rental.");
  const check = checkRental(input, rule, rental);
  if (!check.ok) {
    if (check.reason === "not_available") throw slotTaken();
    throw new AppError(`rental_${check.reason}`, rentalErrorMessage(check.reason, rule.minUnits, rule.maxUnits), 422);
  }
  return {
    start: new Date(check.start),
    end: new Date(check.end),
    blockStart: new Date(check.start - rule.bufferBeforeMinutes * MINUTE),
    blockEnd: new Date(check.end + rule.bufferAfterMinutes * MINUTE),
    units: check.units,
    resourceId: check.resourceIds[0],
  };
}

export function rentalErrorMessage(reason: string, min: number, max: number | null): string {
  switch (reason) {
    case "below_minimum": return `The minimum rental period is ${min}.`;
    case "above_maximum": return `The maximum rental period is ${max}.`;
    case "closed_on_pickup": return "We're closed at the chosen pickup time.";
    case "closed_on_return": return "We're closed at the chosen return time.";
    case "outside_booking_window": return "This period can't be booked online (too soon or too far ahead).";
    default: return "Invalid rental period.";
  }
}

async function addEvent(client: PoolClient, businessId: string, bookingId: string, actor: Actor, type: string, data: object = {}) {
  await q(
    `INSERT INTO booking_events(business_id, booking_id, actor_user_id, actor, type, data) VALUES ($1,$2,$3,$4,$5,$6)`,
    [businessId, bookingId, actor.userId ?? null, actor.type, type, JSON.stringify(data)],
    client,
  );
}

async function queueEmails(client: PoolClient, businessId: string, bookingId: string, event: BookingEmailEvent, opts: { reason?: string } = {}) {
  const ctx = await loadBookingContext(businessId, bookingId, client);
  if (ctx) await queueBookingEmails(client, ctx, event, opts);
}

function onlinePaymentRequired(settings: SettingsRow, source: "online" | "admin", dueNow: number) {
  return (
    source === "online" &&
    dueNow > 0 &&
    settings.payment_provider !== "none" &&
    (settings.payment_mode === "deposit" || settings.payment_mode === "full")
  );
}

export async function createBooking(input: CreateBookingInput): Promise<CreatedBooking> {
  const result = await tx(async (client) => {
    await lockBusiness(client, input.businessId);
    await expireStaleHolds(client, input.businessId);

    if (input.idempotencyKey) {
      const existing = await one<BookingRow>(
        "SELECT * FROM bookings WHERE business_id = $1 AND idempotency_key = $2",
        [input.businessId, input.idempotencyKey],
        client,
      );
      if (existing) return { booking: existing, duplicate: true, requiresPayment: existing.payment_status === "awaiting_payment" };
    }

    const business = await getBusinessById(input.businessId, client);
    if (!business || !business.active) throw notFound("Business not found");
    const settings = await getSettings(business.id, client);
    const service = await one<ServiceRow>(
      "SELECT * FROM services WHERE business_id = $1 AND id = $2 AND deleted_at IS NULL",
      [business.id, input.serviceId],
      client,
    );
    if (!service || (!service.active && input.source === "online")) throw notFound("Service not found");
    if (input.resourceId && !service.allow_resource_choice && input.source === "online")
      throw new AppError("invalid_resource", "Choosing a specific resource is not allowed for this service.");

    const time = await resolveTime(client, business, settings, service, {
      start: input.start,
      rental: input.rental,
      resourceId: input.resourceId,
      overrideRules: input.source === "admin" && input.overrideRules,
    });

    const price = servicePrice(service, time.units);
    const securityDeposit = service.kind === "rental" ? service.deposit_cents : 0;
    const dueNow = amountDueNow(settings.payment_mode, price, settings.deposit_percent, securityDeposit);
    const requiresPayment = onlinePaymentRequired(settings, input.source, dueNow);

    let status: BookingStatus = "confirmed";
    let holdExpiresAt: Date | null = null;
    if (input.source === "admin") status = input.adminStatus ?? "confirmed";
    else if (requiresPayment) {
      status = "pending";
      holdExpiresAt = new Date(Date.now() + settings.payment_hold_minutes * MINUTE);
    } else if (settings.require_approval) status = "pending";

    const paymentStatus = requiresPayment
      ? "awaiting_payment"
      : price + securityDeposit === 0 || settings.payment_mode === "none"
        ? "not_required"
        : "pay_at_location";

    const customer = await one<{ id: string }>(
      `INSERT INTO customers(business_id, first_name, last_name, email, phone) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (business_id, email) DO UPDATE SET first_name = EXCLUDED.first_name, last_name = EXCLUDED.last_name,
         phone = CASE WHEN EXCLUDED.phone <> '' THEN EXCLUDED.phone ELSE customers.phone END, updated_at = now()
       RETURNING id`,
      [business.id, input.customer.firstName, input.customer.lastName, input.customer.email, input.customer.phone],
      client,
    );

    let booking: BookingRow | null = null;
    for (let attempt = 0; attempt < 3 && !booking; attempt++) {
      await client.query("SAVEPOINT insert_booking");
      try {
        booking = await one<BookingRow>(
          `INSERT INTO bookings(business_id, reference, service_id, resource_id, customer_id, status, payment_status,
             starts_at, ends_at, block_start, block_end, price_cents, amount_due_now_cents, currency, rental_units,
             notes, source, idempotency_key, hold_expires_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING *`,
          [
            business.id, bookingReference(), service.id, time.resourceId, customer!.id, status, paymentStatus,
            time.start, time.end, time.blockStart, time.blockEnd, price, requiresPayment ? dueNow : 0, business.currency,
            time.units, input.notes ?? "", input.source, input.idempotencyKey ?? null, holdExpiresAt,
          ],
          client,
        );
        await client.query("RELEASE SAVEPOINT insert_booking");
      } catch (e) {
        await client.query("ROLLBACK TO SAVEPOINT insert_booking");
        if (isPgError(e, "23P01")) throw slotTaken(); // exclusion constraint: overlap
        if (isPgError(e, "23505", "bookings_business_id_reference_key")) continue; // reference collision, retry
        throw e;
      }
    }
    if (!booking) throw new Error("Could not allocate a booking reference");

    await addEvent(client, business.id, booking.id, input.actor, "created", {
      source: input.source, status, starts_at: booking.starts_at, resource_id: booking.resource_id, override: !!input.overrideRules,
    });
    await queueEmails(client, business.id, booking.id, "created");
    if (input.source === "admin")
      await audit({ businessId: business.id, userId: input.actor.userId ?? null, action: "booking.create", entity: "booking", entityId: booking.id, ip: input.actor.ip }, client);
    return { booking, duplicate: false, requiresPayment };
  });

  if (!result.duplicate) await dispatchForBooking(result.booking.id);
  return result;
}

async function lockedBooking(client: PoolClient, businessId: string, bookingId: string) {
  const booking = await one<BookingRow>(
    "SELECT * FROM bookings WHERE business_id = $1 AND id = $2 FOR UPDATE",
    [businessId, bookingId],
    client,
  );
  if (!booking) throw notFound("Booking not found");
  return booking;
}

/** Customers may only change bookings before the cancellation cutoff. */
export function customerMayChange(booking: BookingRow, settings: SettingsRow, now = Date.now()) {
  return (
    settings.allow_customer_cancel &&
    (booking.status === "confirmed" || booking.status === "pending") &&
    +booking.starts_at - now > settings.cancel_cutoff_hours * 3600_000
  );
}

export async function cancelBooking(opts: { businessId: string; bookingId: string; actor: Actor; reason?: string; notify?: boolean }) {
  await tx(async (client) => {
    await lockBusiness(client, opts.businessId);
    const booking = await lockedBooking(client, opts.businessId, opts.bookingId);
    if (!["pending", "confirmed"].includes(booking.status))
      throw new AppError("invalid_state", `A ${booking.status} booking can't be cancelled.`, 409);
    if (opts.actor.type === "customer") {
      const settings = await getSettings(opts.businessId, client);
      if (!customerMayChange(booking, settings)) throw new AppError("cutoff", "This booking can no longer be cancelled online.", 409);
    }
    await q(
      `UPDATE bookings SET status = 'cancelled', cancelled_at = now(), cancel_reason = $3, hold_expires_at = NULL, updated_at = now()
        WHERE business_id = $1 AND id = $2`,
      [opts.businessId, opts.bookingId, opts.reason ?? null],
      client,
    );
    await addEvent(client, opts.businessId, opts.bookingId, opts.actor, "cancelled", { reason: opts.reason ?? null });
    if (opts.notify !== false) await queueEmails(client, opts.businessId, opts.bookingId, "cancelled", { reason: opts.reason });
    if (opts.actor.type === "staff")
      await audit({ businessId: opts.businessId, userId: opts.actor.userId ?? null, action: "booking.cancel", entity: "booking", entityId: opts.bookingId, data: { reason: opts.reason }, ip: opts.actor.ip }, client);
  });
  await dispatchForBooking(opts.bookingId);
}

export async function rescheduleBooking(opts: {
  businessId: string;
  bookingId: string;
  actor: Actor;
  start?: string;
  rental?: RentalRequest;
  resourceId?: string | null;
  overrideRules?: boolean;
  notify?: boolean;
}) {
  const updated = await tx(async (client) => {
    await lockBusiness(client, opts.businessId);
    await expireStaleHolds(client, opts.businessId);
    const booking = await lockedBooking(client, opts.businessId, opts.bookingId);
    if (!["pending", "confirmed"].includes(booking.status))
      throw new AppError("invalid_state", `A ${booking.status} booking can't be rescheduled.`, 409);
    const business = (await getBusinessById(opts.businessId, client))!;
    const settings = await getSettings(opts.businessId, client);
    if (opts.actor.type === "customer" && !customerMayChange(booking, settings))
      throw new AppError("cutoff", "This booking can no longer be changed online.", 409);
    const service = (await one<ServiceRow>("SELECT * FROM services WHERE business_id = $1 AND id = $2", [opts.businessId, booking.service_id], client))!;

    const time = await resolveTime(client, business, settings, service, {
      start: opts.start,
      rental: opts.rental,
      resourceId: opts.resourceId === undefined ? booking.resource_id : opts.resourceId,
      overrideRules: opts.actor.type === "staff" && opts.overrideRules,
      excludeBookingId: booking.id,
    });
    // rental price follows the new length; appointment price stays as agreed
    const price = service.kind === "rental" ? servicePrice(service, time.units) : booking.price_cents;
    try {
      await client.query("SAVEPOINT resched");
      await q(
        `UPDATE bookings SET starts_at=$3, ends_at=$4, block_start=$5, block_end=$6, resource_id=$7, rental_units=$8, price_cents=$9, updated_at=now()
          WHERE business_id=$1 AND id=$2`,
        [opts.businessId, booking.id, time.start, time.end, time.blockStart, time.blockEnd, time.resourceId, time.units, price],
        client,
      );
      await client.query("RELEASE SAVEPOINT resched");
    } catch (e) {
      await client.query("ROLLBACK TO SAVEPOINT resched");
      if (isPgError(e, "23P01")) throw slotTaken();
      throw e;
    }
    await addEvent(client, opts.businessId, booking.id, opts.actor, "rescheduled", {
      from: { starts_at: booking.starts_at, resource_id: booking.resource_id },
      to: { starts_at: time.start, resource_id: time.resourceId },
    });
    if (opts.notify !== false) await queueEmails(client, opts.businessId, booking.id, "rescheduled");
    if (opts.actor.type === "staff")
      await audit({ businessId: opts.businessId, userId: opts.actor.userId ?? null, action: "booking.reschedule", entity: "booking", entityId: booking.id, data: { to: time.start }, ip: opts.actor.ip }, client);
    return time;
  });
  await dispatchForBooking(opts.bookingId);
  return updated;
}

/** Owner approves a pending (manual approval) booking. */
export async function confirmBooking(opts: { businessId: string; bookingId: string; actor: Actor }) {
  await tx(async (client) => {
    const booking = await lockedBooking(client, opts.businessId, opts.bookingId);
    if (booking.status !== "pending") throw new AppError("invalid_state", "Only pending bookings can be confirmed.", 409);
    if (booking.payment_status === "awaiting_payment")
      throw new AppError("awaiting_payment", "This booking is waiting for online payment and confirms automatically once paid.", 409);
    await q(`UPDATE bookings SET status='confirmed', hold_expires_at=NULL, updated_at=now() WHERE business_id=$1 AND id=$2`, [opts.businessId, booking.id], client);
    await addEvent(client, opts.businessId, booking.id, opts.actor, "confirmed");
    await queueEmails(client, opts.businessId, booking.id, "confirmed");
    await audit({ businessId: opts.businessId, userId: opts.actor.userId ?? null, action: "booking.confirm", entity: "booking", entityId: booking.id, ip: opts.actor.ip }, client);
  });
  await dispatchForBooking(opts.bookingId);
}

export async function rejectBooking(opts: { businessId: string; bookingId: string; actor: Actor; reason?: string }) {
  await tx(async (client) => {
    const booking = await lockedBooking(client, opts.businessId, opts.bookingId);
    if (booking.status !== "pending") throw new AppError("invalid_state", "Only pending bookings can be declined.", 409);
    await q(`UPDATE bookings SET status='rejected', cancel_reason=$3, hold_expires_at=NULL, updated_at=now() WHERE business_id=$1 AND id=$2`, [opts.businessId, booking.id, opts.reason ?? null], client);
    await addEvent(client, opts.businessId, booking.id, opts.actor, "rejected", { reason: opts.reason ?? null });
    await queueEmails(client, opts.businessId, booking.id, "rejected", { reason: opts.reason });
    await audit({ businessId: opts.businessId, userId: opts.actor.userId ?? null, action: "booking.reject", entity: "booking", entityId: booking.id, ip: opts.actor.ip }, client);
  });
  await dispatchForBooking(opts.bookingId);
}

/** Completed / no-show after the fact, or manual payment registration at the location. */
export async function updateBookingOutcome(opts: {
  businessId: string;
  bookingId: string;
  actor: Actor;
  status?: "completed" | "no_show";
  paidAtLocation?: boolean;
}) {
  await tx(async (client) => {
    const booking = await lockedBooking(client, opts.businessId, opts.bookingId);
    if (opts.status) {
      if (booking.status !== "confirmed") throw new AppError("invalid_state", "Only confirmed bookings can be marked completed or no-show.", 409);
      await q("UPDATE bookings SET status=$3, updated_at=now() WHERE business_id=$1 AND id=$2", [opts.businessId, booking.id, opts.status], client);
      await addEvent(client, opts.businessId, booking.id, opts.actor, opts.status);
    }
    if (opts.paidAtLocation) {
      if (!["pay_at_location", "deposit_paid", "not_required"].includes(booking.payment_status))
        throw new AppError("invalid_state", "This booking's payment status can't be changed manually.", 409);
      // Recorded by staff as an in-person payment; online payments are only set by verified provider data.
      await q("UPDATE bookings SET payment_status='paid', amount_paid_cents=price_cents, updated_at=now() WHERE business_id=$1 AND id=$2", [opts.businessId, booking.id], client);
      await addEvent(client, opts.businessId, booking.id, opts.actor, "paid_at_location");
    }
    await audit({ businessId: opts.businessId, userId: opts.actor.userId ?? null, action: "booking.outcome", entity: "booking", entityId: booking.id, data: opts, ip: opts.actor.ip }, client);
  });
}

export async function updateBookingNotes(opts: { businessId: string; bookingId: string; actor: Actor; internalNotes: string }) {
  await tx(async (client) => {
    await lockedBooking(client, opts.businessId, opts.bookingId);
    await q("UPDATE bookings SET internal_notes=$3, updated_at=now() WHERE business_id=$1 AND id=$2", [opts.businessId, opts.bookingId, opts.internalNotes], client);
    await addEvent(client, opts.businessId, opts.bookingId, opts.actor, "notes_updated");
  });
}

export function localDateOf(booking: BookingRow, business: BusinessRow) {
  return DateTime.fromJSDate(booking.starts_at, { zone: business.timezone }).toISODate()!;
}

export { addEvent };
