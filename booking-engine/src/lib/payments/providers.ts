// Thin, dependency-free clients for Stripe Checkout and Mollie Payments.
// A payment is only ever marked paid from data that came from the provider
// itself: a signature-verified webhook (Stripe) or a server-to-server fetch
// with the business's API key (Mollie, Stripe refresh).
import { createHmac, timingSafeEqual } from "node:crypto";

export type ProviderStatus = "open" | "paid" | "failed" | "expired" | "canceled" | "refunded";

export interface CheckoutRequest {
  paymentId: string;
  amountCents: number;
  currency: string;
  description: string;
  customerEmail: string;
  successUrl: string;
  cancelUrl: string;
  webhookUrl: string;
  expiresAt: Date;
  locale: string;
}

export interface CheckoutResult {
  providerPaymentId: string;
  checkoutUrl: string;
}

export interface VerifiedPayment {
  providerPaymentId: string;
  status: ProviderStatus;
  amountCents: number;
  currency: string;
  raw: unknown;
}

export class ProviderError extends Error {}

// ───────────────────────── Stripe ─────────────────────────

const STRIPE_API = "https://api.stripe.com/v1";

function form(data: Record<string, string | number>): string {
  return Object.entries(data)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
}

async function stripeRequest<T>(secretKey: string, path: string, init: { method: string; body?: string; idempotencyKey?: string }): Promise<T> {
  const res = await fetch(`${STRIPE_API}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
      ...(init.idempotencyKey ? { "Idempotency-Key": init.idempotencyKey } : {}),
    },
    body: init.body,
    signal: AbortSignal.timeout(20_000),
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!res.ok) throw new ProviderError(`Stripe ${res.status}: ${json.error?.message ?? res.statusText}`);
  return json;
}

type StripeSession = {
  id: string;
  url: string | null;
  status: "open" | "complete" | "expired";
  payment_status: "paid" | "unpaid" | "no_payment_required";
  amount_total: number;
  currency: string;
  client_reference_id: string | null;
};

export const stripe = {
  async createCheckout(secretKey: string, req: CheckoutRequest): Promise<CheckoutResult> {
    // Stripe requires a checkout expiry between 30 minutes and 24 hours
    const minExpiry = Date.now() + 31 * 60_000;
    const expires = Math.floor(Math.max(req.expiresAt.getTime(), minExpiry) / 1000);
    const session = await stripeRequest<StripeSession>(secretKey, "/checkout/sessions", {
      method: "POST",
      idempotencyKey: `checkout-${req.paymentId}`,
      body: form({
        mode: "payment",
        "line_items[0][quantity]": 1,
        "line_items[0][price_data][currency]": req.currency.toLowerCase(),
        "line_items[0][price_data][unit_amount]": req.amountCents,
        "line_items[0][price_data][product_data][name]": req.description.slice(0, 250),
        customer_email: req.customerEmail,
        client_reference_id: req.paymentId,
        "metadata[payment_id]": req.paymentId,
        success_url: req.successUrl,
        cancel_url: req.cancelUrl,
        expires_at: expires,
        locale: req.locale.startsWith("nl") ? "nl" : "en",
      }),
    });
    if (!session.url) throw new ProviderError("Stripe did not return a checkout URL");
    return { providerPaymentId: session.id, checkoutUrl: session.url };
  },

  async fetchPayment(secretKey: string, sessionId: string): Promise<VerifiedPayment> {
    const s = await stripeRequest<StripeSession>(secretKey, `/checkout/sessions/${encodeURIComponent(sessionId)}`, { method: "GET" });
    return fromStripeSession(s);
  },

  /**
   * Verifies a Stripe webhook signature (v1 scheme, HMAC-SHA256 over
   * "timestamp.payload") and returns the parsed event. Throws when invalid.
   */
  verifyWebhook(payload: string, header: string | null, secret: string, toleranceSeconds = 300, now = Date.now()): StripeEvent {
    if (!header) throw new ProviderError("Missing Stripe-Signature header");
    const parts = header.split(",").map((p) => p.split("=", 2) as [string, string]);
    const t = parts.find(([k]) => k === "t")?.[1];
    const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v);
    if (!t || sigs.length === 0) throw new ProviderError("Malformed Stripe-Signature header");
    if (Math.abs(now / 1000 - Number(t)) > toleranceSeconds) throw new ProviderError("Stripe webhook timestamp outside tolerance");
    const expected = createHmac("sha256", secret).update(`${t}.${payload}`).digest();
    const valid = sigs.some((s) => {
      const given = Buffer.from(s, "hex");
      return given.length === expected.length && timingSafeEqual(given, expected);
    });
    if (!valid) throw new ProviderError("Invalid Stripe webhook signature");
    return JSON.parse(payload) as StripeEvent;
  },
};

export type StripeEvent = { id: string; type: string; data: { object: StripeSession } };

export function fromStripeSession(s: StripeSession): VerifiedPayment {
  let status: ProviderStatus = "open";
  if (s.payment_status === "paid") status = "paid";
  else if (s.status === "expired") status = "expired";
  return { providerPaymentId: s.id, status, amountCents: s.amount_total, currency: s.currency.toUpperCase(), raw: s };
}

/** Maps a verified Stripe event to a payment update, or null if irrelevant. */
export function stripeEventToPayment(event: StripeEvent): VerifiedPayment | null {
  const s = event.data.object;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.expired":
      return fromStripeSession(s);
    case "checkout.session.async_payment_failed":
      return { ...fromStripeSession(s), status: "failed" };
    default:
      return null;
  }
}

// ───────────────────────── Mollie ─────────────────────────

const MOLLIE_API = "https://api.mollie.com/v2";

type MolliePayment = {
  id: string;
  status: "open" | "pending" | "authorized" | "paid" | "canceled" | "expired" | "failed";
  amount: { currency: string; value: string };
  amountRefunded?: { value: string };
  _links?: { checkout?: { href: string } };
};

async function mollieRequest<T>(apiKey: string, path: string, init: { method: string; body?: unknown; idempotencyKey?: string }): Promise<T> {
  const res = await fetch(`${MOLLIE_API}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...(init.idempotencyKey ? { "Idempotency-Key": init.idempotencyKey } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  const json = (await res.json().catch(() => ({}))) as T & { detail?: string };
  if (!res.ok) throw new ProviderError(`Mollie ${res.status}: ${json.detail ?? res.statusText}`);
  return json;
}

const toCents = (value: string) => Math.round(Number(value) * 100);

export const mollie = {
  async createCheckout(apiKey: string, req: CheckoutRequest): Promise<CheckoutResult> {
    const p = await mollieRequest<MolliePayment>(apiKey, "/payments", {
      method: "POST",
      idempotencyKey: `checkout-${req.paymentId}`,
      body: {
        amount: { currency: req.currency, value: (req.amountCents / 100).toFixed(2) },
        description: req.description.slice(0, 255),
        redirectUrl: req.successUrl,
        cancelUrl: req.cancelUrl,
        webhookUrl: req.webhookUrl,
        locale: req.locale.startsWith("nl") ? "nl_NL" : "en_US",
        metadata: { payment_id: req.paymentId },
      },
    });
    const href = p._links?.checkout?.href;
    if (!href) throw new ProviderError("Mollie did not return a checkout URL");
    return { providerPaymentId: p.id, checkoutUrl: href };
  },

  async fetchPayment(apiKey: string, id: string): Promise<VerifiedPayment> {
    const p = await mollieRequest<MolliePayment>(apiKey, `/payments/${encodeURIComponent(id)}`, { method: "GET" });
    let status: ProviderStatus;
    if (p.status === "paid") status = p.amountRefunded && toCents(p.amountRefunded.value) > 0 ? "refunded" : "paid";
    else if (p.status === "failed") status = "failed";
    else if (p.status === "expired") status = "expired";
    else if (p.status === "canceled") status = "canceled";
    else status = "open";
    return { providerPaymentId: p.id, status, amountCents: toCents(p.amount.value), currency: p.amount.currency, raw: p };
  },
};
