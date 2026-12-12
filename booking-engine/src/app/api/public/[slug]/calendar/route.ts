import { z } from "zod";
import { handler, json, limitByIp } from "@/lib/api";
import { publicCalendar, requirePublicBusiness } from "@/lib/public";
import { isoDate, uuid } from "@/lib/validation";

const schema = z.object({ service: uuid, resource: uuid.nullish(), from: isoDate, to: isoDate });

export const GET = handler(async (req: Request, ctx: RouteContext<"/api/public/[slug]/calendar">) => {
  await limitByIp(req, "public:availability", 240, 60);
  const p = schema.parse(Object.fromEntries(new URL(req.url).searchParams));
  const business = await requirePublicBusiness((await ctx.params).slug);
  return json({ days: await publicCalendar(business, p.service, p.resource ?? null, p.from, p.to) });
});
