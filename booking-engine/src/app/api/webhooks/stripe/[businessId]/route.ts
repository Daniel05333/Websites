import { handler, json } from "@/lib/api";
import { isPgError, q } from "@/lib/db";
import { applyVerifiedPayment, getBusinessSecret } from "@/lib/payments/service";
import { ProviderError, stripe, stripeEventToPayment } from "@/lib/payments/providers";
import { uuid } from "@/lib/validation";

export const POST = handler(async (req: Request, ctx: RouteContext<"/api/webhooks/stripe/[businessId]">) => {
  const businessId = uuid.safeParse((await ctx.params).businessId);
  if (!businessId.success) return json({ error: "unknown business" }, { status: 404 });
  const secret = await getBusinessSecret(businessId.data, "stripe_webhook_secret");
  if (!secret) return json({ error: "webhook not configured" }, { status: 400 });

  const payload = await req.text(); // raw body is required for signature verification
  let event;
  try {
    event = stripe.verifyWebhook(payload, req.headers.get("stripe-signature"), secret);
  } catch (e) {
    if (e instanceof ProviderError) return json({ error: e.message }, { status: 400 });
    throw e;
  }
  try {
    await q("INSERT INTO webhook_events(provider, event_id) VALUES ('stripe', $1)", [event.id]);
  } catch (e) {
    if (isPgError(e, "23505")) return json({ received: true, duplicate: true });
    throw e;
  }
  const verified = stripeEventToPayment(event);
  if (verified) {
    try {
      await applyVerifiedPayment(businessId.data, "stripe", verified);
    } catch (e) {
      // let Stripe retry: forget the event id so the retry is processed
      await q("DELETE FROM webhook_events WHERE provider='stripe' AND event_id=$1", [event.id]);
      throw e;
    }
  }
  return json({ received: true });
});
