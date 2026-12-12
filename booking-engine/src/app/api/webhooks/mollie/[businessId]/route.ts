// Mollie webhooks carry only a payment id. We never trust the request itself:
// the status is fetched from the Mollie API with the business's own key.
import { handler, json } from "@/lib/api";
import { one } from "@/lib/db";
import { applyVerifiedPayment, getBusinessSecret } from "@/lib/payments/service";
import { mollie } from "@/lib/payments/providers";
import { uuid } from "@/lib/validation";

export const POST = handler(async (req: Request, ctx: RouteContext<"/api/webhooks/mollie/[businessId]">) => {
  const businessId = uuid.safeParse((await ctx.params).businessId);
  if (!businessId.success) return json({ error: "unknown business" }, { status: 404 });
  const form = await req.formData().catch(() => null);
  const id = String(form?.get("id") ?? "");
  if (!/^tr_[A-Za-z0-9]+$/.test(id)) return json({ error: "invalid id" }, { status: 400 });
  // only payments we created for this business are looked up
  const known = await one("SELECT 1 FROM payments WHERE business_id=$1 AND provider='mollie' AND provider_payment_id=$2", [businessId.data, id]);
  if (!known) return json({ received: true }); // 200 so unknown ids aren't retried forever
  const key = await getBusinessSecret(businessId.data, "mollie_api_key");
  if (!key) return json({ error: "not configured" }, { status: 400 });
  const verified = await mollie.fetchPayment(key, id);
  await applyVerifiedPayment(businessId.data, "mollie", verified);
  return json({ received: true });
});
