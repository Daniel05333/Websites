/**
 * Availability engine. Pure and deterministic: everything it needs is passed
 * in, including "now". The server loads fresh data from the database (inside
 * the booking transaction when creating a booking) and runs the same engine,
 * so the UI and the final check can never disagree about the rules.
 */
import {
  DAY,
  MINUTE,
  type Period,
  type Range,
  addDays,
  daysBetween,
  eachDate,
  intersect,
  isoWeekday,
  localToInstant,
  normalize,
  overlaps,
  periodsToRanges,
  subtract,
  todayIn,
} from "./time";

export type WeeklyHours = Partial<Record<number, Period[]>>; // ISO weekday → periods
/** date → special periods; an empty array means closed that day. */
export type Exceptions = Record<string, Period[]>;

export interface Schedule {
  weekly: WeeklyHours;
  exceptions: Exceptions;
}

export interface ResourceInput {
  id: string;
  /** When false, the resource simply follows the business opening hours. */
  customHours: boolean;
  schedule: Schedule;
  /** Absolute blocked periods for this resource (vacation, maintenance). */
  blocks: Range[];
  /** Occupied ranges of existing active bookings, buffers included. */
  busy: Range[];
}

export interface EngineSettings {
  slotIntervalMinutes: number;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
  /** Max bookings running at the same time across the whole business. */
  maxSimultaneous: number | null;
}

export interface ServiceTiming {
  durationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
}

export interface EngineInput {
  timezone: string;
  now: number;
  settings: EngineSettings;
  business: { schedule: Schedule; blocks: Range[] };
  resources: ResourceInput[];
  /** Service time ranges of all active bookings of the business (for maxSimultaneous). */
  businessBusy: Range[];
}

export interface Slot {
  start: number;
  end: number;
  resourceIds: string[];
}

export type DayStatus = "available" | "full" | "closed" | "unavailable";

function periodsFor(schedule: Schedule, date: string, zone: string): Period[] {
  if (Object.prototype.hasOwnProperty.call(schedule.exceptions, date)) return schedule.exceptions[date];
  return schedule.weekly[isoWeekday(date, zone)] ?? [];
}

/** Business opening ranges on a local date, blocked periods removed. */
export function businessOpenRanges(input: EngineInput, date: string): Range[] {
  const open = periodsToRanges(date, periodsFor(input.business.schedule, date, input.timezone), input.timezone);
  return subtract(open, input.business.blocks);
}

/** Ranges in which a resource can work on a local date (before bookings). */
export function resourceWorkingRanges(input: EngineInput, resource: ResourceInput, date: string): Range[] {
  let ranges = businessOpenRanges(input, date);
  // Date exceptions (day off, special hours) apply even to resources that
  // otherwise follow the business hours.
  const hasException = Object.prototype.hasOwnProperty.call(resource.schedule.exceptions, date);
  if (resource.customHours || hasException) {
    const own = periodsToRanges(date, periodsFor(resource.schedule, date, input.timezone), input.timezone);
    ranges = intersect(ranges, own);
  }
  return subtract(ranges, resource.blocks);
}

/** The bookable window [earliest, latest] start instants. */
export function bookingWindow(input: EngineInput): Range {
  const earliest = input.now + input.settings.minNoticeMinutes * MINUTE;
  const lastDate = addDays(todayIn(input.timezone, input.now), input.settings.maxAdvanceDays);
  const latest = localToInstant(addDays(lastDate, 1), "00:00", input.timezone);
  return { start: earliest, end: latest };
}

function blockFor(start: number, timing: ServiceTiming): Range {
  return {
    start: start - timing.bufferBeforeMinutes * MINUTE,
    end: start + (timing.durationMinutes + timing.bufferAfterMinutes) * MINUTE,
  };
}

function countOverlapping(ranges: Range[], r: Range): number {
  let n = 0;
  for (const x of ranges) if (overlaps(x, r)) n++;
  return n;
}

/** Is `resource` free for a booking of `timing` starting at `start`? (ignores working hours) */
export function resourceIsFree(resource: ResourceInput, start: number, timing: ServiceTiming): boolean {
  const block = blockFor(start, timing);
  return !resource.busy.some((b) => overlaps(b, block)) && !resource.blocks.some((b) => overlaps(b, block));
}

