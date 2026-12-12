// Loads everything the engine needs from Postgres. Used by the public
// availability API and, inside the booking transaction, by the final check.
import { DateTime } from "luxon";
import { all, q, type Queryable } from "../db";
import type { BusinessRow, ServiceRow, SettingsRow } from "../types";
import { ACTIVE_BOOKING_SQL } from "../types";
import type { EngineInput, Exceptions, ResourceInput, RentalRule, ServiceTiming, WeeklyHours } from "./engine";
import type { Range } from "./time";
import { addDays } from "./time";

type HoursRow = { resource_id: string | null; weekday: number; start_time: string; end_time: string };
type ExceptionRow = { resource_id: string | null; date: string; start_time: string | null; end_time: string | null };
type BlockRow = { resource_id: string | null; starts_at: Date; ends_at: Date };
type BusyRow = { resource_id: string; block_start: Date; block_end: Date; starts_at: Date; ends_at: Date };

const hhmm = (t: string) => t.slice(0, 5);

function buildWeekly(rows: HoursRow[]): WeeklyHours {
  const weekly: WeeklyHours = {};
  for (const r of rows) (weekly[r.weekday] ??= []).push({ start: hhmm(r.start_time), end: hhmm(r.end_time) });
  return weekly;
}

function buildExceptions(rows: ExceptionRow[]): Exceptions {
  const ex: Exceptions = {};
  for (const r of rows) {
    ex[r.date] ??= [];
    if (r.start_time && r.end_time) ex[r.date].push({ start: hhmm(r.start_time), end: hhmm(r.end_time) });
  }
  return ex;
}

const toRange = (s: Date, e: Date): Range => ({ start: s.getTime(), end: e.getTime() });

export interface LoadOptions {
  business: BusinessRow;
  settings: SettingsRow;
  /** Only resources that perform this service; null = all active resources (admin calendar). */
  serviceId: string | null;
  /** Restrict to one resource (customer picked a specific employee / unit). */
  resourceId?: string | null;
  /** Local date range to cover (inclusive). */
  fromDate: string;
  toDate: string;
  now?: number;
  /** Ignore this booking's own occupation (rescheduling). */
  excludeBookingId?: string | null;
}

