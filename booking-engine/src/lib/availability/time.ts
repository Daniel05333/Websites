import { DateTime } from "luxon";

/** Half-open absolute interval in epoch milliseconds: [start, end). */
export type Range = { start: number; end: number };
/** Local wall-clock period within a day, "HH:mm" or "HH:mm:ss". "24:00" is allowed as end. */
export type Period = { start: string; end: string };

export const MINUTE = 60_000;
export const DAY = 24 * 60 * MINUTE;

export function parseTime(t: string): { hour: number; minute: number } {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(t);
  if (!m) throw new Error(`Invalid time "${t}"`);
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour > 24 || minute > 59 || (hour === 24 && minute !== 0)) throw new Error(`Invalid time "${t}"`);
  return { hour, minute };
}

/**
 * Converts a local date + wall-clock time in a zone to an absolute instant.
 * DST-safe: times that don't exist (spring forward) move forward to the next
 * valid instant; ambiguous times (fall back) resolve to the earlier instant.
 */
export function localToInstant(date: string, time: string, zone: string): number {
  const { hour, minute } = parseTime(time);
  const base = DateTime.fromISO(date, { zone });
  if (!base.isValid) throw new Error(`Invalid date "${date}"`);
  if (hour === 24) return base.plus({ days: 1 }).startOf("day").toMillis();
  return base.set({ hour, minute, second: 0, millisecond: 0 }).toMillis();
}

export function isoWeekday(date: string, zone: string): number {
  return DateTime.fromISO(date, { zone }).weekday; // 1 = Monday … 7 = Sunday
}

export function todayIn(zone: string, now: number): string {
  return DateTime.fromMillis(now, { zone }).toISODate()!;
}

export function addDays(date: string, days: number): string {
  return DateTime.fromISO(date, { zone: "UTC" }).plus({ days }).toISODate()!;
}

export function daysBetween(from: string, to: string): number {
  return Math.round(
    DateTime.fromISO(to, { zone: "UTC" }).diff(DateTime.fromISO(from, { zone: "UTC" }), "days").days,
  );
}

export function eachDate(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

export function overlaps(a: Range, b: Range): boolean {
  return a.start < b.end && b.start < a.end;
}

/** Intersection of two sorted, non-overlapping range lists. */
export function intersect(a: Range[], b: Range[]): Range[] {
  const out: Range[] = [];
  for (const x of a)
    for (const y of b) {
      const start = Math.max(x.start, y.start);
      const end = Math.min(x.end, y.end);
      if (end > start) out.push({ start, end });
    }
  return normalize(out);
}

/** a minus every range in b. */
export function subtract(a: Range[], b: Range[]): Range[] {
  let result = normalize(a);
  for (const cut of b) {
    const next: Range[] = [];
    for (const r of result) {
      if (!overlaps(r, cut)) {
        next.push(r);
        continue;
      }
      if (cut.start > r.start) next.push({ start: r.start, end: cut.start });
      if (cut.end < r.end) next.push({ start: cut.end, end: r.end });
    }
    result = next;
  }
  return result;
}

/** Sort and merge overlapping / touching ranges. */
export function normalize(ranges: Range[]): Range[] {
  const sorted = ranges.filter((r) => r.end > r.start).sort((x, y) => x.start - y.start);
  const out: Range[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end);
    else out.push({ ...r });
  }
  return out;
}

export function periodsToRanges(date: string, periods: Period[], zone: string): Range[] {
  return normalize(
    periods.map((p) => ({ start: localToInstant(date, p.start, zone), end: localToInstant(date, p.end, zone) })),
  );
}

export function formatLocalTime(ms: number, zone: string): string {
  return DateTime.fromMillis(ms, { zone }).toFormat("HH:mm");
}
