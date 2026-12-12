import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { one, q } from "@/lib/db";
import { resetEnvCache } from "@/lib/env";
import { cancelBooking, confirmBooking, createBooking, rescheduleBooking } from "@/lib/bookings/service";
import { loadBookingContext } from "@/lib/bookings/context";
import { loadEngineInput, serviceTiming } from "@/lib/availability/load";
import { slotsForDate } from "@/lib/availability/engine";
import { getBusinessById, getService, getSettings } from "@/lib/data/business";
import { dispatchDueEmails } from "@/lib/email/outbox";
import { AppError } from "@/lib/errors";
import { at, barbershop, customer, day, rentalShop, resetDb } from "./helpers";

type Sent = { to: string[]; subject: string; html: string; text: string };
let sent: Sent[] = [];

function mockResend() {
  sent = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    if (String(url).startsWith("https://api.resend.com/emails")) {
      const body = JSON.parse(String(init.body)) as Sent;
      sent.push(body);
      return new Response(JSON.stringify({ id: `re_${sent.length}` }), { status: 200 });
    }
    throw new Error(`unexpected fetch ${url}`);
  }));
}

beforeEach(async () => {
  await resetDb();
  process.env.RESEND_API_KEY = "re_test_key";
  delete process.env.EMAIL_PROVIDER;
  resetEnvCache();
  mockResend();
});
afterEach(() => vi.unstubAllGlobals());

const book = (shop: Awaited<ReturnType<typeof barbershop>>, start: string, extra: Partial<Parameters<typeof createBooking>[0]> = {}) =>
  createBooking({
    businessId: shop.businessId,
    serviceId: shop.haircut,
    start,
    customer: customer(),
    source: "online",
    actor: { type: "customer" },
    ...extra,
  });

async function freeSlots(shop: Awaited<ReturnType<typeof barbershop>>, date: string, resourceId?: string) {
  const business = (await getBusinessById(shop.businessId))!;
  const settings = await getSettings(shop.businessId);
  const service = (await getService(shop.businessId, shop.haircut))!;
  const input = await loadEngineInput({ business, settings, serviceId: shop.haircut, resourceId, fromDate: date, toDate: date });
  return slotsForDate(input, date, serviceTiming(service));
}

