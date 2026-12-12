import Link from "next/link";
import { DateTime } from "luxon";
import { MANAGERS } from "@/lib/auth/session";
import { q } from "@/lib/db";
import { EMAIL_TYPES, type EmailType } from "@/lib/email/templates";
import { retryEmailAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { Badge, Empty, PageHeader, Select, Button, Table } from "@/components/ui";
import { adminContext, param } from "../context";

export const metadata = { title: "Email log" };
const STATUSES = ["queued", "sending", "sent", "logged", "failed", "cancelled"];

export default async function EmailLogPage(props: PageProps<"/admin/emails">) {
  const sp = await props.searchParams;
  const { business } = await adminContext(MANAGERS);
  const status = STATUSES.includes(param(sp, "status") ?? "") ? param(sp, "status")! : null;
  const rows = await q<{ id: string; type: string; recipient: string; subject: string; status: string; attempts: number; last_error: string | null; created_at: Date; sent_at: Date | null; booking_id: string | null; reference: string | null; provider_message_id: string | null }>(
    `SELECT e.id, e.type, e.recipient::text, e.subject, e.status::text, e.attempts, e.last_error, e.created_at, e.sent_at, e.booking_id, b.reference, e.provider_message_id
       FROM email_notifications e LEFT JOIN bookings b ON b.id = e.booking_id
      WHERE e.business_id = $1 AND ($2::text IS NULL OR e.status::text = $2)
      ORDER BY e.created_at DESC LIMIT 200`,
    [business.id, status],
  );
  const fmt = (d: Date) => DateTime.fromJSDate(d, { zone: business.timezone }).toFormat("d LLL, HH:mm");
  return (
    <>
      <PageHeader title="Email log" description="Every email the system tried to send. “Sent” means the email provider accepted it." />
      <form className="mb-4 flex gap-2">
        <Select name="status" defaultValue={status ?? ""} className="max-w-48" aria-label="Status">
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Button type="submit" variant="secondary">Filter</Button>
      </form>
      {rows.length === 0 ? <Empty title="No emails yet" /> : (
        <Table head={["Created", "Email", "To", "Booking", "Status", ""]}>
          {rows.map((e) => (
            <tr key={e.id} className="align-top">
              <td className="whitespace-nowrap px-4 py-3 text-zinc-600">{fmt(e.created_at)}</td>
              <td className="px-4 py-3"><div className="font-medium">{e.subject}</div><div className="text-xs text-zinc-500">{EMAIL_TYPES[e.type as EmailType]?.label ?? e.type}</div></td>
              <td className="px-4 py-3">{e.recipient}</td>
              <td className="px-4 py-3">{e.booking_id && <Link className="font-mono text-xs hover:underline" href={`/admin/bookings/${e.booking_id}`}>{e.reference}</Link>}</td>
              <td className="px-4 py-3">
                <Badge status={e.status} />
                {e.sent_at && <div className="mt-1 text-xs text-zinc-500">{fmt(e.sent_at)}</div>}
                {e.last_error && <div className="mt-1 max-w-64 text-xs text-red-600">{e.last_error}</div>}
                {e.attempts > 1 && <div className="text-xs text-zinc-500">{e.attempts} attempts</div>}
              </td>
              <td className="px-4 py-3">
                {e.status === "failed" && (
                  <ActionForm action={retryEmailAction}>
                    <input type="hidden" name="id" value={e.id} />
                    <SubmitButton variant="secondary" size="sm">Retry</SubmitButton>
                  </ActionForm>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
