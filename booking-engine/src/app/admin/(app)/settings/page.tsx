import Link from "next/link";
import { MANAGERS } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { configuredSecrets } from "@/lib/payments/service";
import { listMembers } from "@/lib/data/manage";
import { listResources } from "@/lib/data/business";
import {
  inviteMemberAction, removeMemberAction, saveBookingRulesAction, saveNotificationsAction, savePaymentsAction, saveProfileAction,
} from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { Badge, Card, Checkbox, Field, Input, PageHeader, Select, Textarea, cx } from "@/components/ui";
import { adminContext, param } from "../context";
import { PaymentModeFields } from "./PaymentModeFields";

export const metadata = { title: "Settings" };

const TABS = [
  ["general", "Business & branding"],
  ["booking", "Booking rules"],
  ["notifications", "Notifications"],
  ["payments", "Payments"],
  ["users", "Users"],
] as const;
type Tab = (typeof TABS)[number][0];

export default async function SettingsPage(props: PageProps<"/admin/settings">) {
  const sp = await props.searchParams;
  const ctx = await adminContext(MANAGERS);
  const tab: Tab = TABS.find(([k]) => k === param(sp, "tab"))?.[0] ?? "general";
  return (
    <>
      <PageHeader title="Settings" actions={<Link href="/admin/settings/emails" className="text-sm font-medium text-zinc-700 hover:text-zinc-950">Email templates →</Link>} />
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-zinc-200">
        {TABS.map(([k, label]) => (
          <Link key={k} href={`/admin/settings?tab=${k}`} className={cx("-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium", k === tab ? "border-zinc-900 text-zinc-900" : "border-transparent text-zinc-500 hover:text-zinc-800")}>{label}</Link>
        ))}
      </div>
      {tab === "general" && <General {...ctx} />}
      {tab === "booking" && <BookingRules {...ctx} />}
      {tab === "notifications" && <Notifications {...ctx} />}
      {tab === "payments" && <Payments {...ctx} />}
      {tab === "users" && <Users {...ctx} />}
    </>
  );
}

type Ctx = Awaited<ReturnType<typeof adminContext>>;

function General({ business }: Ctx) {
  const b = business.branding ?? {};
  const zones = Intl.supportedValuesOf("timeZone");
  return (
    <ActionForm action={saveProfileAction} className="grid gap-6 lg:grid-cols-2">
      <Card title="Business">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" className="sm:col-span-2"><Input name="name" required maxLength={200} defaultValue={business.name} /></Field>
          <Field label="Public email"><Input name="email" type="email" defaultValue={business.email ?? ""} /></Field>
          <Field label="Phone"><Input name="phone" defaultValue={business.phone ?? ""} /></Field>
          <Field label="Address" className="sm:col-span-2"><Input name="address" defaultValue={business.address ?? ""} /></Field>
          <Field label="Time zone">
            <Select name="timezone" defaultValue={business.timezone}>{zones.map((z) => <option key={z}>{z}</option>)}</Select>
          </Field>
          <Field label="Currency"><Input name="currency" maxLength={3} defaultValue={business.currency} /></Field>
          <Field label="Language (booking page & emails)">
            <Select name="locale" defaultValue={business.locale}><option value="en-GB">English</option><option value="nl-NL">Nederlands</option></Select>
          </Field>
          <Field label="Booking page"><a href={`/b/${business.slug}`} target="_blank" className="block py-2 text-sm font-medium text-zinc-900 hover:underline">/b/{business.slug} ↗</a></Field>
        </div>
      </Card>
      <Card title="Branding" description="Applied to the booking page, widget and emails.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Logo URL" hint="https only" className="sm:col-span-2"><Input name="logo_url" type="url" defaultValue={business.logo_url ?? ""} placeholder="https://…" /></Field>
          <Field label="Primary colour"><Input name="primaryColor" type="color" defaultValue={b.primaryColor ?? "#18181b"} className="h-10 p-1" /></Field>
          <Field label="Accent colour"><Input name="secondaryColor" type="color" defaultValue={b.secondaryColor ?? "#f4f4f5"} className="h-10 p-1" /></Field>
          <Field label="Corner radius (px)"><Input name="radius" type="number" min={0} max={28} defaultValue={b.radius ?? 12} /></Field>
          <Field label="Button style">
            <Select name="buttonStyle" defaultValue={b.buttonStyle ?? "solid"}><option value="solid">Solid</option><option value="outline">Outline</option><option value="pill">Pill</option></Select>
          </Field>
          <Field label="Font family" hint="e.g. Inter, system-ui"><Input name="font" defaultValue={b.font ?? ""} /></Field>
          <Field label="Google Fonts CSS URL" hint="Optional"><Input name="fontUrl" type="url" defaultValue={b.fontUrl ?? ""} placeholder="https://fonts.googleapis.com/css2?family=…" /></Field>
        </div>
      </Card>
      <div className="lg:col-span-2"><SubmitButton>Save</SubmitButton></div>
    </ActionForm>
  );
}