describe("customer booking flow", () => {
  it("books an available appointment, confirms it and emails customer, owner and employee", async () => {
    const shop = await barbershop();
    const date = day(2);
    const res = await book(shop, at(date, "10:00"), { resourceId: shop.anna, notes: "Short on the sides" });
    expect(res.booking.status).toBe("confirmed");
    expect(res.booking.payment_status).toBe("pay_at_location");
    expect(res.booking.price_cents).toBe(2500);
    expect(res.booking.reference).toMatch(/^BK-[A-Z2-9]{4}-[A-Z2-9]{4}$/);

    const subjects = sent.map((s) => `${s.to[0]}|${s.subject}`).sort();
    expect(subjects).toEqual([
      "anna1@example.com|New booking: Haircut on " + subjects[0].split(" on ")[1],
      "customer1@example.com|Your booking is confirmed!",
      "owner1@example.com|New booking received!",
    ].sort());
    const owner = sent.find((s) => s.subject === "New booking received!")!;
    for (const needle of ["Customer 1", "customer1@example.com", "+31612345678", "Haircut", "Anna", "10:00", "30 min", "€25.00", "Short on the sides", res.booking.reference])
      expect(owner.html).toContain(needle);
    const cust = sent.find((s) => s.subject === "Your booking is confirmed!")!;
    expect(cust.html).toContain("/m/");
    expect(cust.html).not.toContain("+31612345678"); // owner-only details stay out of customer mail

    const rows = await q<{ status: string; provider_message_id: string }>("SELECT status, provider_message_id FROM email_notifications");
    expect(rows.every((r) => r.status === "sent" && r.provider_message_id.startsWith("re_"))).toBe(true);

    // slot is gone for Anna, still there for Ben
    const slots = await freeSlots(shop, date);
    expect(slots.find((s) => s.start === Date.parse(at(date, "10:00")))!.resourceIds).toEqual([shop.ben]);
  });

  it("cannot book an unavailable time", async () => {
    const shop = await barbershop();
    await expect(book(shop, at(day(2), "20:00"))).rejects.toMatchObject({ code: "slot_unavailable" });
    await expect(book(shop, at(day(2), "10:10"))).rejects.toMatchObject({ code: "slot_unavailable" }); // off-grid
    await expect(book(shop, at(day(-1), "10:00"))).rejects.toMatchObject({ code: "slot_unavailable" }); // past
    await expect(book(shop, at(day(200), "10:00"))).rejects.toMatchObject({ code: "slot_unavailable" }); // too far ahead
  });

  it("two customers booking the same slot at the same time: exactly one wins", async () => {
    const shop = await barbershop();
    const start = at(day(3), "11:00");
    const attempts = await Promise.allSettled(
      Array.from({ length: 12 }, (_, i) => book(shop, start, { resourceId: shop.anna, customer: customer(i) })),
    );
    const ok = attempts.filter((a) => a.status === "fulfilled");
    const failed = attempts.filter((a) => a.status === "rejected") as PromiseRejectedResult[];
    expect(ok).toHaveLength(1);
    expect(failed.every((f) => f.reason instanceof AppError && f.reason.code === "slot_unavailable")).toBe(true);
    const count = await one<{ n: number }>("SELECT count(*)::int AS n FROM bookings WHERE status IN ('confirmed','pending')");
    expect(count!.n).toBe(1);
  });

  it("'no preference' fills every capable employee before the slot disappears", async () => {
    const shop = await barbershop();
    const start = at(day(3), "12:00");
    const attempts = await Promise.allSettled(Array.from({ length: 6 }, (_, i) => book(shop, start, { customer: customer(i) })));
    const ok = attempts.filter((a) => a.status === "fulfilled") as PromiseFulfilledResult<Awaited<ReturnType<typeof book>>>[];
    expect(ok).toHaveLength(2);
    expect(new Set(ok.map((o) => o.value.booking.resource_id))).toEqual(new Set([shop.anna, shop.ben]));
  });

  it("database constraint rejects overlaps even when application checks are bypassed", async () => {
    const shop = await barbershop();
    const res = await book(shop, at(day(2), "10:00"), { resourceId: shop.anna });
    await expect(
      q(
        `INSERT INTO bookings(business_id, reference, service_id, resource_id, customer_id, status, starts_at, ends_at, block_start, block_end, price_cents, currency)
         SELECT business_id, 'BK-RACE-TEST', service_id, resource_id, customer_id, 'confirmed', starts_at + interval '10 minutes', ends_at, starts_at, ends_at + interval '10 minutes', 0, 'EUR' FROM bookings WHERE id = $1`,
        [res.booking.id],
      ),
    ).rejects.toMatchObject({ code: "23P01" });
  });

  it("respects buffer time between appointments", async () => {
    const shop = await barbershop();
    await q("UPDATE services SET buffer_after_minutes = 30 WHERE id = $1", [shop.haircut]);
    const date = day(2);
    await book(shop, at(date, "10:00"), { resourceId: shop.anna });
    await expect(book(shop, at(date, "10:30"), { resourceId: shop.anna })).rejects.toMatchObject({ code: "slot_unavailable" });
    await expect(book(shop, at(date, "11:00"), { resourceId: shop.anna })).resolves.toBeTruthy();
  });

  it("employee day off and special opening hours", async () => {
    const shop = await barbershop();
    const date = day(4);
    await q("INSERT INTO schedule_exceptions(business_id, resource_id, date) VALUES ($1,$2,$3)", [shop.businessId, shop.anna, date]);
    await q("INSERT INTO schedule_exceptions(business_id, date, start_time, end_time) VALUES ($1,$2,'12:00','14:00')", [shop.businessId, date]);
    await expect(book(shop, at(date, "12:00"), { resourceId: shop.anna })).rejects.toMatchObject({ code: "slot_unavailable" });
    await expect(book(shop, at(date, "10:00"), { resourceId: shop.ben })).rejects.toMatchObject({ code: "slot_unavailable" });
    const ok = await book(shop, at(date, "12:00"));
    expect(ok.booking.resource_id).toBe(shop.ben);
  });

  it("idempotency key makes double submissions return the same booking", async () => {
    const shop = await barbershop();
    const a = await book(shop, at(day(2), "13:00"), { idempotencyKey: "abc-123-xyz-0000" });
    const b = await book(shop, at(day(2), "13:00"), { idempotencyKey: "abc-123-xyz-0000" });
    expect(b.duplicate).toBe(true);
    expect(b.booking.id).toBe(a.booking.id);
  });

  it("manual approval: pending until the owner confirms", async () => {
    const shop = await barbershop();
    await q("UPDATE booking_settings SET require_approval = true WHERE business_id = $1", [shop.businessId]);
    const res = await book(shop, at(day(2), "15:00"));
    expect(res.booking.status).toBe("pending");
    expect(sent.map((s) => s.subject).sort()).toEqual(["New booking request — approval needed", "We received your booking request"]);
    // a pending request already holds the slot
    await expect(book(shop, at(day(2), "15:00"), { resourceId: res.booking.resource_id })).rejects.toMatchObject({ code: "slot_unavailable" });
    sent = [];
    await confirmBooking({ businessId: shop.businessId, bookingId: res.booking.id, actor: { type: "staff" } });
    expect(sent.map((s) => s.subject)).toContain("Your booking is confirmed!");
  });
});

