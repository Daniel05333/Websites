import { describe, expect, it } from "vitest";
import { DateTime } from "luxon";
import {
  calendarForRange,
  checkRental,
  rentalDays,
  slotsForDate,
  type EngineInput,
  type ResourceInput,
  type RentalRule,
} from "@/lib/availability/engine";
import { localToInstant, formatLocalTime } from "@/lib/availability/time";
import { amountDueNow, rentalPrice } from "@/lib/pricing";

const TZ = "Europe/Amsterdam";
const weekdays = (start: string, end: string) =>
  Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, [{ start, end }]]));
const at = (date: string, time: string) => localToInstant(date, time, TZ);
const times = (slots: { start: number }[]) => slots.map((s) => formatLocalTime(s.start, TZ));

function resource(id: string, extra: Partial<ResourceInput> = {}): ResourceInput {
  return { id, customHours: false, schedule: { weekly: {}, exceptions: {} }, blocks: [], busy: [], ...extra };
}

function input(extra: Partial<EngineInput> = {}): EngineInput {
  return {
    timezone: TZ,
    now: at("2026-03-02", "06:00"), // Monday morning
    settings: { slotIntervalMinutes: 30, minNoticeMinutes: 0, maxAdvanceDays: 60, maxSimultaneous: null },
    business: { schedule: { weekly: weekdays("09:00", "18:00"), exceptions: {} }, blocks: [] },
    resources: [resource("barber-a"), resource("barber-b")],
    businessBusy: [],
    ...extra,
  };
}
const haircut = { durationMinutes: 30, bufferBeforeMinutes: 0, bufferAfterMinutes: 0 };