/** All bookable appointment slots on a local date, grouped by start time. */
export function slotsForDate(input: EngineInput, date: string, timing: ServiceTiming): Slot[] {
  const window = bookingWindow(input);
  const duration = timing.durationMinutes * MINUTE;
  const step = Math.max(5, input.settings.slotIntervalMinutes) * MINUTE;
  const byStart = new Map<number, Slot>();

  for (const resource of input.resources) {
    for (const range of resourceWorkingRanges(input, resource, date)) {
      for (let t = range.start; t + duration <= range.end; t += step) {
        if (t < window.start || t >= window.end) continue;
        if (!resourceIsFree(resource, t, timing)) continue;
        const slot = byStart.get(t) ?? { start: t, end: t + duration, resourceIds: [] };
        slot.resourceIds.push(resource.id);
        byStart.set(t, slot);
      }
    }
  }

  let slots = [...byStart.values()].sort((a, b) => a.start - b.start);
  const max = input.settings.maxSimultaneous;
  if (max) slots = slots.filter((s) => countOverlapping(input.businessBusy, s) < max);
  return slots;
}

/** Validates one specific appointment start. Returns the resources that can take it. */
export function availableResourcesAt(input: EngineInput, start: number, timing: ServiceTiming): string[] {
  // A slot belongs to the local date it starts on.
  const localDate = todayIn(input.timezone, start);
  const slot = slotsForDate(input, localDate, timing).find((s) => s.start === start);
  return slot ? slot.resourceIds : [];
}

export function calendarForRange(
  input: EngineInput,
  from: string,
  to: string,
  timing: ServiceTiming,
): Record<string, DayStatus> {
  const window = bookingWindow(input);
  const out: Record<string, DayStatus> = {};
  for (const date of eachDate(from, to)) {
    const dayStart = localToInstant(date, "00:00", input.timezone);
    const dayEnd = localToInstant(addDays(date, 1), "00:00", input.timezone);
    if (dayEnd <= window.start || dayStart >= window.end) {
      out[date] = "unavailable";
      continue;
    }
    const working = input.resources.some((r) => resourceWorkingRanges(input, r, date).length > 0);
    if (!working) {
      out[date] = "closed";
      continue;
    }
    if (slotsForDate(input, date, timing).length > 0) out[date] = "available";
    else {
      // "full" only when bookings took the time; otherwise there is simply no bookable time left
      const empty: EngineInput = { ...input, businessBusy: [], resources: input.resources.map((r) => ({ ...r, busy: [] })) };
      out[date] = slotsForDate(empty, date, timing).length > 0 ? "full" : "unavailable";
    }
  }
  return out;
}

// ───────────────────────── Rentals ─────────────────────────

export interface RentalRule {
  unit: "day" | "hour";
  minUnits: number;
  maxUnits: number | null;
  pickupTime: string; // local "HH:mm"
  returnTime: string;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
}

export interface RentalRequest {
  /** day rentals */
  pickupDate?: string;
  returnDate?: string;
  /** hour rentals */
  date?: string;
  startTime?: string;
  hours?: number;
}

export type RentalCheck =
  | { ok: true; start: number; end: number; units: number; resourceIds: string[] }
  | { ok: false; reason: RentalError; units?: number };

export type RentalError =
  | "invalid_range"
  | "below_minimum"
  | "above_maximum"
  | "outside_booking_window"
  | "closed_on_pickup"
  | "closed_on_return"
  | "not_available";

/** Number of billable days for a day rental, counted on the local calendar (DST-safe). */
export function rentalDays(pickupDate: string, returnDate: string, pickupTime: string, returnTime: string): number {
  const diff = daysBetween(pickupDate, returnDate);
  const extra = returnTime > pickupTime ? 1 : 0;
  return Math.max(1, diff + extra);
}

function isOpenAt(input: EngineInput, instant: number, date: string): boolean {
  return businessOpenRanges(input, date).some((r) => r.start <= instant && instant < r.end);
}