function BookingRules({ settings: s }: Ctx) {
  return (
    <ActionForm action={saveBookingRulesAction} className="grid gap-6 lg:grid-cols-2">
      <Card title="Availability">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Time slot interval (min)" hint="How often start times are offered."><Input name="slot_interval_minutes" type="number" min={5} max={240} step={5} defaultValue={s.slot_interval_minutes} /></Field>
          <Field label="Minimum notice (min)" hint="e.g. 120 = no bookings within 2 hours."><Input name="min_notice_minutes" type="number" min={0} defaultValue={s.min_notice_minutes} /></Field>
          <Field label="Book up to (days ahead)"><Input name="max_advance_days" type="number" min={1} max={730} defaultValue={s.max_advance_days} /></Field>
          <Field label="Max. simultaneous bookings" hint="Across the whole business. Empty = limited by team size only."><Input name="max_simultaneous" type="number" min={1} defaultValue={s.max_simultaneous ?? ""} /></Field>
        </div>
        <div className="mt-4"><Checkbox name="require_approval" defaultChecked={s.require_approval} label="Approve bookings manually" hint="New online bookings stay pending (the slot is held) until you confirm them." /></div>
      </Card>
      <Card title="Cancellation">
        <div className="space-y-4">
          <Checkbox name="allow_customer_cancel" defaultChecked={s.allow_customer_cancel} label="Customers can cancel or reschedule online" hint="Via the link in their confirmation email." />
          <Field label="Up to (hours before)"><Input name="cancel_cutoff_hours" type="number" min={0} defaultValue={s.cancel_cutoff_hours} /></Field>
          <Field label="Cancellation policy" hint="Shown on the booking page and in emails."><Textarea name="cancellation_policy" rows={3} maxLength={2000} defaultValue={s.cancellation_policy} /></Field>
        </div>
      </Card>
      <div className="lg:col-span-2"><SubmitButton>Save</SubmitButton></div>
    </ActionForm>
  );
}

function Notifications({ settings: s, business }: Ctx) {
  const e = env();
  const provider = e.EMAIL_PROVIDER === "log" ? "log" : e.RESEND_API_KEY && e.EMAIL_FROM ? "resend" : "none";
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <ActionForm action={saveNotificationsAction} className="space-y-6 lg:col-span-2">
        <Card title="Who gets emailed">
          <div className="space-y-4">
            <Checkbox name="send_customer_confirmation" defaultChecked={s.send_customer_confirmation} label="Send the customer a confirmation email" />
            <Checkbox name="notify_owner" defaultChecked={s.notify_owner} label="Email me about new, cancelled and rescheduled bookings" />
            <Field label="Send owner emails to" hint={`Defaults to ${business.email ?? "the business email"}.`}><Input name="notify_owner_email" type="email" defaultValue={s.notify_owner_email ?? ""} /></Field>
            <Checkbox name="notify_employee" defaultChecked={s.notify_employee} label="Email the team member who was booked" hint="Uses the email set on their team profile." />
            <Field label="Reminder (hours before)" hint="Empty = no reminder."><Input name="reminder_hours_before" type="number" min={1} max={336} defaultValue={s.reminder_hours_before ?? ""} /></Field>
          </div>
        </Card>
        <Card title="Sender">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sender name" hint={`Defaults to ${business.name}.`}><Input name="email_sender_name" maxLength={80} defaultValue={s.email_sender_name ?? ""} /></Field>
            <Field label="Reply-to address" hint="Customer replies go here."><Input name="email_reply_to" type="email" defaultValue={s.email_reply_to ?? ""} /></Field>
          </div>
        </Card>
        <SubmitButton>Save</SubmitButton>
      </ActionForm>
      <Card title="Delivery status">
        <p className="text-sm text-zinc-600">
          {provider === "resend" && <><Badge status="sent">Resend connected</Badge><br /><span className="mt-2 block">Emails are sent from the platform address and marked “sent” only after Resend accepts them.</span></>}
          {provider === "log" && <><Badge status="pending">Development mode</Badge><br /><span className="mt-2 block">EMAIL_PROVIDER=log: emails are rendered and logged on the server but <b>not delivered</b>.</span></>}
          {provider === "none" && <><Badge status="failed">Not configured</Badge><br /><span className="mt-2 block">Set RESEND_API_KEY and EMAIL_FROM on the server. Until then emails are recorded as failed and can be retried from the email log.</span></>}
        </p>
        <Link href="/admin/emails" className="mt-4 inline-block text-sm font-medium text-zinc-900 hover:underline">View email log →</Link>
      </Card>
    </div>
  );
}

