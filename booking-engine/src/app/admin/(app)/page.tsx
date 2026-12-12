import Link from "next/link";
import { DateTime } from "luxon";
import { bookingsInRange, dashboardStats, listBookings } from "@/lib/data/admin";
import { formatMoney } from "@/lib/pricing";
import { Badge, Card, Empty, LinkButton, PageHeader, Stat } from "@/components/ui";
import { adminContext } from "./context";

export const metadata = { title: "Overview" };

export default async function Overview() {
  const { member, business } = await adminContext();
  const zone = business.timezone;
  const now = DateTime.now().setZone(zone);
  const money = (c: number) => formatMoney(c, business.currency, business.locale);
  const [stats, today, pending, upcoming] = await Promise.all([
    dashboardStats(member, business),
    bookingsInRange(member, now.startOf("day").toJSDate(), now.endOf("day").toJSDate()),
    listBookings(member, business, { status: "pending", from: now.toISODate()!, limit: 10 }),
    listBookings(member, business, { from: now.plus({ days: 1 }).toISODate()!, to: now.plus({ days: 7 }).toISODate()!, limit: 8 }),
  ]);
  const approvals = pending.rows.filter((b) => b.payment_status !== "awaiting_payment");
  const t = (d: Date) => DateTime.fromJSDate(d, { zone }).toFormat("HH:mm");

  return (
    <>
      <PageHeader title={`Good ${now.hour < 12 ? "morning" : now.hour < 18 ? "afternoon" : "evening"}, ${member.name.split(" ")[0]}`}
        description={now.setLocale("en-GB").toFormat("cccc d LLLL yyyy")}
        actions={member.role !== "staff" && <LinkButton href="/admin/bookings/new">New booking</LinkButton>} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Today" value={stats.today} hint="bookings" />
        <Stat label="Upcoming" value={stats.upcoming} hint="confirmed & pending" />
        <Stat label="Revenue this month" value={money(stats.revenue_month)} hint={`${money(stats.revenue_expected)} booked ahead`} />
        <Stat label="Needs attention" value={stats.pending} hint={`${stats.cancelled_month} cancelled this month · ${stats.total} total`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card title="Today's schedule" actions={<Link href="/admin/calendar?view=day" className="text-sm font-medium text-zinc-600 hover:text-zinc-900">Open calendar →</Link>}>
          {today.length === 0 ? (
            <Empty title="No bookings today">Enjoy the quiet — or share your booking link.</Empty>
          ) : (
            <ul className="-my-2 divide-y divide-zinc-100">
              {today.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/bookings/${b.id}`} className="flex items-center gap-4 py-3 hover:bg-zinc-50/50">
                    <div className="w-24 shrink-0 text-sm font-semibold tabular-nums text-zinc-900">{t(b.starts_at)}–{t(b.ends_at)}</div>
                    <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: b.resource_color }} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-zinc-900">{b.customer_name}</div>
                      <div className="truncate text-xs text-zinc-500">{b.service_name} · {b.resource_name}</div>
                    </div>
                    <Badge status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          {approvals.length > 0 && (
            <Card title="Awaiting your approval">
              <ul className="-my-1 space-y-2">
                {approvals.map((b) => (
                  <li key={b.id}>
                    <Link href={`/admin/bookings/${b.id}`} className="block rounded-lg px-2 py-1.5 hover:bg-zinc-50">
                      <div className="text-sm font-medium">{b.customer_name}</div>
                      <div className="text-xs text-zinc-500">{b.service_name} · {DateTime.fromJSDate(b.starts_at, { zone }).toFormat("ccc d LLL, HH:mm")}</div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {member.role !== "staff" && (
            <Card title="Available today">
              {stats.availableEmployees.length === 0 ? <p className="text-sm text-zinc-500">No team members available today.</p> : (
                <ul className="space-y-2.5">
                  {stats.availableEmployees.map((e) => (
                    <li key={e.id} className="flex items-center gap-3 text-sm">
                      <span className="grid size-7 place-items-center rounded-full text-xs font-semibold text-white" style={{ background: e.color }}>{e.name.slice(0, 1)}</span>
                      <span className="flex-1 font-medium">{e.name}</span>
                      <span className="text-xs text-zinc-500">{e.booked_today} booked</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
          <Card title="Next 7 days">
            {upcoming.rows.length === 0 ? <p className="text-sm text-zinc-500">Nothing booked yet.</p> : (
              <ul className="-my-1 space-y-1">
                {upcoming.rows.map((b) => (
                  <li key={b.id}>
                    <Link href={`/admin/bookings/${b.id}`} className="flex justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-zinc-50">
                      <span className="truncate">{b.customer_name}</span>
                      <span className="shrink-0 tabular-nums text-zinc-500">{DateTime.fromJSDate(b.starts_at, { zone }).toFormat("ccc HH:mm")}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
