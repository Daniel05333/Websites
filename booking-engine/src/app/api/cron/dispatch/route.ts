// Scheduled job: sends due emails (incl. reminders) and releases expired payment holds.
// Call every 5 minutes with "Authorization: Bearer $CRON_SECRET" (Vercel Cron does this).
import { timingSafeEqual } from "node:crypto";
import { handler, json } from "@/lib/api";
import { env } from "@/lib/env";
import { q, tx } from "@/lib/db";
import { dispatchDueEmails } from "@/lib/email/outbox";
import { expireStaleHolds, lockBusiness } from "@/lib/bookings/service";

function authorized(req: Request) {
  const secret = env().CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function run(req: Request) {
  if (!authorized(req)) return json({ error: "unauthorized" }, { status: 401 });
  const holders = await q<{ business_id: string }>(
    "SELECT DISTINCT business_id FROM bookings WHERE status='pending' AND hold_expires_at < now()",
  );
  let expired = 0;
  for (const h of holders)
    expired += await tx(async (c) => {
      await lockBusiness(c, h.business_id);
      return expireStaleHolds(c, h.business_id);
    });
  const emails = await dispatchDueEmails({ limit: 200 });
  return json({ expired, emails });
}

export const GET = handler(run);
export const POST = handler(run);
