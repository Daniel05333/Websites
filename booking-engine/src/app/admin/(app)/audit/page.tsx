import { DateTime } from "luxon";
import { MANAGERS } from "@/lib/auth/session";
import { q } from "@/lib/db";
import { Empty, PageHeader, Table } from "@/components/ui";
import { adminContext } from "../context";

export const metadata = { title: "Audit log" };

export default async function AuditPage() {
  const { business } = await adminContext(MANAGERS);
  const rows = await q<{ id: string; action: string; entity: string; entity_id: string | null; data: Record<string, unknown>; ip: string | null; created_at: Date; user_name: string | null; user_email: string | null }>(
    `SELECT a.id::text, a.action, a.entity, a.entity_id, a.data, a.ip, a.created_at, u.name AS user_name, u.email::text AS user_email
       FROM audit_log a LEFT JOIN users u ON u.id = a.user_id
      WHERE a.business_id = $1 ORDER BY a.created_at DESC LIMIT 300`,
    [business.id],
  );
  return (
    <>
      <PageHeader title="Audit log" description="Who changed what. The latest 300 entries." />
      {rows.length === 0 ? <Empty title="Nothing logged yet" /> : (
        <Table head={["When", "Who", "Action", "Details"]}>
          {rows.map((r) => (
            <tr key={r.id} className="align-top">
              <td className="whitespace-nowrap px-4 py-3 text-zinc-600">{DateTime.fromJSDate(r.created_at, { zone: business.timezone }).toFormat("d LLL yyyy, HH:mm:ss")}</td>
              <td className="px-4 py-3">{r.user_name ?? <span className="text-zinc-500">Customer / system</span>}{r.user_email && <div className="text-xs text-zinc-500">{r.user_email}</div>}{r.ip && <div className="text-xs text-zinc-400">{r.ip}</div>}</td>
              <td className="px-4 py-3"><code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs">{r.action}</code></td>
              <td className="px-4 py-3"><pre className="max-w-xl overflow-x-auto whitespace-pre-wrap break-all text-xs text-zinc-600">{Object.keys(r.data ?? {}).length ? JSON.stringify(r.data, null, 1) : ""}</pre></td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