export async function loadEngineInput(opts: LoadOptions, client?: Queryable): Promise<EngineInput> {
  const { business, settings } = opts;
  const zone = business.timezone;
  // pad a day on both sides so time-zone edges and long rentals are covered
  const fromDate = addDays(opts.fromDate, -1);
  const toDate = addDays(opts.toDate, 2);
  const from = DateTime.fromISO(fromDate, { zone }).toJSDate();
  const to = DateTime.fromISO(toDate, { zone }).toJSDate();

  const resourceRows = await q<{ id: string; custom_hours: boolean }>(
    `SELECT r.id, r.custom_hours FROM resources r
      WHERE r.business_id = $1 AND r.active AND r.deleted_at IS NULL
        AND ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM service_resources sr WHERE sr.resource_id = r.id AND sr.service_id = $2::uuid))
        AND ($3::uuid IS NULL OR r.id = $3::uuid)
      ORDER BY r.sort_order, r.name`,
    [business.id, opts.serviceId, opts.resourceId ?? null],
    client,
  );
  const ids = resourceRows.map((r) => r.id);

  const [hours, exceptions, blocks, busy, businessBusy] = await all(client, [
    () => q<HoursRow>(
      `SELECT resource_id, weekday, start_time::text, end_time::text FROM working_hours
        WHERE business_id = $1 AND (resource_id IS NULL OR resource_id = ANY($2::uuid[]))
        ORDER BY start_time`,
      [business.id, ids],
      client,
    ),
    () => q<ExceptionRow>(
      `SELECT resource_id, date, start_time::text, end_time::text FROM schedule_exceptions
        WHERE business_id = $1 AND (resource_id IS NULL OR resource_id = ANY($2::uuid[]))
          AND date BETWEEN $3 AND $4 ORDER BY start_time NULLS FIRST`,
      [business.id, ids, fromDate, toDate],
      client,
    ),
    () => q<BlockRow>(
      `SELECT resource_id, starts_at, ends_at FROM blocked_periods
        WHERE business_id = $1 AND (resource_id IS NULL OR resource_id = ANY($2::uuid[]))
          AND tstzrange(starts_at, ends_at) && tstzrange($3, $4)`,
      [business.id, ids, from, to],
      client,
    ),
    () => q<BusyRow>(
      `SELECT b.resource_id, b.block_start, b.block_end, b.starts_at, b.ends_at FROM bookings b
        WHERE b.business_id = $1 AND b.resource_id = ANY($2::uuid[]) AND ${ACTIVE_BOOKING_SQL}
          AND tstzrange(b.block_start, b.block_end) && tstzrange($3, $4)
          AND ($5::uuid IS NULL OR b.id <> $5::uuid)`,
      [business.id, ids, from, to, opts.excludeBookingId ?? null],
      client,
    ),
    () => settings.max_simultaneous
      ? q<BusyRow>(
          `SELECT b.resource_id, b.block_start, b.block_end, b.starts_at, b.ends_at FROM bookings b
            WHERE b.business_id = $1 AND ${ACTIVE_BOOKING_SQL}
              AND tstzrange(b.starts_at, b.ends_at) && tstzrange($2, $3)
              AND ($4::uuid IS NULL OR b.id <> $4::uuid)`,
          [business.id, from, to, opts.excludeBookingId ?? null],
          client,
        )
      : Promise.resolve([] as BusyRow[]),
  ] as const);

  const resources: ResourceInput[] = resourceRows.map((r) => ({
    id: r.id,
    customHours: r.custom_hours,
    schedule: {
      weekly: buildWeekly(hours.filter((h) => h.resource_id === r.id)),
      exceptions: buildExceptions(exceptions.filter((e) => e.resource_id === r.id)),
    },
    blocks: blocks.filter((b) => b.resource_id === r.id).map((b) => toRange(b.starts_at, b.ends_at)),
    busy: busy.filter((b) => b.resource_id === r.id).map((b) => toRange(b.block_start, b.block_end)),
  }));

  return {
    timezone: zone,
    now: opts.now ?? Date.now(),
    settings: {
      slotIntervalMinutes: settings.slot_interval_minutes,
      minNoticeMinutes: settings.min_notice_minutes,
      maxAdvanceDays: settings.max_advance_days,
      maxSimultaneous: settings.max_simultaneous,
    },
    business: {
      schedule: {
        weekly: buildWeekly(hours.filter((h) => h.resource_id === null)),
        exceptions: buildExceptions(exceptions.filter((e) => e.resource_id === null)),
      },
      blocks: blocks.filter((b) => b.resource_id === null).map((b) => toRange(b.starts_at, b.ends_at)),
    },
    resources,
    businessBusy: businessBusy.map((b) => toRange(b.starts_at, b.ends_at)),
  };
}

export function serviceTiming(service: ServiceRow): ServiceTiming {
  return {
    durationMinutes: service.duration_minutes ?? 60,
    bufferBeforeMinutes: service.buffer_before_minutes,
    bufferAfterMinutes: service.buffer_after_minutes,
  };
}

export function rentalRule(service: ServiceRow): RentalRule {
  return {
    unit: service.rental_unit ?? "day",
    minUnits: service.min_units,
    maxUnits: service.max_units,
    pickupTime: service.pickup_time ? hhmm(service.pickup_time) : "09:00",
    returnTime: service.return_time ? hhmm(service.return_time) : service.pickup_time ? hhmm(service.pickup_time) : "09:00",
    bufferBeforeMinutes: service.buffer_before_minutes,
    bufferAfterMinutes: service.buffer_after_minutes,
  };
}
