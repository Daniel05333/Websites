import { z } from "zod";
import { handler, json, limitByIp } from "@/lib/api";
import { publicRentalQuote, requirePublicBusiness } from "@/lib/public";
import { hhmm, isoDate, uuid } from "@/lib/validation";

const schema = z.object({
  service: uuid,
  resource: uuid.nullish(),
  pickupDate: isoDate.optional(),
  returnDate: isoDate.optional(),
  date: isoDate.optional(),
  startTime: hhmm.optional(),
  hours: z.coerce.number().int().min(1).max(336).optional(),
});

export const GET = handler(async (req: Request, ctx: RouteContext<"/api/public/[slug]/rental-quote">) => {
  await limitByIp(req, "public:availability", 240, 60);
  const p = schema.parse(Object.fromEntries(new URL(req.url).searchParams));
  const business = await requirePublicBusiness((await ctx.params).slug);
  const { service, resource, ...rental } = p;
  return json(await publicRentalQuote(business, service, resource ?? null, rental));
});
