import { z } from "zod";
import { handler, json, limitByIp } from "@/lib/api";
import { publicSlots, requirePublicBusiness } from "@/lib/public";
import { isoDate, uuid } from "@/lib/validation";

const schema = z.object({ service: uuid, resource: uuid.nullish(), date: isoDate, hours: z.coerce.number().int().min(1).max(336).optional() });

export const GET = handler(async (req: Request, ctx: RouteContext<"/api/public/[slug]/slots">) => {
  await limitByIp(req, "public:availability", 240, 60);
  const p = schema.parse(Object.fromEntries(new URL(req.url).searchParams));
  const business = await requirePublicBusiness((await ctx.params).slug);
  return json({ slots: await publicSlots(business, p.service, p.resource ?? null, p.date, p.hours) });
});
