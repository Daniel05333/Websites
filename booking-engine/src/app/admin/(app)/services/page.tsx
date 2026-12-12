import Link from "next/link";
import { listServices, serviceResourceMap } from "@/lib/data/business";
import { MANAGERS } from "@/lib/auth/session";
import { formatMoney } from "@/lib/pricing";
import { Badge, Empty, LinkButton, PageHeader, Table } from "@/components/ui";
import { adminContext } from "../context";

export const metadata = { title: "Services" };

export default async function ServicesPage() {
  const { business } = await adminContext(MANAGERS);
  const [services, map] = await Promise.all([listServices(business.id), serviceResourceMap(business.id)]);
  const money = (c: number | null) => (c == null ? null : formatMoney(c, business.currency, business.locale));
  return (
    <>
      <PageHeader title="Services" description="What customers can book: appointments with a fixed duration, or rentals priced per hour or day."
        actions={<LinkButton href="/admin/services/new">Add service</LinkButton>} />
      {services.length === 0 ? <Empty title="No services yet">Add your first service to start taking bookings.</Empty> : (
        <Table head={["Service", "Type", "Duration / unit", "Price", "Assigned", "Status"]}>
          {services.map((s) => (
            <tr key={s.id} className="hover:bg-zinc-50/70">
              <td className="px-4 py-3">
                <Link href={`/admin/services/${s.id}`} className="font-medium text-zinc-900 hover:underline">{s.name}</Link>
                {s.category && <div className="text-xs text-zinc-500">{s.category}</div>}
              </td>
              <td className="px-4 py-3 capitalize">{s.kind}</td>
              <td className="px-4 py-3">{s.kind === "appointment" ? `${s.duration_minutes} min` : `Per ${s.rental_unit}`}</td>
              <td className="px-4 py-3 tabular-nums">
                {s.kind === "appointment" ? money(s.price_cents)
                  : s.rental_unit === "hour" ? `${money(s.price_per_hour_cents)} / hour`
                  : `${money(s.price_per_day_cents)} / day${s.price_per_week_cents ? ` · ${money(s.price_per_week_cents)} / week` : ""}`}
              </td>
              <td className="px-4 py-3">{map.filter((m) => m.service_id === s.id).length}</td>
              <td className="px-4 py-3"><Badge status={s.active ? "confirmed" : "cancelled"}>{s.active ? "Active" : "Hidden"}</Badge></td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