export function checkRental(input: EngineInput, rule: RentalRule, req: RentalRequest): RentalCheck {
  const zone = input.timezone;
  let start: number;
  let end: number;
  let units: number;
  let pickupDate: string;
  let returnDate: string;

  if (rule.unit === "day") {
    if (!req.pickupDate || !req.returnDate || req.returnDate < req.pickupDate) return { ok: false, reason: "invalid_range" };
    pickupDate = req.pickupDate;
    returnDate = req.returnDate;
    start = localToInstant(pickupDate, rule.pickupTime, zone);
    end = localToInstant(returnDate, rule.returnTime, zone);
    if (end <= start) return { ok: false, reason: "invalid_range" };
    units = rentalDays(pickupDate, returnDate, rule.pickupTime, rule.returnTime);
  } else {
    if (!req.date || !req.startTime || !req.hours || req.hours < 1 || !Number.isInteger(req.hours))
      return { ok: false, reason: "invalid_range" };
    pickupDate = req.date;
    start = localToInstant(req.date, req.startTime, zone);
    end = start + req.hours * 60 * MINUTE;
    returnDate = todayIn(zone, end - 1);
    units = req.hours;
  }

  if (units < rule.minUnits) return { ok: false, reason: "below_minimum", units };
  if (rule.maxUnits && units > rule.maxUnits) return { ok: false, reason: "above_maximum", units };

  const window = bookingWindow(input);
  if (start < window.start || start >= window.end) return { ok: false, reason: "outside_booking_window", units };

  if (rule.unit === "day") {
    if (!isOpenAt(input, start, pickupDate)) return { ok: false, reason: "closed_on_pickup", units };
    // returning at closing time exactly is fine: check the minute before
    if (!isOpenAt(input, end, returnDate) && !isOpenAt(input, end - MINUTE, returnDate))
      return { ok: false, reason: "closed_on_return", units };
  } else {
    // hourly rentals must fit inside opening hours
    const open = businessOpenRanges(input, pickupDate);
    if (!open.some((r) => r.start <= start && end <= r.end)) return { ok: false, reason: "closed_on_pickup", units };
  }

  const timing: ServiceTiming = {
    durationMinutes: (end - start) / MINUTE,
    bufferBeforeMinutes: rule.bufferBeforeMinutes,
    bufferAfterMinutes: rule.bufferAfterMinutes,
  };
  const resourceIds = input.resources.filter((r) => resourceIsFree(r, start, timing)).map((r) => r.id);
  if (resourceIds.length === 0) return { ok: false, reason: "not_available", units };
  if (input.settings.maxSimultaneous && countOverlapping(input.businessBusy, { start, end }) >= input.settings.maxSimultaneous)
    return { ok: false, reason: "not_available", units };
  return { ok: true, start, end, units, resourceIds };
}

/** Day-level calendar for day rentals: can at least a minimum rental start on this date? */
export function rentalCalendar(input: EngineInput, rule: RentalRule, from: string, to: string): Record<string, DayStatus> {
  const out: Record<string, DayStatus> = {};
  const window = bookingWindow(input);
  for (const date of eachDate(from, to)) {
    const pickup = localToInstant(date, rule.pickupTime, input.timezone);
    if (pickup < window.start || pickup >= window.end) {
      out[date] = "unavailable";
      continue;
    }
    if (businessOpenRanges(input, date).length === 0) {
      out[date] = "closed";
      continue;
    }
    if (rule.unit === "hour") {
      out[date] = input.resources.length ? "available" : "full";
      continue;
    }
    const minEnd = rule.returnTime > rule.pickupTime ? date : addDays(date, 1);
    const check = checkRental(input, rule, {
      pickupDate: date,
      returnDate: addDays(minEnd, Math.max(0, rule.minUnits - 1)),
    });
    out[date] = check.ok ? "available" : check.reason === "not_available" ? "full" : "closed";
  }
  return out;
}

/** Hourly rental start times on a date (every slot interval within opening hours). */
export function rentalStartTimes(input: EngineInput, rule: RentalRule, date: string, hours: number): Slot[] {
  return slotsForDate(input, date, {
    durationMinutes: hours * 60,
    bufferBeforeMinutes: rule.bufferBeforeMinutes,
    bufferAfterMinutes: rule.bufferAfterMinutes,
  });
}

export { DAY, normalize };
