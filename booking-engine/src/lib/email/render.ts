import { env } from "../env";
import { dict } from "../i18n";
import { fmtDate, fmtDuration, fmtTime, formatMoney } from "../format";
import type { BookingContext } from "../bookings/context";
import { EMAIL_TYPES, type EmailType } from "./templates";

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (_, k: string) => vars[k] ?? "");
}

export function bookingVars(ctx: BookingContext, extra: { manageUrl?: string; reason?: string } = {}): Record<string, string> {
  const { business, booking, service, resource, customer, settings } = ctx;
  const zone = business.timezone;
  const loc = business.locale;
  const minutes = Math.round((+booking.ends_at - +booking.starts_at) / 60000);
  return {
    business_name: business.name,
    business_phone: business.phone ?? "",
    business_email: business.email ?? "",
    address: business.address ?? "",
    customer_name: `${customer.first_name} ${customer.last_name}`.trim(),
    customer_first_name: customer.first_name,
    customer_email: customer.email,
    customer_phone: customer.phone,
    service: service.name,
    resource: resource.name,
    date: fmtDate(booking.starts_at, zone, loc),
    time: fmtTime(booking.starts_at, zone),
    end_time: fmtTime(booking.ends_at, zone),
    duration: fmtDuration(minutes, loc),
    price: formatMoney(booking.price_cents, booking.currency, loc),
    amount_paid: formatMoney(booking.amount_paid_cents, booking.currency, loc),
    reference: booking.reference,
    notes: booking.notes,
    manage_url: extra.manageUrl ?? "",
    cancellation_policy: settings.cancellation_policy,
    reason: extra.reason ?? "",
  };
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/** Renders a template into a branded, escaped HTML email plus a plain-text part. */
export function renderEmail(
  type: EmailType,
  tpl: { subject: string; body: string },
  ctx: BookingContext,
  vars: Record<string, string>,
): RenderedEmail {
  const t = dict(ctx.business.locale);
  const audience = EMAIL_TYPES[type].audience;
  const color = /^#[0-9a-f]{6}$/i.test(ctx.business.branding?.primaryColor ?? "") ? ctx.business.branding.primaryColor! : "#111827";
  const subject = fill(tpl.subject, vars).replace(/[\r\n]+/g, " ").trim();
  const bodyText = fill(tpl.body, vars).replace(/\n{3,}/g, "\n\n").trim();

  const rows: [string, string][] = [
    [t.reference, vars.reference],
    [t.service, vars.service],
    [ctx.resource.kind === "asset" ? t.unit : t.with, vars.resource],
    [t.date, vars.date],
    [t.time, `${vars.time} – ${vars.end_time}`],
    [t.duration, vars.duration],
    [t.emailPrice, vars.price],
  ];
  if (audience !== "customer") {
    rows.push([t.emailCustomer, `${vars.customer_name}\n${vars.customer_email}\n${vars.customer_phone}`]);
    if (vars.notes) rows.push([t.emailNotes, vars.notes]);
  } else if (vars.address) rows.push([t.emailAddress, vars.address]);

  const paragraphs = bodyText
    .split(/\n\n/)
    .map((p) => `<p style="margin:0 0 16px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const table = rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#6b7280;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td style="padding:6px 0;color:#111827">${escapeHtml(v).replace(/\n/g, "<br>")}</td></tr>`,
    )
    .join("");
  const button =
    audience === "customer" && vars.manage_url
      ? `<p style="margin:24px 0 0"><a href="${escapeHtml(vars.manage_url)}" style="display:inline-block;background:${color};color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">${escapeHtml(t.emailManage)}</a></p>`
      : audience !== "customer"
        ? `<p style="margin:24px 0 0"><a href="${escapeHtml(env().APP_URL)}/admin/bookings/${ctx.booking.id}" style="color:${color}">Open in dashboard →</a></p>`
        : "";
  const logo = ctx.business.logo_url?.startsWith("https://")
    ? `<img src="${escapeHtml(ctx.business.logo_url)}" alt="" height="40" style="display:block;margin-bottom:16px">`
    : "";

  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#111827">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="height:4px;background:${color}"></td></tr>
<tr><td style="padding:32px">${logo}<h1 style="margin:0 0 20px;font-size:20px">${escapeHtml(subject)}</h1>${paragraphs}
<h2 style="margin:24px 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:.05em;color:#6b7280">${escapeHtml(t.emailDetails)}</h2>
<table role="presentation" cellpadding="0" cellspacing="0">${table}</table>${button}</td></tr>
<tr><td style="padding:16px 32px;background:#fafafa;color:#9ca3af;font-size:12px">${escapeHtml([ctx.business.name, ctx.business.address, ctx.business.phone].filter(Boolean).join(" · "))}</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    bodyText,
    "",
    `— ${t.emailDetails} —`,
    ...rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v.replace(/\n/g, ", ")}`),
    audience === "customer" && vars.manage_url ? `\n${t.emailManage}: ${vars.manage_url}` : "",
  ].join("\n");

  return { subject, html, text };
}
