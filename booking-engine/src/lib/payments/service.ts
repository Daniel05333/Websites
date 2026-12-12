import { isPgError, one, q, tx } from "../db";
import { decryptSecret, encryptSecret } from "../crypto";
import { env } from "../env";
import { AppError } from "../errors";
import { queueBookingEmails, dispatchForBooking } from "../email/outbox";
import { loadBookingContext } from "../bookings/context";
import { addEvent } from "../bookings/service";
import type { BookingRow, PaymentProviderName } from "../types";
import { mollie, stripe, ProviderError, type VerifiedPayment } from "./providers";

export const SECRET_NAMES = ["stripe_secret_key", "stripe_webhook_secret", "mollie_api_key"] as const;
export type SecretName = (typeof SECRET_NAMES)[number];

export async function setBusinessSecret(businessId: string, name: SecretName, value: string) {
  await q(
    `INSERT INTO business_secrets(business_id, name, ciphertext) VALUES ($1,$2,$3)
     ON CONFLICT (business_id, name) DO UPDATE SET ciphertext = EXCLUDED.ciphertext, updated_at = now()`,
    [businessId, name, encryptSecret(value)],
  );
}

export async function getBusinessSecret(businessId: string, name: SecretName): Promise<string | null> {
  const row = await one<{ ciphertext: string }>("SELECT ciphertext FROM business_secrets WHERE business_id=$1 AND name=$2", [businessId, name]);
  return row ? decryptSecret(row.ciphertext) : null;
}

/** Which secrets are configured (never the values). */
export async function configuredSecrets(businessId: string): Promise<Set<string>> {
  const rows = await q<{ name: string }>("SELECT name FROM business_secrets WHERE business_id=$1", [businessId]);
  return new Set(rows.map((r) => r.name));
}

type PaymentRow = {
  id: string;
  business_id: string;
  booking_id: string;
  provider: PaymentProviderName;
  provider_payment_id: string | null;
  kind: "deposit" | "full";
  amount_cents: number;
  currency: string;
  status: "open" | "paid" | "failed" | "expired" | "canceled" | "refunded";
  checkout_url: string | null;
};

