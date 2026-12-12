import Link from "next/link";
import { MANAGERS } from "@/lib/auth/session";
import { getWeeklyHours, listBlocks, listExceptions } from "@/lib/data/manage";
import { listResources } from "@/lib/data/business";
import { Card, PageHeader } from "@/components/ui";
import { HoursEditor } from "@/components/admin/HoursEditor";
import { BlocksCard, ExceptionsCard } from "@/components/admin/ScheduleCards";
import { adminContext } from "../context";

export const metadata = { title: "Opening hours" };

export default async function SchedulePage() {
  const { business } = await adminContext(MANAGERS);
  const [hours, exceptions, blocks, resources] = await Promise.all([
    getWeeklyHours(business.id, null), listExceptions(business.id, null), listBlocks(business.id, "all"), listResources(business.id, { activeOnly: true }),
  ]);
  const custom = resources.filter((r) => r.custom_hours);
  return (
    <>
      <PageHeader title="Opening hours" description={`All times are in ${business.timezone}. Team members can only be booked inside these hours.`} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Weekly hours" description="Add several periods per day for breaks (e.g. 09:00–12:30 and 13:30–18:00).">
          <HoursEditor initial={hours} />
        </Card>
        <div className="space-y-6">
          <ExceptionsCard exceptions={exceptions} locale={business.locale} title="Holidays & special hours" />
          <BlocksCard blocks={blocks} zone={business.timezone} locale={business.locale} showResource />
          <Card title="Individual schedules">
            <p className="text-sm text-zinc-600">
              {custom.length ? <>Own working hours: {custom.map((r, i) => <span key={r.id}>{i > 0 && ", "}<Link className="font-medium text-zinc-900 hover:underline" href={`/admin/team/${r.id}`}>{r.name}</Link></span>)}.</> : "Everyone follows the business hours."}
              {" "}Set personal hours, vacations and days off per person on the <Link href="/admin/team" className="font-medium text-zinc-900 hover:underline">Team</Link> page.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
