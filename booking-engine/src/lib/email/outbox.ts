// Transactional outbox for email. queue* functions run inside the booking
// transaction, so an email exists if and only if the change was committed.
// dispatch* sends them and records exactly what the provider answered.
import { one, pool, q, type Queryable } from "../db";
import { env } from "../env";
import { manageToken } from "../crypto";
import type { BookingContext } from "../bookings/context";
import { bookingVars, renderEmail } from "./render";
import { EMAIL_TYPES, defaultTemplate, type EmailType } from "./templates";

export type BookingEmailEvent =
  | "created"
  | "confirmed"
  | "cancelled"
  | "rescheduled"
  | "rejected"
  | "payment_received"
  | "payment_late";

export function manageUrl(bookingId: string): string {
  return `${env().APP_URL}/m/${manageToken(bookingId)}`;
}

async function template(client: Queryable, businessId: string, type: EmailType, locale: string) {
  const custom = await one<{ subject: string; body: string; enabled: boolean }>(
    "SELECT subject, body, enabled FROM email_templates WHERE business_id = $1 AND type = $2",
    [businessId, type],
    client,
  );
  if (custom && !custom.enabled) return null;
  return custom ?? defaultTemplate(type, locale);
}

async function enqueue(
  client: Queryable,
  ctx: BookingContext,
  type: EmailType,
  recipient: string | null | undefined,
  opts: { reason?: string; sendAfter?: Date } = {},
) {
  if (!recipient) return;
  const tpl = await template(client, ctx.business.id, type, ctx.business.locale);
  if (!tpl) return;
  const vars = bookingVars(ctx, { manageUrl: manageUrl(ctx.booking.id), reason: opts.reason });
  const email = renderEmail(type, tpl, ctx, vars);
  await q(
    `INSERT INTO email_notifications(business_id, booking_id, type, recipient, subject, html, text_body, send_after)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [ctx.business.id, ctx.booking.id, type, recipient, email.subject, email.html, email.text, opts.sendAfter ?? new Date()],
    client,
  );
}

function ownerEmail(ctx: BookingContext) {
  return ctx.settings.notify_owner ? ctx.settings.notify_owner_email ?? ctx.business.email : null;
}
function employeeEmail(ctx: BookingContext) {
  return ctx.settings.notify_employee && ctx.resource.kind === "employee" ? ctx.resource.email : null;
}
function customerConfirmEmail(ctx: BookingContext) {
  return ctx.settings.send_customer_confirmation ? ctx.customer.email : null;
}

async function cancelPendingReminders(client: Queryable, ctx: BookingContext) {
  await q(
    `UPDATE email_notifications SET status = 'cancelled', last_error = 'booking changed'
      WHERE business_id = $1 AND booking_id = $2 AND type = 'booking_reminder_customer' AND status = 'queued'`,
    [ctx.business.id, ctx.booking.id],
    client,
  );
}

async function queueReminder(client: Queryable, ctx: BookingContext) {
  const hours = ctx.settings.reminder_hours_before;
  if (!hours) return;
  const at = new Date(+ctx.booking.starts_at - hours * 3600_000);
  if (at.getTime() <= Date.now()) return;
  await enqueue(client, ctx, "booking_reminder_customer", ctx.customer.email, { sendAfter: at });
}

async function queueConfirmed(client: Queryable, ctx: BookingContext) {
  await enqueue(client, ctx, "booking_confirmed_customer", customerConfirmEmail(ctx));
  await enqueue(client, ctx, "booking_new_owner", ownerEmail(ctx));
  await enqueue(client, ctx, "booking_new_employee", employeeEmail(ctx));
  await queueReminder(client, ctx);
}

/** Queue all notifications for a booking event, honouring the business preferences. */
export async function queueBookingEmails(client: Queryable, ctx: BookingContext, event: BookingEmailEvent, opts: { reason?: string } = {}) {
  switch (event) {
    case "created":
      if (ctx.booking.status === "confirmed") return queueConfirmed(client, ctx);
      if (ctx.booking.status === "pending" && !ctx.booking.hold_expires_at) {
        await enqueue(client, ctx, "booking_pending_customer", customerConfirmEmail(ctx));
        await enqueue(client, ctx, "booking_request_owner", ownerEmail(ctx));
      }
      return; // awaiting payment: nothing until the provider confirms
    case "confirmed":
      return queueConfirmed(client, ctx);
    case "cancelled":
      await cancelPendingReminders(client, ctx);
      await enqueue(client, ctx, "booking_cancelled_customer", ctx.customer.email, opts);
      await enqueue(client, ctx, "booking_cancelled_owner", ownerEmail(ctx), opts);
      await enqueue(client, ctx, "booking_cancelled_owner", employeeEmail(ctx), opts);
      return;
    case "rescheduled":
      await cancelPendingReminders(client, ctx);
      await enqueue(client, ctx, "booking_rescheduled_customer", ctx.customer.email);
      await enqueue(client, ctx, "booking_rescheduled_owner", ownerEmail(ctx));
      await enqueue(client, ctx, "booking_rescheduled_owner", employeeEmail(ctx));
      if (ctx.booking.status === "confirmed") await queueReminder(client, ctx);
      return;
    case "rejected":
      await enqueue(client, ctx, "booking_rejected_customer", ctx.customer.email, opts);
      return;
    case "payment_received":
      await enqueue(client, ctx, "payment_confirmed_customer", ctx.customer.email);
      return;
    case "payment_late":
      await enqueue(client, ctx, "payment_late_owner", ctx.settings.notify_owner_email ?? ctx.business.email);
      return;
  }
}

// ───────────────────────── Dispatch ─────────────────────────

type OutboxRow = {
  id: string;
  business_id: string;
  recipient: string;
  subject: string;
  html: string;
  text_body: string;
  attempts: number;
  email_sender_name: string | null;
  email_reply_to: string | null;
  business_name: string;
};

type SendResult =
  | { status: "sent"; provider: string; messageId: string }
  | { status: "logged" }
  | { status: "retry"; error: string }
  | { status: "failed"; error: string };

export const MAX_ATTEMPTS = 5;

function fromAddress(row: OutboxRow): string {
  const configured = env().EMAIL_FROM!;
  const address = /<([^>]+)>/.exec(configured)?.[1] ?? configured;
  const name = (row.email_sender_name || row.business_name).replace(/["<>\r\n]/g, "");
  return `"${name}" <${address}>`;
}

async function sendOne(row: OutboxRow): Promise<SendResult> {
  const cfg = env();
  const provider = cfg.EMAIL_PROVIDER ?? (cfg.RESEND_API_KEY ? "resend" : null);
  if (provider === "log") {
    console.info(`[email:log] to=${row.recipient} subject="${row.subject}"\n${row.text_body}\n`);
    return { status: "logged" };
  }
  if (provider !== "resend" || !cfg.RESEND_API_KEY || !cfg.EMAIL_FROM)
    return { status: "failed", error: "Email provider not configured: set RESEND_API_KEY and EMAIL_FROM." };

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        // Resend de-duplicates retries of the same notification
        "Idempotency-Key": `notification-${row.id}`,
      },
      body: JSON.stringify({
        from: fromAddress(row),
        to: [row.recipient],
        subject: row.subject,
        html: row.html,
        text: row.text_body,
        ...(row.email_reply_to ? { reply_to: row.email_reply_to } : {}),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (res.ok && body.id) return { status: "sent", provider: "resend", messageId: body.id };
    const error = `Resend ${res.status}: ${body.message ?? res.statusText}`;
    return res.status === 429 || res.status >= 500 ? { status: "retry", error } : { status: "failed", error };
  } catch (e) {
    return { status: "retry", error: `Network error: ${(e as Error).message}` };
  }
}

/** Sends due emails. Safe to run concurrently (rows are claimed with SKIP LOCKED). */
export async function dispatchDueEmails(opts: { bookingId?: string; limit?: number } = {}): Promise<{ sent: number; failed: number; logged: number; retrying: number }> {
  // recover rows stuck in 'sending' after a crash
  await q(`UPDATE email_notifications SET status = 'queued' WHERE status = 'sending' AND claimed_at < now() - interval '10 minutes'`);
  const rows = await q<OutboxRow>(
    `WITH claimed AS (
       UPDATE email_notifications SET status = 'sending', attempts = attempts + 1, claimed_at = now()
        WHERE id IN (SELECT id FROM email_notifications
                      WHERE status = 'queued' AND send_after <= now() AND ($1::uuid IS NULL OR booking_id = $1::uuid)
                      ORDER BY send_after LIMIT $2 FOR UPDATE SKIP LOCKED)
        RETURNING *)
     SELECT c.id, c.business_id, c.recipient, c.subject, c.html, c.text_body, c.attempts,
            s.email_sender_name, s.email_reply_to, b.name AS business_name
       FROM claimed c JOIN businesses b ON b.id = c.business_id JOIN booking_settings s ON s.business_id = c.business_id`,
    [opts.bookingId ?? null, opts.limit ?? 50],
  );
  const stats = { sent: 0, failed: 0, logged: 0, retrying: 0 };
  for (const row of rows) {
    const r = await sendOne(row);
    if (r.status === "sent") {
      stats.sent++;
      await q(
        `UPDATE email_notifications SET status='sent', sent_at=now(), provider=$2, provider_message_id=$3, last_error=NULL WHERE id=$1`,
        [row.id, r.provider, r.messageId],
      );
    } else if (r.status === "logged") {
      stats.logged++;
      await q(`UPDATE email_notifications SET status='logged', provider='log', last_error=NULL WHERE id=$1`, [row.id]);
    } else if (r.status === "retry" && row.attempts < MAX_ATTEMPTS) {
      stats.retrying++;
      const backoffMinutes = 2 ** row.attempts; // 2, 4, 8, 16 minutes
      await q(
        `UPDATE email_notifications SET status='queued', last_error=$2, send_after=now() + ($3 || ' minutes')::interval WHERE id=$1`,
        [row.id, r.error, String(backoffMinutes)],
      );
    } else {
      stats.failed++;
      await q(`UPDATE email_notifications SET status='failed', last_error=$2 WHERE id=$1`, [row.id, "error" in r ? r.error : "failed"]);
    }
  }
  return stats;
}

/** Send a booking's emails right away; failures are recorded, never thrown. */
export async function dispatchForBooking(bookingId: string) {
  try {
    return await dispatchDueEmails({ bookingId });
  } catch (e) {
    console.error("[email] dispatch failed", e);
    return null;
  }
}

export async function retryEmail(businessId: string, id: string) {
  await pool().query(
    `UPDATE email_notifications SET status='queued', send_after=now(), attempts=0
      WHERE business_id=$1 AND id=$2 AND status IN ('failed')`,
    [businessId, id],
  );
}

export { EMAIL_TYPES };