describe("appointment availability", () => {
  it("generates slots inside opening hours that fit the service duration", () => {
    const slots = slotsForDate(input(), "2026-03-02", haircut);
    expect(times(slots)[0]).toBe("09:00");
    expect(times(slots).at(-1)).toBe("17:30");
    expect(slots).toHaveLength(18);
    expect(slots[0].resourceIds).toEqual(["barber-a", "barber-b"]);
  });

  it("a booking blocks that barber only; the other barber stays available", () => {
    const busy = [{ start: at("2026-03-02", "10:00"), end: at("2026-03-02", "10:30") }];
    const inp = input({ resources: [resource("barber-a", { busy }), resource("barber-b")] });
    const ten = slotsForDate(inp, "2026-03-02", haircut).find((s) => formatLocalTime(s.start, TZ) === "10:00")!;
    expect(ten.resourceIds).toEqual(["barber-b"]);
  });

  it("slot disappears when every capable resource is booked", () => {
    const busy = [{ start: at("2026-03-02", "10:00"), end: at("2026-03-02", "10:30") }];
    const inp = input({ resources: [resource("barber-a", { busy })] });
    expect(times(slotsForDate(inp, "2026-03-02", haircut))).not.toContain("10:00");
  });

  it("service duration affects which starts fit before closing and before other bookings", () => {
    const busy = [{ start: at("2026-03-02", "11:00"), end: at("2026-03-02", "11:30") }];
    const inp = input({ resources: [resource("a", { busy })] });
    const long = { durationMinutes: 90, bufferBeforeMinutes: 0, bufferAfterMinutes: 0 };
    const t = times(slotsForDate(inp, "2026-03-02", long));
    expect(t).toContain("09:00");
    expect(t).toContain("09:30");
    expect(t).not.toContain("10:00"); // would run into the 11:00 booking
    expect(t).toContain("11:30");
    expect(t.at(-1)).toBe("16:30"); // 16:30 + 90 min = 18:00
  });

  it("buffer time is respected on both sides", () => {
    const busy = [{ start: at("2026-03-02", "12:00"), end: at("2026-03-02", "12:30") }];
    const inp = input({ resources: [resource("a", { busy })] });
    const withBuffer = { durationMinutes: 30, bufferBeforeMinutes: 15, bufferAfterMinutes: 15 };
    const t = times(slotsForDate(inp, "2026-03-02", withBuffer));
    expect(t).not.toContain("11:30"); // its after-buffer would touch 12:00
    expect(t).not.toContain("12:30"); // its before-buffer would overlap
    expect(t).toContain("11:00");
    expect(t).toContain("13:00");
  });

  it("multiple working periods create a lunch break", () => {
    const inp = input({
      business: {
        schedule: { weekly: { 1: [{ start: "09:00", end: "12:00" }, { start: "13:00", end: "17:00" }] }, exceptions: {} },
        blocks: [],
      },
    });
    const t = times(slotsForDate(inp, "2026-03-02", haircut));
    expect(t).toContain("11:30");
    expect(t).not.toContain("12:00");
    expect(t).not.toContain("12:30");
    expect(t).toContain("13:00");
  });

  it("employee day off (custom hours) and vacation block", () => {
    const offMonday = resource("a", { customHours: true, schedule: { weekly: { 2: [{ start: "09:00", end: "18:00" }] }, exceptions: {} } });
    const onVacation = resource("b", { blocks: [{ start: at("2026-03-01", "00:00"), end: at("2026-03-08", "00:00") }] });
    const inp = input({ resources: [offMonday, onVacation] });
    expect(slotsForDate(inp, "2026-03-02", haircut)).toHaveLength(0);
    expect(slotsForDate(inp, "2026-03-03", haircut).every((s) => s.resourceIds.join() === "a")).toBe(true);
  });

  it("employee hours never exceed business hours", () => {
    const early = resource("a", { customHours: true, schedule: { weekly: { 1: [{ start: "07:00", end: "10:00" }] }, exceptions: {} } });
    const t = times(slotsForDate(input({ resources: [early] }), "2026-03-02", haircut));
    expect(t).toEqual(["09:00", "09:30"]);
  });

  it("special opening hours and closed holidays override weekly hours", () => {
    const inp = input({
      business: {
        schedule: {
          weekly: weekdays("09:00", "18:00"),
          exceptions: { "2026-03-02": [{ start: "12:00", end: "14:00" }], "2026-03-03": [], "2026-03-07": [{ start: "10:00", end: "12:00" }] },
        },
        blocks: [],
      },
    });
    expect(times(slotsForDate(inp, "2026-03-02", haircut))).toEqual(["12:00", "12:30", "13:00", "13:30"]);
    expect(slotsForDate(inp, "2026-03-03", haircut)).toHaveLength(0); // closed holiday
    expect(slotsForDate(inp, "2026-03-07", haircut)).toHaveLength(4); // special Saturday opening
    const cal = calendarForRange(inp, "2026-03-02", "2026-03-08", haircut);
    expect(cal["2026-03-03"]).toBe("closed");
    expect(cal["2026-03-07"]).toBe("available");
    expect(cal["2026-03-08"]).toBe("closed"); // Sunday
  });

  it("minimum notice and maximum advance period", () => {
    const inp = input({
      now: at("2026-03-02", "10:10"),
      settings: { slotIntervalMinutes: 30, minNoticeMinutes: 120, maxAdvanceDays: 3, maxSimultaneous: null },
    });
    expect(times(slotsForDate(inp, "2026-03-02", haircut))[0]).toBe("12:30");
    expect(slotsForDate(inp, "2026-03-05", haircut).length).toBeGreaterThan(0);
    expect(slotsForDate(inp, "2026-03-06", haircut)).toHaveLength(0);
    const cal = calendarForRange(inp, "2026-03-01", "2026-03-06", haircut);
    expect(cal["2026-03-01"]).toBe("unavailable");
    expect(cal["2026-03-06"]).toBe("unavailable");
  });

  it("a day without bookable time left (notice) is unavailable, not 'fully booked'", () => {
    const inp = input({ now: at("2026-03-02", "17:40"), settings: { slotIntervalMinutes: 30, minNoticeMinutes: 60, maxAdvanceDays: 60, maxSimultaneous: null } });
    expect(calendarForRange(inp, "2026-03-02", "2026-03-02", haircut)["2026-03-02"]).toBe("unavailable");
  });

  it("fully booked day is reported as full", () => {
    const busy = [{ start: at("2026-03-02", "09:00"), end: at("2026-03-02", "18:00") }];
    const inp = input({ resources: [resource("a", { busy })] });
    expect(calendarForRange(inp, "2026-03-02", "2026-03-02", haircut)["2026-03-02"]).toBe("full");
  });

  it("maximum simultaneous reservations across the business", () => {
    const busy = [{ start: at("2026-03-02", "10:00"), end: at("2026-03-02", "10:30") }];
    const inp = input({ businessBusy: busy, settings: { slotIntervalMinutes: 30, minNoticeMinutes: 0, maxAdvanceDays: 60, maxSimultaneous: 1 } });
    expect(times(slotsForDate(inp, "2026-03-02", haircut))).not.toContain("10:00");
  });

  it("business-wide blocked period removes slots for everyone", () => {
    const inp = input({ business: { schedule: { weekly: weekdays("09:00", "18:00"), exceptions: {} }, blocks: [{ start: at("2026-03-02", "09:00"), end: at("2026-03-02", "17:00") }] } });
    expect(times(slotsForDate(inp, "2026-03-02", haircut))).toEqual(["17:00", "17:30"]);
  });
});