async function Payments({ settings: s, business, member }: Ctx) {
  const have = await configuredSecrets(business.id);
  const base = env().APP_URL.replace(/\/$/, "");
  const isOwner = member.role === "owner";
  const keyField = (name: string, label: string, placeholder: string) => (
    <Field label={label} hint={have.has(name) ? "Saved (encrypted). Leave empty to keep." : "Not set"}>
      <Input name={name} type="password" autoComplete="off" placeholder={have.has(name) ? "••••••••" : placeholder} />
    </Field>
  );
  return (
    <ActionForm action={savePaymentsAction} className="grid gap-6 lg:grid-cols-2">
      <fieldset disabled={!isOwner} className="contents">
        <Card title="Payment at booking">
          <PaymentModeFields mode={s.payment_mode} provider={s.payment_provider} depositPercent={s.deposit_percent} holdMinutes={s.payment_hold_minutes} />
          {!isOwner && <p className="mt-4 text-sm text-amber-700">Only owners can change payment settings.</p>}
        </Card>
        <Card title="Provider credentials" description="Stored encrypted, never sent to the browser.">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold">Stripe</h3>
            {keyField("stripe_secret_key", "Secret key", "sk_live_…")}
            {keyField("stripe_webhook_secret", "Webhook signing secret", "whsec_…")}
            <p className="text-xs text-zinc-500">Webhook endpoint (event <code>checkout.session.completed</code>, <code>checkout.session.async_payment_succeeded</code>, <code>checkout.session.async_payment_failed</code>, <code>checkout.session.expired</code>):<br />
              <code className="break-all rounded bg-zinc-100 px-1">{base}/api/webhooks/stripe/{business.id}</code></p>
            <h3 className="pt-2 text-sm font-semibold">Mollie</h3>
            {keyField("mollie_api_key", "API key", "live_…")}
            <p className="text-xs text-zinc-500">The webhook URL is set automatically per payment: <code className="break-all rounded bg-zinc-100 px-1">{base}/api/webhooks/mollie/{business.id}</code></p>
          </div>
        </Card>
        {isOwner && <div className="lg:col-span-2"><SubmitButton>Save</SubmitButton></div>}
      </fieldset>
    </ActionForm>
  );
}

async function Users({ business, member }: Ctx) {
  const [members, resources] = await Promise.all([listMembers(business.id), listResources(business.id, { kind: "employee" })]);
  const isOwner = member.role === "owner";
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card title="People with access" className="lg:col-span-2">
        <ul className="divide-y divide-zinc-100">
          {members.map((m) => (
            <li key={m.user_id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div>
                <div className="font-medium">{m.name} {m.user_id === member.userId && <span className="text-zinc-400">(you)</span>}</div>
                <div className="text-zinc-500">{m.email}{m.resource_name ? ` · calendar: ${m.resource_name}` : ""}</div>
              </div>
              <div className="flex items-center gap-3">
                <Badge status={m.role === "owner" ? "confirmed" : m.role === "admin" ? "pending" : "completed"}>{m.role}</Badge>
                {isOwner && m.user_id !== member.userId && (
                  <ActionForm action={removeMemberAction} confirm={`Remove ${m.name}'s access?`}>
                    <input type="hidden" name="userId" value={m.user_id} />
                    <SubmitButton variant="ghost" size="sm">Remove</SubmitButton>
                  </ActionForm>
                )}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-zinc-500">Owner: everything incl. payments & users · Admin: bookings, services, team, settings · Staff: only their own calendar and bookings.</p>
      </Card>
      {isOwner ? (
        <Card title="Add a user">
          <ActionForm action={inviteMemberAction} resetOnSuccess className="space-y-4">
            <Field label="Name"><Input name="name" required maxLength={120} /></Field>
            <Field label="Email"><Input name="email" type="email" required /></Field>
            <Field label="Role">
              <Select name="role" defaultValue="staff"><option value="staff">Staff</option><option value="admin">Admin</option><option value="owner">Owner</option></Select>
            </Field>
            <Field label="Calendar (staff)" hint="Staff only see bookings for this team member.">
              <Select name="resourceId" defaultValue=""><option value="">—</option>{resources.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>
            </Field>
            <SubmitButton>Add user</SubmitButton>
          </ActionForm>
          <p className="mt-3 text-xs text-zinc-500">New accounts get a one-time temporary password shown here. Share it securely.</p>
        </Card>
      ) : <Card title="Add a user"><p className="text-sm text-zinc-500">Only owners can manage users.</p></Card>}
    </div>
  );
}
