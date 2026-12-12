// Customer self-service (cancel / reschedule) authorised by the signed link token.
import { z } from "zod";
import { handler, ipOf, json, limitByIp } from "@/lib/api";
import { verifyManageToken } from "@/lib/crypto";
import { one } from "@/lib/db";
import { notFound } from "@/lib/errors";
import { cancelBooking, rescheduleBooking } from "@/lib/bookings/service";
import { rescheduleSchema } from "@/lib/validation";

async function resolve(token: string) {
  const id = verifyManageToken(token);
  if (!id) throw notFound("Booking not found");
  const row = await one<{ business_id: string }>("SELECT business_id FROM bookings WHERE id=$1", [id]);
  if (!row) throw notFound("Booking not found");
  return { bookingId: id, businessId: row.business_id };
}

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("reschedule") }).merge(rescheduleSchema),
]);

export const POST = handler(async (req: Request, ctx: RouteContext<"/api/manage/[token]">) => {
  await limitByIp(req, "manage", 20, 600);
  const { bookingId, businessId } = await resolve((await ctx.params).token);
  const body = actionSchema.parse(await req.json().catch(() => ({})));
  const actor = { type: "customer" as const, ip: ipOf(req) };
  if (body.action === "cancel") await cancelBooking({ businessId, bookingId, actor, reason: "Cancelled by the customer" });
  else await rescheduleBooking({ businessId, bookingId, actor, start: body.start, rental: body.rental, resourceId: body.resourceId });
  return json({ ok: true });
});