describe("time zones and daylight saving", () => {
  const allWeek = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((d) => [d, [{ start: "00:00", end: "24:00" }]]));

  it("spring-forward day has 23 hours of slots (Amsterdam, 29 Mar 2026)", () => {
    const inp = input({ now: at("2026-03-20", "00:00"), business: { schedule: { weekly: allWeek, exceptions: {} }, blocks: [] }, resources: [resource("a")] });
    const slots = slotsForDate(inp, "2026-03-29", { durationMinutes: 60, bufferBeforeMinutes: 0, bufferAfterMinutes: 0 });
    // slots step from 00:00 local in absolute time; 02:xx doesn't exist
    expect(times(slots)).not.toContain("02:00");
    expect(times(slots)).toContain("03:00");
    expect(slots.length).toBe(45); // (23h*60 - 60)/30 + 1, vs 47 on a normal day
  });

  it("fall-back day has 25 hours and keeps wall-clock business hours correct", () => {
    const inp = input({ now: at("2026-10-20", "00:00") });
    const slots = slotsForDate(inp, "2026-10-26", haircut); // Monday after the switch
    expect(times(slots)[0]).toBe("09:00");
    // 09:00 Amsterdam is UTC+1 after the switch
    expect(DateTime.fromMillis(slots[0].start, { zone: "UTC" }).toFormat("HH:mm")).toBe("08:00");
    const before = slotsForDate(inp, "2026-10-23", haircut);
    expect(DateTime.fromMillis(before[0].start, { zone: "UTC" }).toFormat("HH:mm")).toBe("07:00");
  });

  it("same rules in another zone produce different instants", () => {
    const ny = input({ timezone: "America/New_York", now: Date.UTC(2026, 2, 2, 0) });
    const slot = slotsForDate(ny, "2026-03-02", haircut)[0];
    expect(new Date(slot.start).toISOString()).toBe("2026-03-02T14:00:00.000Z");
  });

  it("day rental across DST counts calendar days, not 24h blocks", () => {
    expect(rentalDays("2026-03-28", "2026-03-30", "10:00", "10:00")).toBe(2);
    expect(rentalDays("2026-03-28", "2026-03-28", "09:00", "17:00")).toBe(1);
    expect(rentalDays("2026-03-28", "2026-03-30", "10:00", "12:00")).toBe(3);
  });
});

describe("rentals", () => {
  const rule: RentalRule = { unit: "day", minUnits: 2, maxUnits: 14, pickupTime: "10:00", returnTime: "10:00", bufferBeforeMinutes: 0, bufferAfterMinutes: 60 };
  const fleet = () => input({ business: { schedule: { weekly: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((d) => [d, [{ start: "08:00", end: "18:00" }]])), exceptions: {} }, blocks: [] } });

  it("checks availability across the entire rental period", () => {
    const car1 = resource("car1", { busy: [{ start: at("2026-03-05", "10:00"), end: at("2026-03-07", "11:00") }] });
    const car2 = resource("car2");
    const inp = { ...fleet(), resources: [car1, car2] };
    const res = checkRental(inp, rule, { pickupDate: "2026-03-03", returnDate: "2026-03-06" });
    expect(res).toMatchObject({ ok: true, units: 3, resourceIds: ["car2"] });
  });

  it("rejects overlapping rentals when no unit is free", () => {
    const car1 = resource("car1", { busy: [{ start: at("2026-03-05", "10:00"), end: at("2026-03-07", "11:00") }] });
    const res = checkRental({ ...fleet(), resources: [car1] }, rule, { pickupDate: "2026-03-06", returnDate: "2026-03-09" });
    expect(res).toMatchObject({ ok: false, reason: "not_available" });
  });

  it("enforces minimum and maximum rental periods", () => {
    const inp = { ...fleet(), resources: [resource("car1")] };
    expect(checkRental(inp, rule, { pickupDate: "2026-03-03", returnDate: "2026-03-04" })).toMatchObject({ ok: false, reason: "below_minimum" });
    expect(checkRental(inp, rule, { pickupDate: "2026-03-03", returnDate: "2026-03-20" })).toMatchObject({ ok: false, reason: "above_maximum" });
  });

  it("pickup must be on an open day", () => {
    const inp = { ...fleet(), resources: [resource("car1")] };
    inp.business.schedule.exceptions["2026-03-03"] = [];
    expect(checkRental(inp, rule, { pickupDate: "2026-03-03", returnDate: "2026-03-06" })).toMatchObject({ ok: false, reason: "closed_on_pickup" });
  });

  it("hourly rentals must fit opening hours", () => {
    const hourly: RentalRule = { ...rule, unit: "hour", minUnits: 1, maxUnits: 8 };
    const inp = { ...fleet(), resources: [resource("scooter")] };
    expect(checkRental(inp, hourly, { date: "2026-03-03", startTime: "16:00", hours: 2 })).toMatchObject({ ok: true, units: 2 });
    expect(checkRental(inp, hourly, { date: "2026-03-03", startTime: "17:00", hours: 2 })).toMatchObject({ ok: false });
  });

  it("prices rentals with daily and weekly rates", () => {
    const svc = { kind: "rental" as const, price_cents: 0, rental_unit: "day" as const, price_per_hour_cents: null, price_per_day_cents: 5000, price_per_week_cents: 30000, deposit_cents: 20000 };
    expect(rentalPrice(svc, 3)).toBe(15000);
    expect(rentalPrice(svc, 7)).toBe(30000);
    expect(rentalPrice(svc, 9)).toBe(40000);
    expect(rentalPrice(svc, 13)).toBe(60000); // 6 extra days capped at a week
    expect(amountDueNow("deposit", 15000, 25, 20000)).toBe(3750 + 20000);
    expect(amountDueNow("pay_at_location", 15000, 25, 20000)).toBe(0);
  });
});