describe("owner actions", () => {
  it("owner cancels a booking: slot frees up and customer + owner are emailed", async () => {
    const shop = await barbershop();
    const date = day(2);
    const res = await book(shop, at(date, "10:00"), { resourceId: shop.anna });
    sent = [];
    await cancelBooking({ businessId: shop.businessId, bookingId: res.booking.id, actor: { type: "staff" }, reason: "Barber is ill" });
    const b = await one<{ status: string }>("SELECT status FROM bookings WHERE id=$1", [res.booking.id]);
    expect(b!.status).toBe("cancelled");
    expect(sent.map((s) => s.subject).sort()).toEqual([`Booking cancelled: ${res.booking.reference}`, `Booking cancelled: ${res.booking.reference}`, "Your booking has been cancelled"].sort());
    expect(sent.find((s) => s.subject === "Your booking has been cancelled")!.text).toContain("Barber is ill");
    const slots = await freeSlots(shop, date, shop.anna);
    expect(slots.some((s) => s.start === Date.parse(at(date, "10:00")))).toBe(true);
    await expect(cancelBooking({ businessId: shop.businessId, bookingId: res.booking.id, actor: { type: "staff" } })).rejects.toMatchObject({ code: "invalid_state" });
  });

  it("customer cannot cancel after the cutoff", async () => {
    const shop = await barbershop();
    await q("UPDATE booking_settings SET cancel_cutoff_hours = 72 WHERE business_id = $1", [shop.businessId]);
    const res = await book(shop, at(day(1), "16:00"));
    await expect(cancelBooking({ businessId: shop.businessId, bookingId: res.booking.id, actor: { type: "customer" } })).rejects.toMatchObject({ code: "cutoff" });
  });

  it("reschedule moves the booking, keeps its own slot out of the conflict check and refuses taken slots", async () => {
    const shop = await barbershop();
    const date = day(2);
    const a = await book(shop, at(date, "10:00"), { resourceId: shop.anna });
    await book(shop, at(date, "11:00"), { resourceId: shop.anna, customer: customer(2) });
    // moving by 0 minutes onto itself is fine
    await rescheduleBooking({ businessId: shop.businessId, bookingId: a.booking.id, start: at(date, "10:00"), actor: { type: "staff" } });
    await expect(
      rescheduleBooking({ businessId: shop.businessId, bookingId: a.booking.id, start: at(date, "11:00"), actor: { type: "staff" } }),
    ).rejects.toMatchObject({ code: "slot_unavailable" });
    sent = [];
    await rescheduleBooking({ businessId: shop.businessId, bookingId: a.booking.id, start: at(date, "14:00"), actor: { type: "staff" } });
    const moved = await one<{ starts_at: Date }>("SELECT starts_at FROM bookings WHERE id=$1", [a.booking.id]);
    expect(moved!.starts_at.toISOString()).toBe(new Date(at(date, "14:00")).toISOString());
    expect(sent.map((s) => s.subject)).toContain("Your booking has been moved");
  });
});

