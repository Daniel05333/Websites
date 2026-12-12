import Link from "next/link";
import { MANAGERS } from "@/lib/auth/session";
import { one } from "@/lib/db";
import { listResources, listServices } from "@/lib/data/business";
import { EMAIL_TYPES, PLACEHOLDERS, defaultTemplate, type EmailType } from "@/lib/email/templates";
import { bookingVars, renderEmail } from "@/lib/email/render";
import type { BookingContext } from "@/lib/bookings/context";
import { saveTemplateAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { Card, Checkbox, Field, Input, PageHeader, Textarea, cx } from "@/components/ui";
import { adminContext, param } from "../../context";

export const metadata = { title: "Email templates" };

export default async function EmailTemplatesPage(props: PageProps<"/admin/settings/emails">) {
  const sp = await props.searchParams;
  const { business, settings } = await adminContext(MANAGERS);
  const types = Object.keys(EMAIL_TYPES) as EmailType[];
  const type = types.find((t) => t === param(sp, "type")) ?? "booking_confirmed_customer";
  const [custom, services, resources] = await Promise.all([
    one<{ subject: string; body: string; enabled: boolean }>("SELECT subject, body, enabled FROM email_templates WHERE business_id=$1 AND type=$2", [business.id, type]),
    listServices(business.id),
    listResources(business.id),
  ]);
  const tpl = custom ?? { ...defaultTemplate(type, business.locale), enabled: true };

  // Preview with sample data, rendered exactly like a real email.
  const service = services[0];
  const resource = resources[0];
  let preview: string | null = null;
  if (service && resource) {
    const start = new Date(Date.now() + 3 * 86_400_000);
    start.setUTCHours(9, 0, 0, 0);
    const ctx: BookingContext = {
      business, settings, service, resource,
      customer: { id: "preview", business_id: business.id, first_name: "Alex", last_name: "Example", email: "alex@example.com", phone: "+31 6 12345678" },
      booking: {
        id: "preview", business_id: business.id, reference: "BK-PREV-IEW1", service_id: service.id, resource_id: resource.id, customer_id: "preview",
        status: "confirmed", payment_status: "not_required", starts_at: start, ends_at: new Date(+start + (service.duration_minutes ?? 60) * 60_000),
        block_start: start, block_end: start, price_cents: service.price_cents || service.price_per_day_cents || 0, amount_due_now_cents: 0, amount_paid_cents: 0,
        currency: business.currency, rental_units: null, notes: "Sample customer note", internal_notes: "", source: "online", hold_expires_at: null,
        cancelled_at: null, cancel_reason: null, created_at: new Date(), updated_at: new Date(),
      },
    };
    preview = renderEmail(type, tpl, ctx, bookingVars(ctx, { manageUrl: "https://example.com/m/preview", reason: "Sample reason" })).html;
  }

  return (
    <>
      <div className="mb-2 text-sm"><Link href="/admin/settings?tab=notifications" className="text-zinc-500 hover:text-zinc-900">← Settings</Link></div>
      <PageHeader title="Email templates" description="Customise the text of every email. Booking details and your branding are added automatically." />
      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        <nav className="space-y-0.5">
          {types.map((t) => (
            <Link key={t} href={`/admin/settings/emails?type=${t}`} className={cx("block rounded-lg px-3 py-2 text-sm", t === type ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-100")}>
              {EMAIL_TYPES[t].label}
            </Link>
          ))}
        </nav>
        <div className="grid gap-6 xl:grid-cols-2">
          <Card title={EMAIL_TYPES[type].label} description={custom ? "Customised" : "Using the default text"}>
            <ActionForm key={type + (custom ? "c" : "d")} action={saveTemplateAction} className="space-y-4">
              <input type="hidden" name="type" value={type} />
              <Field label="Subject"><Input name="subject" required maxLength={200} defaultValue={tpl.subject} /></Field>
              <Field label="Message"><Textarea name="body" required rows={12} maxLength={5000} defaultValue={tpl.body} className="font-mono text-[13px]" /></Field>
              <Checkbox name="enabled" defaultChecked={tpl.enabled} label="Send this email" />
              <div className="flex gap-2">
                <SubmitButton>Save template</SubmitButton>
                {custom && <SubmitButton variant="secondary" name="reset" value="1">Reset to default</SubmitButton>}
              </div>
            </ActionForm>
            <div className="mt-5 text-xs text-zinc-500">
              <div className="mb-1 font-medium text-zinc-700">Placeholders</div>
              <div className="flex flex-wrap gap-1">{PLACEHOLDERS.map((p) => <code key={p} className="rounded bg-zinc-100 px-1.5 py-0.5">{`{{${p}}}`}</code>)}</div>
            </div>
          </Card>
          <Card title="Preview" description="Sample data. Save to update.">
            {preview ? <iframe title="Email preview" srcDoc={preview} sandbox="" className="h-[640px] w-full rounded-lg ring-1 ring-zinc-200" /> : <p className="text-sm text-zinc-500">Add a service and a team member to see a preview.</p>}
          </Card>
        </div>
      </div>
    </>
  );
}
