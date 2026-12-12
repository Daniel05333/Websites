import Link from "next/link";
import { notFound } from "next/navigation";
import { DateTime } from "luxon";
import { getBookingDetail } from "@/lib/data/admin";
import { resourcesForService } from "@/lib/data/business";
import { formatMoney } from "@/lib/pricing";
import { manageUrl } from "@/lib/email/outbox";
import { EMAIL_TYPES } from "@/lib/email/templates";
import { bookingAction, retryEmailAction } from "../../../actions";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { Badge, Card, Checkbox, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { adminContext } from "../../context";

export const metadata = { title: "Booking" };

export default async function BookingDetail(props: PageProps<"/admin/bookings/[id]">) {
  const { id } = await props.params;
  const sp = await props.searchParams;
  const { member, business } = await adminContext();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const detail = await getBookingDetail(member, id);
  if (!detail) notFound();
  const { booking: b, events, emails, payments } = detail;
  const zone = business.timezone;
  const dt = (d: Date) => DateTime.fromJSDate(d, { zone });
  const money = (c: number) => formatMoney(c, b.currency, business.locale);
  const manager = member.role !== "staff";
  const active = b.status === "confirmed" || b.status === "pending";
  const past = b.ends_at.getTime() < Date.now();
  const candidates = manager ? await resourcesForService(business.id, b.service_id) : [];

  return (
    <>
      <div className="mb-2 text-sm"><Link href="/admin/bookings" className="text-zinc-500 hover:text-zinc-900">← Bookings</Link></div>
      <PageHeader
        title={`${b.customer_name} · ${b.service_name}`}
        description={<span className="flex flex-wrap items-center gap-2"><span className="font-mono">{b.reference}</span><Badge status={b.status} /><Badge status={b.payment_status} />{b.source === "admin" && <span className="text-xs text-zinc-400">created in dashboard</span>}</span>}
      />
      {sp.created && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200">Booking created.</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card title="Details">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <Item k="Date">{dt(b.starts_at).toFormat("cccc d LLLL yyyy")}</Item>
              <Item k="Time">{dt(b.starts_at).toFormat("HH:mm")} – {b.service_kind === "rental" ? dt(b.ends_at).toFormat("d LLL HH:mm") : dt(b.ends_at).toFormat("HH:mm")}</Item>
              <Item k={b.service_kind === "rental" ? "Unit" : "With"}><span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: b.resource_color }} />{b.resource_name}</Item>
              <Item k="Duration">{b.rental_units ? `${b.rental_units} unit(s)` : `${Math.round((+b.ends_at - +b.starts_at) / 60000)} min`}</Item>
              <Item k="Price">{money(b.price_cents)}</Item>
              <Item k="Paid">{money(b.amount_paid_cents)}{b.amount_due_now_cents > 0 && ` of ${money(b.amount_due_now_cents)} due online`}</Item>
              {b.hold_expires_at && b.status === "pending" && <Item k="Payment hold until">{dt(b.hold_expires_at).toFormat("d LLL HH:mm")}</Item>}
              {b.cancel_reason && <Item k="Reason">{b.cancel_reason}</Item>}
            </dl>
            {b.notes && <div className="mt-4 rounded-lg bg-zinc-50 px-3 py-2 text-sm"><span className="font-medium">Customer notes: </span>{b.notes}</div>}
          </Card>

          <Card title="Customer" actions={<Link href={`/admin/customers/${b.customer_id}`} className="text-sm font-medium text-zinc-600 hover:text-zinc-900">History →</Link>}>
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <Item k="Name">{b.customer_name}</Item>
              <Item k="Email"><a href={`mailto:${b.customer_email}`} className="hover:underline">{b.customer_email}</a></Item>
              <Item k="Phone">{b.customer_phone ? <a href={`tel:${b.customer_phone}`} className="hover:underline">{b.customer_phone}</a> : "—"}</Item>
            </dl>
            {manager && active && <p className="mt-4 break-all text-xs text-zinc-500">Customer self-service link: {manageUrl(b.id)}</p>}
          </Card>

          <Card title="Internal notes" description="Only visible to your team.">
            <ActionForm action={bookingAction}>
              <input type="hidden" name="bookingId" value={b.id} />
              <input type="hidden" name="op" value="notes" />
              <Textarea name="internalNotes" rows={3} defaultValue={b.internal_notes} maxLength={2000} />
              <div className="mt-3"><SubmitButton variant="secondary" size="sm">Save notes</SubmitButton></div>
            </ActionForm>
          </Card>

          <Card title="Emails" description="Exactly what the email provider reported.">
            {emails.length === 0 ? <p className="text-sm text-zinc-500">No emails for this booking.</p> : (
              <ul className="divide-y divide-zinc-100 text-sm">
                {emails.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                    <Badge status={e.status} />
                    <span className="font-medium">{EMAIL_TYPES[e.type as keyof typeof EMAIL_TYPES]?.label ?? e.type}</span>
                    <span className="text-zinc-500">→ {e.recipient}</span>
                    <span className="ml-auto text-xs text-zinc-400">{e.sent_at ? `sent ${dt(e.sent_at).toFormat("d LLL HH:mm")}` : e.status === "queued" ? `scheduled ${dt(e.send_after).toFormat("d LLL HH:mm")}` : ""}</span>
                    {e.last_error && <span className="w-full text-xs text-red-600">{e.last_error}</span>}
                    {manager && e.status === "failed" && (
                      <ActionForm action={retryEmailAction} className="w-full">
                        <input type="hidden" name="id" value={e.id} />
                        <SubmitButton variant="ghost" size="sm">Retry</SubmitButton>
                      </ActionForm>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {payments.length > 0 && (
            <Card title="Payments">
              <ul className="divide-y divide-zinc-100 text-sm">
                {payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5">
                    <Badge status={p.status} />
                    <span className="capitalize">{p.provider} · {p.kind}</span>
                    <span className="tabular-nums">{money(p.amount_cents)}</span>
                    <span className="ml-auto text-xs text-zinc-400">{p.verified_at ? `verified ${dt(p.verified_at).toFormat("d LLL HH:mm")}` : "not yet verified by provider"}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="History">
            <ol className="relative space-y-4 border-l border-zinc-200 pl-5 text-sm">
              {events.map((e) => (
                <li key={e.id}>
                  <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full border-2 border-white bg-zinc-400" />
                  <div className="font-medium capitalize">{e.type.replaceAll("_", " ")}</div>
                  <div className="text-xs text-zinc-500">{dt(e.created_at).toFormat("d LLL yyyy, HH:mm")} · {e.user_name ?? e.actor}</div>
                  {typeof e.data?.reason === "string" && e.data.reason && <div className="text-xs text-zinc-600">“{e.data.reason}”</div>}
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          {active && (
            <Card title="Actions">
              <div className="space-y-4">
                {manager && b.status === "pending" && b.payment_status !== "awaiting_payment" && (
                  <div className="flex gap-2">
                    <ActionForm action={bookingAction}><input type="hidden" name="bookingId" value={b.id} /><input type="hidden" name="op" value="confirm" /><SubmitButton>Confirm</SubmitButton></ActionForm>
                    <ActionForm action={bookingAction} confirm="Decline this booking request?"><input type="hidden" name="bookingId" value={b.id} /><input type="hidden" name="op" value="reject" /><SubmitButton variant="danger">Decline</SubmitButton></ActionForm>
                  </div>
                )}
                {b.status === "confirmed" && (
                  <div className="flex flex-wrap gap-2">
                    <ActionForm action={bookingAction}><input type="hidden" name="bookingId" value={b.id} /><input type="hidden" name="op" value="complete" /><SubmitButton variant="secondary" size="sm">Mark completed</SubmitButton></ActionForm>
                    {past && <ActionForm action={bookingAction}><input type="hidden" name="bookingId" value={b.id} /><input type="hidden" name="op" value="no_show" /><SubmitButton variant="secondary" size="sm">No-show</SubmitButton></ActionForm>}
                  </div>
                )}
                {manager && ["pay_at_location", "deposit_paid"].includes(b.payment_status) && (
                  <ActionForm action={bookingAction} confirm="Register that the customer paid in full at the location?">
                    <input type="hidden" name="bookingId" value={b.id} /><input type="hidden" name="op" value="paid" />
                    <SubmitButton variant="secondary" size="sm">Register payment at location</SubmitButton>
                  </ActionForm>
                )}
              </div>
            </Card>
          )}

          {manager && active && (
            <Card title="Reschedule">
              <ActionForm action={bookingAction} className="space-y-3">
                <input type="hidden" name="bookingId" value={b.id} />
                <input type="hidden" name="op" value="reschedule" />
                {b.service_rental_unit === "day" ? (
                  <>
                    <input type="hidden" name="kind" value="rental-day" />
                    <Field label="Pickup date"><Input type="date" name="pickupDate" required defaultValue={dt(b.starts_at).toISODate()!} /></Field>
                    <Field label="Return date"><Input type="date" name="returnDate" required defaultValue={dt(b.ends_at).toISODate()!} /></Field>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {b.service_rental_unit === "hour" && (
                      <>
                        <input type="hidden" name="kind" value="rental-hour" />
                        <input type="hidden" name="hours" value={b.rental_units ?? 1} />
                      </>
                    )}
                    <Field label="Date"><Input type="date" name="date" required defaultValue={dt(b.starts_at).toISODate()!} /></Field>
                    <Field label="Time"><Input type="time" name="time" required step={300} defaultValue={dt(b.starts_at).toFormat("HH:mm")} /></Field>
                  </div>
                )}
                <Field label={b.service_kind === "rental" ? "Unit" : "With"}>
                  <Select name="resourceId" defaultValue={b.resource_id}>
                    {candidates.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </Select>
                </Field>
                <Checkbox name="override" label="Ignore opening hours & notice" hint="Double bookings are always prevented." />
                <Checkbox name="notify" defaultChecked label="Email the customer" />
                <SubmitButton variant="secondary">Move booking</SubmitButton>
              </ActionForm>
            </Card>
          )}

          {manager && active && (
            <Card title="Cancel booking">
              <ActionForm action={bookingAction} confirm="Cancel this booking?" className="space-y-3">
                <input type="hidden" name="bookingId" value={b.id} />
                <input type="hidden" name="op" value="cancel" />
                <Field label="Reason (shared with the customer)"><Input name="reason" maxLength={500} /></Field>
                <Checkbox name="notify" defaultChecked label="Email the customer" />
                <SubmitButton variant="danger">Cancel booking</SubmitButton>
              </ActionForm>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function Item({ k, children }: { k: string; children: React.ReactNode }) {
  return <div><dt className="text-xs font-medium uppercase tracking-wide text-zinc-400">{k}</dt><dd className="mt-0.5 text-zinc-900">{children}</dd></div>;
}