describe("rentals", () => {
  it("a rental item cannot be double-booked, even concurrently", async () => {
    const shop = await rentalShop();
    const make = (pickup: string, ret: string, n: number) =>
      createBooking({ businessId: shop.businessId, serviceId: shop.service, rental: { pickupDate: pickup, returnDate: ret }, customer: customer(n), source: "online", actor: { type: "customer" } });
    const results = await Promise.allSettled([make(day(3), day(6), 1), make(day(5), day(8), 2), make(day(4), day(7), 3)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const winner = (results.find((r) => r.status === "fulfilled") as PromiseFulfilledResult<Awaited<ReturnType<typeof make>>>).value;
    expect(winner.booking.rental_units).toBeGreaterThan(0);
    // back-to-back is allowed: return at 10:00, next pickup 10:00
    const ret = (await one<{ d: string }>("SELECT to_char(ends_at AT TIME ZONE 'Europe/Amsterdam', 'YYYY-MM-DD') AS d FROM bookings WHERE id=$1", [winner.booking.id]))!.d;
    await expect(make(ret, day(12), 9)).resolves.toBeTruthy();
  });

  it("calculates rental duration and price including weekly rate", async () => {
    const shop = await rentalShop();
    const res = await createBooking({ businessId: shop.businessId, serviceId: shop.service, rental: { pickupDate: day(2), returnDate: day(11) }, customer: customer(), source: "online", actor: { type: "customer" } });
    expect(res.booking.rental_units).toBe(9);
    expect(res.booking.price_cents).toBe(25000 + 2 * 4500);
  });
});

describe("tenant isolation", () => {
  it("business B can never read or change business A's bookings", async () => {
    const a = await barbershop();
    const b = await barbershop();
    const res = await book(a, at(day(2), "10:00"));
    expect(await loadBookingContext(b.businessId, res.booking.id)).toBeNull();
    await expect(cancelBooking({ businessId: b.businessId, bookingId: res.booking.id, actor: { type: "staff" } })).rejects.toMatchObject({ status: 404 });
    await expect(rescheduleBooking({ businessId: b.businessId, bookingId: res.booking.id, start: at(day(2), "12:00"), actor: { type: "staff" } })).rejects.toMatchObject({ status: 404 });
    // and cannot book A's service through B
    await expect(createBooking({ businessId: b.businessId, serviceId: a.haircut, start: at(day(2), "11:00"), customer: customer(), source: "online", actor: { type: "customer" } })).rejects.toMatchObject({ status: 404 });
  });

  it("composite foreign keys block cross-tenant references at the database level", async () => {
    const a = await barbershop();
    const b = await barbershop();
    await expect(q("INSERT INTO service_resources(business_id, service_id, resource_id) VALUES ($1,$2,$3)", [a.businessId, a.haircut, b.anna])).rejects.toMatchObject({ code: "23503" });
  });
});

describe("email delivery honesty", () => {
  it("without a provider configured, emails are recorded as failed — never as sent", async () => {
    delete process.env.RESEND_API_KEY;
    resetEnvCache();
    const shop = await barbershop();
    await book(shop, at(day(2), "10:00"));
    const rows = await q<{ status: string; last_error: string }>("SELECT status, last_error FROM email_notifications");
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.status === "failed" && r.last_error.includes("not configured"))).toBe(true);
  });

  it("provider errors are retried with backoff and not marked sent", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ message: "down" }), { status: 503 })));
    const shop = await barbershop();
    await book(shop, at(day(2), "10:00"));
    const rows = await q<{ status: string; last_error: string; attempts: number }>("SELECT status, last_error, attempts FROM email_notifications");
    expect(rows.every((r) => r.status === "queued" && r.attempts === 1 && r.last_error.includes("503"))).toBe(true);
    mockResend();
    await q("UPDATE email_notifications SET send_after = now()");
    const stats = await dispatchDueEmails();
    expect(stats.sent).toBe(rows.length);
  });

  it("reminders are scheduled before the appointment and cancelled with the booking", async () => {
    const shop = await barbershop();
    await q("UPDATE booking_settings SET reminder_hours_before = 24 WHERE business_id = $1", [shop.businessId]);
    const res = await book(shop, at(day(5), "10:00"));
    const reminder = await one<{ status: string; send_after: Date }>("SELECT status, send_after FROM email_notifications WHERE type='booking_reminder_customer'");
    expect(reminder!.status).toBe("queued");
    expect(+reminder!.send_after).toBe(Date.parse(at(day(5), "10:00")) - 24 * 3600_000);
    await cancelBooking({ businessId: shop.businessId, bookingId: res.booking.id, actor: { type: "staff" } });
    const after = await one<{ status: string }>("SELECT status FROM email_notifications WHERE type='booking_reminder_customer'");
    expect(after!.status).toBe("cancelled");
  });
});
