import { handler, json, limitByIp } from "@/lib/api";
import { publicConfig, requirePublicBusiness } from "@/lib/public";

export const GET = handler(async (req: Request, ctx: RouteContext<"/api/public/[slug]/config">) => {
  await limitByIp(req, "public:config", 120, 60);
  const business = await requirePublicBusiness((await ctx.params).slug);
  return json(await publicConfig(business));
});
