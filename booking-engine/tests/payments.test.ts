import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { one, q } from "@/lib/db";
import { resetEnvCache } from "@/lib/env";
import { createBooking } from "@/lib/bookings/service";
import { applyVerifiedPayment, setBusinessSecret, startPayment, getBusinessSecret } from "@/lib/payments/service";
import { stripe, stripeEventToPayment } from "@/lib/payments/providers";
import { at, barbershop, customer, day, resetDb } from "./helpers";

let stripeCalls: { url: string; body: string }[] = [];

beforeEach(async () => {
  await resetDb();
  process.env.EMAIL_PROVIDER = "log";
  resetEnvCache();
  stripeCalls = [];
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    if (String(url).startsWith("https://api.stripe.com/v1/checkout/sessions")) {
      stripeCalls.push({ url: String(url), body: String(init.body) });
      return new Response(JSON.stringify({ id: "cs_test_123", url: "https://checkout.stripe.com/c/pay/cs_test_123", status: "open", payment_status: "unpaid", amount_total: 2500, currency: "eur" }), { status: 200 });
    }
    throw new Error(`unexpected fetch ${url}`);
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function paidShop(mode: "full" | "deposit" = "full") {
  const shop = await barbershop();
  await q("UPDATE booking_settings SET payment_mode=$2, payment_provider='stripe', deposit_percent=20 WHERE business_id=$1", [shop.businessId, mode]);
  await setBusinessSecret(shop.businessId, "stripe_secret_key", "sk_test_abc");
  await setBusinessSecret(shop.businessId, "stripe_webhook_secret", "whsec_test");
  return shop;
}

const online = (shop: Awaited<ReturnType<typeof barbershop>>, start: string, n = 1) =>
  createBooking({ businessId: shop.businessId, serviceId: shop.haircut, start, customer: customer(n), source: "online", actor: { type: "customer" } });

describe("payments", () => {
  it("secrets are encrypted at rest", async () => {
    const shop = await paidShop();
    const row = await one<{ ciphertext: string }>("SELECT ciphertext FROM business_secrets WHERE name='stripe_secret_key' AND business_id=$1", [shop.businessId]);
    expect(row!.ciphertext).not.toContain("sk_test_abc");
    expect(await getBusinessSecret(shop.businessId, "stripe_secret_key")).toBe("sk_test_abc");
  });

  it("booking requiring payment holds the slot as pending and sends no confirmation yet", async () => {
    const shop = await paidShop();
    const res = await online(shop, at(day(2), "10:00"));
    expect(res.requiresPayment).toBe(true);
    expect(res.booking.status).toBe("pending");
    expect(res.booking.payment_status).toBe("awaiting_payment");
    expect(res.booking.amount_due_now_cents).toBe(2500);
    const emails = await q("SELECT 1 FROM email_notifications");
    expect(emails).toHaveLength(0);
    const { checkoutUrl } = await startPayment(shop.businessId, res.booking.id);
    expect(checkoutUrl).toContain("checkout.stripe.com");
    expect(stripeCalls[0].body).toContain("unit_amount%5D=2500");
  });

  it("payment status only changes with verified provider data, and amount must match", async () => {
    const shop = await paidShop();
    const res = await online(shop, at(day(2), "10:00"));
    await startPayment(shop.businessId, res.booking.id);

    // unknown provider id: ignored
    expect(await applyVerifiedPayment(shop.businessId, "stripe", { providerPaymentId: "cs_other", status: "paid", amountCents: 2500, currency: "EUR", raw: {} })).toMatchObject({ changed: false });
    // wrong amount: ignored
    expect(await applyVerifiedPayment(shop.businessId, "stripe", { providerPaymentId: "cs_test_123", status: "paid", amountCents: 1, currency: "EUR", raw: {} })).toMatchObject({ changed: false, reason: "amount mismatch" });
    let b = await one<{ status: string; payment_status: string }>("SELECT status, payment_status FROM bookings WHERE id=$1", [res.booking.id]);
    expect(b).toEqual({ status: "pending", payment_status: "awaiting_payment" });
    // another business can't apply it either
    const other = await barbershop();
    expect(await applyVerifiedPayment(other.businessId, "stripe", { providerPaymentId: "cs_test_123", status: "paid", amountCents: 2500, currency: "EUR", raw: {} })).toMatchObject({ changed: false });

    await applyVerifiedPayment(shop.businessId, "stripe", { providerPaymentId: "cs_test_123", status: "paid", amountCents: 2500, currency: "EUR", raw: {} });
    b = await one("SELECT status, payment_status FROM bookings WHERE id=$1", [res.booking.id]);
    expect(b).toEqual({ status: "confirmed", payment_status: "paid" });
    const types = (await q<{ type: string }>("SELECT type FROM email_notifications ORDER BY type")).map((r) => r.type);
    expect(types).toEqual(expect.arrayContaining(["booking_confirmed_customer", "booking_new_owner", "payment_confirmed_customer"]));
    // replay is a no-op
    expect(await applyVerifiedPayment(shop.businessId, "stripe", { providerPaymentId: "cs_test_123", status: "paid", amountCents: 2500, currency: "EUR", raw: {} })).toMatchObject({ changed: false });
  });

  it("failed payment releases the slot immediately", async () => {
    const shop = await paidShop();
    const res = await online(shop, at(day(2), "10:00"));
    await startPayment(shop.businessId, res.booking.id);
    await applyVerifiedPayment(shop.businessId, "stripe", { providerPaymentId: "cs_test_123", status: "expired", amountCents: 2500, currency: "EUR", raw: {} });
    const b = await one("SELECT status, payment_status FROM bookings WHERE id=$1", [res.booking.id]);
    expect(b).toEqual({ status: "expired", payment_status: "failed" });
  });

  it("expired payment holds are released for other customers", async () => {
    const shop = await paidShop();
    const first = await online(shop, at(day(2), "10:00"), 1);
    const second = await online(shop, at(day(2), "10:00"), 2); // other barber
    await expect(online(shop, at(day(2), "10:00"), 3)).rejects.toMatchObject({ code: "slot_unavailable" });
    await q("UPDATE bookings SET hold_expires_at = now() - interval '1 minute' WHERE id = $1", [first.booking.id]);
    const third = await online(shop, at(day(2), "10:00"), 3);
    expect(third.booking.resource_id).toBe(first.booking.resource_id);
    expect((await one<{ status: string }>("SELECT status FROM bookings WHERE id=$1", [first.booking.id]))!.status).toBe("expired");
    void second;
  });

  it("a late payment for a released, re-booked slot is flagged to the owner, not silently confirmed", async () => {
    const shop = await paidShop();
    await q("UPDATE booking_settings SET payment_mode='full' WHERE business_id=$1", [shop.businessId]);
    const first = await createBooking({ businessId: shop.businessId, serviceId: shop.haircut, resourceId: shop.anna, start: at(day(2), "10:00"), customer: customer(1), source: "online", actor: { type: "customer" } });
    await startPayment(shop.businessId, first.booking.id);
    await q("UPDATE bookings SET hold_expires_at = now() - interval '1 minute' WHERE id = $1", [first.booking.id]);
    await createBooking({ businessId: shop.businessId, serviceId: shop.haircut, resourceId: shop.anna, start: at(day(2), "10:00"), customer: customer(2), source: "admin", actor: { type: "staff" } });
    await applyVerifiedPayment(shop.businessId, "stripe", { providerPaymentId: "cs_test_123", status: "paid", amountCents: 2500, currency: "EUR", raw: {} });
    const b = await one("SELECT status, payment_status FROM bookings WHERE id=$1", [first.booking.id]);
    expect(b).toEqual({ status: "expired", payment_status: "paid" });
    expect(await one("SELECT 1 FROM email_notifications WHERE type='payment_late_owner'")).toBeTruthy();
  });

  it("deposit mode charges the configured percentage", async () => {
    const shop = await paidShop("deposit");
    const res = await online(shop, at(day(2), "10:00"));
    expect(res.booking.amount_due_now_cents).toBe(500);
  });

  it("admin bookings never require online payment", async () => {
    const shop = await paidShop();
    const res = await createBooking({ businessId: shop.businessId, serviceId: shop.haircut, start: at(day(2), "10:00"), customer: customer(), source: "admin", actor: { type: "staff" } });
    expect(res.booking).toMatchObject({ status: "confirmed", payment_status: "pay_at_location" });
  });
});

describe("stripe webhook signature", () => {
  const secret = "whsec_test";
  const payload = JSON.stringify({ id: "evt_1", type: "checkout.session.completed", data: { object: { id: "cs_1", url: null, status: "complete", payment_status: "paid", amount_total: 2500, currency: "eur", client_reference_id: null } } });
  const sign = (t: number, body = payload, key = secret) => `t=${t},v1=${createHmac("sha256", key).update(`${t}.${body}`).digest("hex")}`;
  const now = Date.now();

  it("accepts a valid signature", () => {
    const event = stripe.verifyWebhook(payload, sign(Math.floor(now / 1000)), secret, 300, now);
    expect(stripeEventToPayment(event)).toMatchObject({ providerPaymentId: "cs_1", status: "paid", amountCents: 2500, currency: "EUR" });
  });
  it("rejects a forged signature, a tampered body and a replayed old event", () => {
    const t = Math.floor(now / 1000);
    expect(() => stripe.verifyWebhook(payload, sign(t, payload, "wrong"), secret, 300, now)).toThrow(/Invalid/);
    expect(() => stripe.verifyWebhook(payload.replace("2500", "1"), sign(t), secret, 300, now)).toThrow(/Invalid/);
    expect(() => stripe.verifyWebhook(payload, sign(t - 3600), secret, 300, now)).toThrow(/tolerance/);
    expect(() => stripe.verifyWebhook(payload, null, secret, 300, now)).toThrow(/Missing/);
  });
});
