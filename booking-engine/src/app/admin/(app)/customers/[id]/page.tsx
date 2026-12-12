import Link from "next/link";
import { notFound } from "next/navigation";
import { DateTime } from "luxon";
import { getCustomer, listBookings } from "@/lib/data/admin";
import { formatMoney } from "@/lib/pricing";
import { Badge, Card, Empty, LinkButton, PageHeader, Stat, Table } from "@/components/ui";
import { adminContext } from "../../context";

export const metadata = { title: "Customer" };

export default async function CustomerPage(props: PageProps<"/admin/customers/[id]">) {
  const { id } = await props.params;
  const { member, business } = await adminContext();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const customer = await getCustomer(member, id);
  if (!customer) notFound();
  const { rows } = await listBookings(member, business, { customerId: id, limit: 200 });
  const zone = business.timezone;
  const spent = rows.filter((b) => b.status === "completed" || b.status === "confirmed").reduce((n, b) => n + b.price_cents, 0);
  const upcoming = rows.filter((b) => b.starts_at.getTime() > Date.now() && (b.status === "confirmed" || b.status === "pending")).length;
  const noShows = rows.filter((b) => b.status === "no_show").length;

  return (
    <>
      <div className="mb-2 text-sm"><Link href="/admin/customers" className="text-zinc-500 hover:text-zinc-900">← Customers</Link></div>
      <PageHeader title={`${customer.first_name} ${customer.last_name}`}
        description={<>Customer since {DateTime.fromJSDate(customer.created_at, { zone }).setLocale(business.locale).toFormat("d LLLL yyyy")}</>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <Stat label="Bookings" value={rows.length} />
        <Stat label="Upcoming" value={upcoming} />
        <Stat label="No-shows" value={noShows} />
        <Stat label="Booked value" value={formatMoney(spent, business.currency, business.locale)} hint="Confirmed and completed" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Contact">
          <dl className="space-y-3 text-sm">
            <div><dt className="text-zinc-500">Email</dt><dd><a className="font-medium text-zinc-900 hover:underline" href={`mailto:${customer.email}`}>{customer.email}</a></dd></div>
            <div><dt className="text-zinc-500">Phone</dt><dd>{customer.phone ? <a className="font-medium text-zinc-900 hover:underline" href={`tel:${customer.phone}`}>{customer.phone}</a> : "—"}</dd></div>
          </dl>
          {member.role !== "staff" && <div className="mt-4"><LinkButton href="/admin/bookings/new" variant="secondary" size="sm">New booking</LinkButton></div>}
        </Card>
        <div className="lg:col-span-2">
          {rows.length === 0 ? <Empty title="No bookings" /> : (
            <Table head={["When", "Service", "With", "Status", "Price"]}>
              {rows.map((b) => (
                <tr key={b.id} className="hover:bg-zinc-50/70">
                  <td className="whitespace-nowrap px-4 py-3"><Link href={`/admin/bookings/${b.id}`} className="font-medium hover:underline">{DateTime.fromJSDate(b.starts_at, { zone }).setLocale(business.locale).toFormat("d LLL yyyy, HH:mm")}</Link></td>
                  <td className="px-4 py-3">{b.service_name}</td>
                  <td className="px-4 py-3">{b.resource_name}</td>
                  <td className="px-4 py-3"><Badge status={b.status} /></td>
                  <td className="px-4 py-3 tabular-nums">{formatMoney(b.price_cents, b.currency, business.locale)}</td>
                </tr>
              ))}
            </Table>
          )}
        </div>
      </div>
    </>
  );
}