/** Creates a checkout at the business's provider for a booking awaiting payment. */
export async function startPayment(businessId: string, bookingId: string): Promise<{ checkoutUrl: string }> {
  const ctx = await loadBookingContext(businessId, bookingId);
  if (!ctx) throw new AppError("not_found", "Booking not found", 404);
  const { booking, business, settings, service, customer } = ctx;
  if (booking.payment_status !== "awaiting_payment" || booking.status !== "pending")
    throw new AppError("invalid_state", "This booking does not need a payment.", 409);

  const existing = await one<PaymentRow>(
    "SELECT * FROM payments WHERE business_id=$1 AND booking_id=$2 AND status='open' AND checkout_url IS NOT NULL ORDER BY created_at DESC LIMIT 1",
    [businessId, bookingId],
  );
  if (existing?.checkout_url) return { checkoutUrl: existing.checkout_url };

  const provider = settings.payment_provider;
  const kind = settings.payment_mode === "full" ? "full" : "deposit";
  const payment = (await one<PaymentRow>(
    `INSERT INTO payments(business_id, booking_id, provider, kind, amount_cents, currency) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [businessId, bookingId, provider, kind, booking.amount_due_now_cents, booking.currency],
  ))!;

  const base = env().APP_URL;
  const returnUrl = `${base}/b/${business.slug}/done?booking=${encodeURIComponent(booking.id)}&ref=${encodeURIComponent(booking.reference)}`;
  const request = {
    paymentId: payment.id,
    amountCents: payment.amount_cents,
    currency: payment.currency,
    description: `${business.name} – ${service.name} (${booking.reference})`,
    customerEmail: customer.email,
    successUrl: returnUrl,
    cancelUrl: `${returnUrl}&cancelled=1`,
    webhookUrl: `${base}/api/webhooks/${provider}/${business.id}`,
    expiresAt: booking.hold_expires_at ?? new Date(Date.now() + 30 * 60_000),
    locale: business.locale,
  };

  try {
    let result;
    if (provider === "stripe") {
      const key = await getBusinessSecret(businessId, "stripe_secret_key");
      if (!key) throw new ProviderError("Stripe is not configured for this business.");
      result = await stripe.createCheckout(key, request);
    } else if (provider === "mollie") {
      const key = await getBusinessSecret(businessId, "mollie_api_key");
      if (!key) throw new ProviderError("Mollie is not configured for this business.");
      result = await mollie.createCheckout(key, request);
    } else throw new ProviderError("No payment provider configured.");
    await q("UPDATE payments SET provider_payment_id=$2, checkout_url=$3, updated_at=now() WHERE id=$1", [payment.id, result.providerPaymentId, result.checkoutUrl]);
    return { checkoutUrl: result.checkoutUrl };
  } catch (e) {
    // Release the slot: the customer can't pay, so the hold must not block others.
    await q("UPDATE payments SET status='failed', raw=$2, updated_at=now() WHERE id=$1", [payment.id, JSON.stringify({ error: (e as Error).message })]);
    await tx(async (client) => {
      await q(
        `UPDATE bookings SET status='expired', payment_status='failed', hold_expires_at=NULL, updated_at=now()
          WHERE business_id=$1 AND id=$2 AND status='pending'`,
        [businessId, bookingId],
        client,
      );
      await addEvent(client, businessId, bookingId, { type: "system" }, "payment_start_failed", { error: (e as Error).message });
    });
    console.error("[payments] checkout creation failed", e);
    throw new AppError("payment_unavailable", "Online payment is temporarily unavailable. Please try again later.", 503);
  }
}

/**
 * Applies a payment state that was VERIFIED with the provider. This is the only
 * code path that marks a booking as paid. Idempotent.
 */
export async function applyVerifiedPayment(businessId: string, provider: PaymentProviderName, verified: VerifiedPayment) {
  const outcome = await tx(async (client) => {
    const payment = await one<PaymentRow>(
      "SELECT * FROM payments WHERE business_id=$1 AND provider=$2 AND provider_payment_id=$3 FOR UPDATE",
      [businessId, provider, verified.providerPaymentId],
      client,
    );
    if (!payment) return { changed: false, reason: "unknown payment" };
    if (payment.status === verified.status) return { changed: false, reason: "no change" };
    if (payment.status === "paid" && verified.status !== "refunded") return { changed: false, reason: "already paid" };

    if (verified.status === "paid" && (verified.amountCents !== payment.amount_cents || verified.currency.toUpperCase() !== payment.currency.toUpperCase())) {
      await q("UPDATE payments SET raw=$2, updated_at=now() WHERE id=$1", [payment.id, JSON.stringify({ amount_mismatch: verified })], client);
      await addEvent(client, businessId, payment.booking_id, { type: "payment" }, "payment_amount_mismatch", { expected: payment.amount_cents, got: verified.amountCents });
      return { changed: false, reason: "amount mismatch" };
    }

    await q(
      `UPDATE payments SET status=$2, raw=$3, verified_at=now(), updated_at=now() WHERE id=$1`,
      [payment.id, verified.status, JSON.stringify(verified.raw ?? {})],
      client,
    );
    const booking = (await one<BookingRow>("SELECT * FROM bookings WHERE business_id=$1 AND id=$2 FOR UPDATE", [businessId, payment.booking_id], client))!;

    if (verified.status === "paid") {
      const settings = await one<{ require_approval: boolean }>("SELECT require_approval FROM booking_settings WHERE business_id=$1", [businessId], client);
      const paymentStatus = payment.kind === "full" ? "paid" : "deposit_paid";
      await q(
        `UPDATE bookings SET payment_status=$3, amount_paid_cents=amount_paid_cents+$4, updated_at=now() WHERE business_id=$1 AND id=$2`,
        [businessId, booking.id, paymentStatus, payment.amount_cents],
        client,
      );
      await addEvent(client, businessId, booking.id, { type: "payment" }, "payment_received", { provider, amount: payment.amount_cents, payment_id: payment.id });

      let event: "confirmed" | "payment_late" | null = null;
      if (booking.status === "pending") {
        // still holding the slot (nobody can have taken it while it was pending)
        const next = settings?.require_approval ? "pending" : "confirmed";
        await q(`UPDATE bookings SET status=$3, hold_expires_at=NULL, updated_at=now() WHERE business_id=$1 AND id=$2`, [businessId, booking.id, next], client);
        if (next === "confirmed") event = "confirmed";
      } else if (booking.status === "expired") {
        // paid after the hold lapsed: re-claim the slot if it is still free
        await client.query("SAVEPOINT reclaim");
        try {
          await q(`UPDATE bookings SET status='confirmed', hold_expires_at=NULL, updated_at=now() WHERE business_id=$1 AND id=$2`, [businessId, booking.id], client);
          await client.query("RELEASE SAVEPOINT reclaim");
          event = "confirmed";
        } catch (e) {
          await client.query("ROLLBACK TO SAVEPOINT reclaim");
          if (!isPgError(e, "23P01")) throw e;
          event = "payment_late";
          await addEvent(client, businessId, booking.id, { type: "payment" }, "paid_after_slot_released");
        }
      }
      const ctx = (await loadBookingContext(businessId, booking.id, client))!;
      if (event) await queueBookingEmails(client, ctx, event);
      await queueBookingEmails(client, ctx, "payment_received");
      return { changed: true, bookingId: booking.id };
    }

    if (verified.status === "refunded") {
      await q(`UPDATE bookings SET payment_status='refunded', updated_at=now() WHERE business_id=$1 AND id=$2`, [businessId, booking.id], client);
      await addEvent(client, businessId, booking.id, { type: "payment" }, "payment_refunded");
      return { changed: true, bookingId: booking.id };
    }

    if (verified.status !== "open") {
      // failed / expired / canceled: release the slot right away
      await q(
        `UPDATE bookings SET payment_status='failed',
                status = CASE WHEN status='pending' AND hold_expires_at IS NOT NULL THEN 'expired'::booking_status ELSE status END,
                hold_expires_at=NULL, updated_at=now()
          WHERE business_id=$1 AND id=$2`,
        [businessId, booking.id],
        client,
      );
      await addEvent(client, businessId, booking.id, { type: "payment" }, `payment_${verified.status}`);
    }
    return { changed: true, bookingId: booking.id };
  });
  if ("bookingId" in outcome && outcome.bookingId) await dispatchForBooking(outcome.bookingId);
  return outcome;
}

/** Server-to-server status check (used on the return page; never trusts the redirect itself). */
export async function refreshPaymentForBooking(businessId: string, bookingId: string) {
  const payment = await one<PaymentRow>(
    "SELECT * FROM payments WHERE business_id=$1 AND booking_id=$2 AND status='open' AND provider_payment_id IS NOT NULL ORDER BY created_at DESC LIMIT 1",
    [businessId, bookingId],
  );
  if (!payment?.provider_payment_id) return;
  try {
    let verified: VerifiedPayment | null = null;
    if (payment.provider === "stripe") {
      const key = await getBusinessSecret(businessId, "stripe_secret_key");
      if (key) verified = await stripe.fetchPayment(key, payment.provider_payment_id);
    } else if (payment.provider === "mollie") {
      const key = await getBusinessSecret(businessId, "mollie_api_key");
      if (key) verified = await mollie.fetchPayment(key, payment.provider_payment_id);
    }
    if (verified) await applyVerifiedPayment(businessId, payment.provider, verified);
  } catch (e) {
    console.error("[payments] refresh failed", e);
  }
}
