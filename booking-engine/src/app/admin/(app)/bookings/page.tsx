import Link from "next/link";
import { DateTime } from "luxon";
import { listBookings } from "@/lib/data/admin";
import { listResources, listServices } from "@/lib/data/business";
import { formatMoney } from "@/lib/pricing";
import { Badge, Button, Empty, Input, LinkButton, PageHeader, Select, Table } from "@/components/ui";
import { adminContext, param } from "../context";

export const metadata = { title: "Bookings" };
const STATUSES = ["confirmed", "pending", "completed", "cancelled", "no_show", "rejected", "expired"];
const PAGE = 50;

export default async function BookingsPage(props: PageProps<"/admin/bookings">) {
  const sp = await props.searchParams;
  const { member, business } = await adminContext();
  const page = Math.max(1, Number(param(sp, "page") ?? 1));
  const filters = {
    q: param(sp, "q")?.slice(0, 100),
    from: param(sp, "from")?.match(/^\d{4}-\d{2}-\d{2}$/) ? param(sp, "from") : undefined,
    to: param(sp, "to")?.match(/^\d{4}-\d{2}-\d{2}$/) ? param(sp, "to") : undefined,
    resourceId: param(sp, "resource")?.match(/^[0-9a-f-]{36}$/) ? param(sp, "resource") : undefined,
    serviceId: param(sp, "service")?.match(/^[0-9a-f-]{36}$/) ? param(sp, "service") : undefined,
    status: STATUSES.includes(param(sp, "status") ?? "") ? param(sp, "status") : undefined,
  };
  const [{ rows, total }, resources, services] = await Promise.all([
    listBookings(member, business, { ...filters, limit: PAGE, offset: (page - 1) * PAGE }),
    listResources(business.id),
    listServices(business.id),
  ]);
  const zone = business.timezone;
  const qs = (p: number) => `?${new URLSearchParams({ ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v) as [string, string][]), page: String(p) })}`;

  return (
    <>
      <PageHeader title="Bookings" description={`${total} booking${total === 1 ? "" : "s"}`} actions={member.role !== "staff" && <LinkButton href="/admin/bookings/new">New booking</LinkButton>} />
      <form className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-white p-3 shadow-sm ring-1 ring-zinc-200 md:grid-cols-7">
        <Input name="q" defaultValue={filters.q} placeholder="Name, email, phone or reference" className="col-span-2" />
        <Input name="from" type="date" defaultValue={filters.from} aria-label="From date" />
        <Input name="to" type="date" defaultValue={filters.to} aria-label="To date" />
        {member.role !== "staff" ? (
          <Select name="resource" defaultValue={filters.resourceId ?? ""} aria-label="Employee or resource">
            <option value="">All team & resources</option>
            {resources.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </Select>
        ) : <span className="hidden md:block" />}
        <Select name="service" defaultValue={filters.serviceId ?? ""} aria-label="Service">
          <option value="">All services</option>
          {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
        <div className="flex gap-2">
          <Select name="status" defaultValue={filters.status ?? ""} aria-label="Status">
            <option value="">Any status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", "-")}</option>)}
          </Select>
          <Button type="submit" variant="secondary">Filter</Button>
        </div>
      </form>

      {rows.length === 0 ? <Empty title="No bookings found">Try different filters.</Empty> : (
        <Table head={["When", "Customer", "Service", "With", "Status", "Payment", "Price", "Ref"]}>
          {rows.map((b) => {
            const start = DateTime.fromJSDate(b.starts_at, { zone });
            return (
              <tr key={b.id} className="hover:bg-zinc-50/70">
                <td className="whitespace-nowrap px-4 py-3">
                  <Link href={`/admin/bookings/${b.id}`} className="font-medium text-zinc-900 hover:underline">{start.toFormat("ccc d LLL")}</Link>
                  <div className="text-xs tabular-nums text-zinc-500">{start.toFormat("HH:mm")}{b.service_kind === "rental" ? ` → ${DateTime.fromJSDate(b.ends_at, { zone }).toFormat("d LLL HH:mm")}` : ""}</div>
                </td>
                <td className="px-4 py-3"><div className="font-medium">{b.customer_name}</div><div className="text-xs text-zinc-500">{b.customer_email}</div></td>
                <td className="px-4 py-3">{b.service_name}</td>
                <td className="whitespace-nowrap px-4 py-3"><span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: b.resource_color }} />{b.resource_name}</td>
                <td className="px-4 py-3"><Badge status={b.status} /></td>
                <td className="px-4 py-3"><Badge status={b.payment_status} /></td>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums">{formatMoney(b.price_cents, b.currency, business.locale)}</td>
                <td className="px-4 py-3 font-mono text-xs text-zinc-500">{b.reference}</td>
              </tr>
            );
          })}
        </Table>
      )}
      {total > PAGE && (
        <div className="mt-4 flex justify-between text-sm">
          {page > 1 ? <Link href={qs(page - 1)} className="font-medium text-zinc-700">← Previous</Link> : <span />}
          <span className="text-zinc-500">Page {page} of {Math.ceil(total / PAGE)}</span>
          {page * PAGE < total ? <Link href={qs(page + 1)} className="font-medium text-zinc-700">Next →</Link> : <span />}
        </div>
      )}
    </>
  );
}
