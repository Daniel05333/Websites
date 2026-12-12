import { z } from "zod";
import { handler, json, limitByIp } from "@/lib/api";
import { publicBookingStatus, requirePublicBusiness } from "@/lib/public";
import { refreshPaymentForBooking } from "@/lib/payments/service";
import { notFound } from "@/lib/errors";
import { uuid } from "@/lib/validation";

const schema = z.object({ booking: uuid, ref: z.string().regex(/^BK-[A-Z0-9]{4}-[A-Z0-9]{4}$/) });

export const GET = handler(async (req: Request, ctx: RouteContext<"/api/public/[slug]/status">) => {
  await limitByIp(req, "public:status", 60, 60);
  const p = schema.parse(Object.fromEntries(new URL(req.url).searchParams));
  const business = await requirePublicBusiness((await ctx.params).slug);
  let status = await publicBookingStatus(business, p.booking, p.ref);
  if (!status) throw notFound("Booking not found");
  if (status.payment_status === "awaiting_payment") {
    // ask the provider directly (server-to-server); never trust the redirect
    await refreshPaymentForBooking(business.id, p.booking);
    status = await publicBookingStatus(business, p.booking, p.ref);
  }
  return json({ status });
});
