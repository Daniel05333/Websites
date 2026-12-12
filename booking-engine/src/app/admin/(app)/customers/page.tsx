import Link from "next/link";
import { DateTime } from "luxon";
import { listCustomers } from "@/lib/data/admin";
import { Button, Empty, Input, PageHeader, Table } from "@/components/ui";
import { adminContext, param } from "../context";

export const metadata = { title: "Customers" };

export default async function CustomersPage(props: PageProps<"/admin/customers">) {
  const sp = await props.searchParams;
  const { member, business } = await adminContext();
  const search = param(sp, "q")?.trim().slice(0, 100) || undefined;
  const rows = await listCustomers(member, search);
  const fmt = (d: Date | null) => (d ? DateTime.fromJSDate(d, { zone: business.timezone }).setLocale(business.locale).toFormat("d LLL yyyy") : "—");
  return (
    <>
      <PageHeader title="Customers" description="Customers are created automatically from bookings and matched by email address." />
      <form className="mb-4 flex gap-2">
        <Input name="q" defaultValue={search} placeholder="Search name, email or phone" className="max-w-sm" />
        <Button type="submit" variant="secondary">Search</Button>
      </form>
      {rows.length === 0 ? <Empty title={search ? "No customers match your search" : "No customers yet"}>{search ? "Try another name, email or phone number." : "They appear here after the first booking."}</Empty> : (
        <Table head={["Name", "Contact", "Bookings", "Last visit", "Next booking"]}>
          {rows.map((c) => (
            <tr key={c.id} className="hover:bg-zinc-50/70">
              <td className="px-4 py-3"><Link href={`/admin/customers/${c.id}`} className="font-medium text-zinc-900 hover:underline">{c.first_name} {c.last_name}</Link></td>
              <td className="px-4 py-3"><div>{c.email}</div><div className="text-xs text-zinc-500">{c.phone}</div></td>
              <td className="px-4 py-3 tabular-nums">{c.bookings}</td>
              <td className="px-4 py-3">{fmt(c.last_visit)}</td>
              <td className="px-4 py-3">{fmt(c.next_visit)}</td>
            </tr>
          ))}
        </Table>
      )}
      {rows.length === 200 && <p className="mt-3 text-sm text-zinc-500">Showing the 200 most recent customers. Search to find others.</p>}
    </>
  );
}
