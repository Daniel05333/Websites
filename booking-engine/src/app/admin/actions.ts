"use server";
// Server Actions for the dashboard. Next.js verifies the Origin of every
// Server Action request (CSRF protection); each action re-checks the session
// and role, validates input with zod and passes the session's businessId.
import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { DateTime } from "luxon";
import { z } from "zod";
import { MANAGERS, OWNERS, clientIp, login, logout, requireMember, switchBusiness } from "@/lib/auth/session";
import { AppError } from "@/lib/errors";
import { getBusinessById } from "@/lib/data/business";
import * as manage from "@/lib/data/manage";
import { cancelBooking, confirmBooking, createBooking, rejectBooking, rescheduleBooking, updateBookingNotes, updateBookingOutcome } from "@/lib/bookings/service";
import { retryEmail } from "@/lib/email/outbox";
import { EMAIL_TYPES } from "@/lib/email/templates";
import { customerSchema, email, hhmm, isoDate, text, uuid } from "@/lib/validation";
import type { Member, Role } from "@/lib/types";

export type ActionState = { ok?: boolean; error?: string; message?: string } | null;

async function run(roles: Role[], fn: (m: Member, ip: string) => Promise<ActionState | void>): Promise<ActionState> {
  try {
    const member = await requireMember(roles);
    const result = await fn(member, await clientIp());
    revalidatePath("/admin", "layout");
    return result ?? { ok: true, message: "Saved" };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof AppError) return { error: e.message };
    if (e instanceof z.ZodError) return { error: e.issues.map((i) => `${i.path.join(".") || "Input"}: ${i.message}`).join(" · ") };
    console.error("[admin action]", e);
    return { error: "Something went wrong. Please try again." };
  }
}

// ── form helpers ──
const s = (fd: FormData, k: string) => (fd.get(k) ?? "").toString().trim();
const opt = (fd: FormData, k: string) => s(fd, k) || null;
const bool = (fd: FormData, k: string) => ["on", "true", "1"].includes(s(fd, k));
const int = (fd: FormData, k: string, def = 0) => (s(fd, k) === "" ? def : Number.parseInt(s(fd, k), 10));
const optInt = (fd: FormData, k: string) => (s(fd, k) === "" ? null : Number.parseInt(s(fd, k), 10));
/** "32,50" / "32.50" → 3250 */
const cents = (fd: FormData, k: string) => {
  const v = s(fd, k).replace(",", ".");
  if (v === "") return null;
  const n = Math.round(Number(v) * 100);
  if (!Number.isFinite(n) || n < 0) throw new AppError("invalid", `Invalid amount for ${k.replaceAll("_", " ")}.`, 422);
  return n;
};
const ids = (fd: FormData, k: string) => fd.getAll(k).map(String).filter((v) => uuid.safeParse(v).success);
const httpsUrl = z.string().url().refine((u) => u.startsWith("https://"), "Must start with https://").nullable();

// ───────────────────────── Auth ─────────────────────────

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = z.object({ email, password: z.string().min(1).max(200) }).safeParse({ email: s(fd, "email"), password: fd.get("password") });
  if (!parsed.success) return { error: "Enter your email and password." };
  const r = await login(parsed.data.email, parsed.data.password);
  if (!r.ok) return { error: r.error };
  redirect("/admin");
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}

export async function switchBusinessAction(fd: FormData) {
  await requireMember();
  const id = uuid.parse(s(fd, "businessId"));
  await switchBusiness(id);
  revalidatePath("/admin", "layout");
  redirect("/admin");
}

// ───────────────────────── Bookings ─────────────────────────

export async function createBookingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let newId: string | null = null;
  const res = await run(MANAGERS, async (m, ip) => {
    const customer = customerSchema
      .extend({ phone: customerSchema.shape.phone.or(z.literal("")) })
      .parse({ firstName: s(fd, "firstName"), lastName: s(fd, "lastName"), email: s(fd, "email"), phone: s(fd, "phone") });
    const business = (await getBusinessById(m.businessId))!;
    const serviceId = uuid.parse(s(fd, "serviceId"));
    const kind = s(fd, "kind");
    const resourceId = opt(fd, "resourceId");
    const base = {
      businessId: m.businessId, serviceId, resourceId: resourceId ? uuid.parse(resourceId) : null, customer,
      notes: text(1000).parse(s(fd, "notes")), source: "admin" as const, actor: { type: "staff" as const, userId: m.userId, ip },
      overrideRules: bool(fd, "override"), adminStatus: (s(fd, "status") === "pending" ? "pending" : "confirmed") as "pending" | "confirmed",
    };
    let r;
    if (kind === "rental-day") {
      r = await createBooking({ ...base, rental: { pickupDate: isoDate.parse(s(fd, "pickupDate")), returnDate: isoDate.parse(s(fd, "returnDate")) } });
    } else if (kind === "rental-hour") {
      r = await createBooking({ ...base, rental: { date: isoDate.parse(s(fd, "date")), startTime: hhmm.parse(s(fd, "time")), hours: int(fd, "hours", 1) } });
    } else {
      const start = DateTime.fromISO(`${isoDate.parse(s(fd, "date"))}T${hhmm.parse(s(fd, "time"))}`, { zone: business.timezone });
      r = await createBooking({ ...base, start: start.toUTC().toISO()! });
    }
    newId = r.booking.id;
  });
  if (newId) redirect(`/admin/bookings/${newId}?created=1`);
  return res;
}

export async function bookingAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const op = s(fd, "op");
  const roles: Role[] = ["complete", "no_show", "notes"].includes(op) ? ["owner", "admin", "staff"] : MANAGERS;
  return run(roles, async (m, ip) => {
    const bookingId = uuid.parse(s(fd, "bookingId"));
    // staff may only touch their own bookings: the detail read is scoped, so verify it exists for them
    if (m.role === "staff") {
      const { getBookingDetail } = await import("@/lib/data/admin");
      if (!(await getBookingDetail(m, bookingId))) throw new AppError("not_found", "Booking not found", 404);
    }
    const actor = { type: "staff" as const, userId: m.userId, ip };
    const base = { businessId: m.businessId, bookingId, actor };
    switch (op) {
      case "cancel":
        await cancelBooking({ ...base, reason: text(500).parse(s(fd, "reason")) || undefined, notify: bool(fd, "notify") });
        return { ok: true, message: "Booking cancelled" };
      case "confirm":
        await confirmBooking(base);
        return { ok: true, message: "Booking confirmed" };
      case "reject":
        await rejectBooking({ ...base, reason: text(500).parse(s(fd, "reason")) || undefined });
        return { ok: true, message: "Booking declined" };
      case "complete":
        await updateBookingOutcome({ ...base, status: "completed" });
        return { ok: true, message: "Marked as completed" };
      case "no_show":
        await updateBookingOutcome({ ...base, status: "no_show" });
        return { ok: true, message: "Marked as no-show" };
      case "paid":
        await updateBookingOutcome({ ...base, paidAtLocation: true });
        return { ok: true, message: "Payment registered" };
      case "notes":
        await updateBookingNotes({ ...base, internalNotes: text(2000).parse(s(fd, "internalNotes")) });
        return { ok: true, message: "Notes saved" };
      case "reschedule": {
        const business = (await getBusinessById(m.businessId))!;
        const resourceId = opt(fd, "resourceId");
        const common = { resourceId: resourceId ? uuid.parse(resourceId) : undefined, overrideRules: bool(fd, "override"), notify: bool(fd, "notify") };
        if (s(fd, "kind") === "rental-day") {
          await rescheduleBooking({ ...base, ...common, rental: { pickupDate: isoDate.parse(s(fd, "pickupDate")), returnDate: isoDate.parse(s(fd, "returnDate")) } });
        } else if (s(fd, "kind") === "rental-hour") {
          await rescheduleBooking({ ...base, ...common, rental: { date: isoDate.parse(s(fd, "date")), startTime: hhmm.parse(s(fd, "time")), hours: int(fd, "hours", 1) } });
        } else {
          const start = DateTime.fromISO(`${isoDate.parse(s(fd, "date"))}T${hhmm.parse(s(fd, "time"))}`, { zone: business.timezone });
          await rescheduleBooking({ ...base, start: start.toUTC().toISO()!, resourceId: resourceId ? uuid.parse(resourceId) : undefined, overrideRules: bool(fd, "override"), notify: bool(fd, "notify") });
        }
        return { ok: true, message: "Booking rescheduled" };
      }
      default:
        throw new AppError("invalid", "Unknown action");
    }
  });
}

export async function retryEmailAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(MANAGERS, async (m) => {
    await retryEmail(m.businessId, uuid.parse(s(fd, "id")));
    const { dispatchDueEmails } = await import("@/lib/email/outbox");
    await dispatchDueEmails({ limit: 20 });
    return { ok: true, message: "Email re-queued" };
  });
}

// ───────────────────────── Services ─────────────────────────

export async function saveServiceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let savedId: string | null = null;
  const res = await run(MANAGERS, async (m) => {
    const kind = s(fd, "kind") === "rental" ? "rental" : "appointment";
    const input: manage.ServiceInput = {
      kind,
      name: z.string().min(1, "Name is required").max(160).parse(s(fd, "name")),
      description: text(2000).parse(s(fd, "description")),
      category: opt(fd, "category"),
      image_url: httpsUrl.parse(opt(fd, "image_url")),
      duration_minutes: kind === "appointment" ? z.number().int().min(5).max(1440).parse(int(fd, "duration_minutes")) : null,
      price_cents: kind === "appointment" ? cents(fd, "price") ?? 0 : 0,
      buffer_before_minutes: int(fd, "buffer_before_minutes"),
      buffer_after_minutes: int(fd, "buffer_after_minutes"),
      rental_unit: kind === "rental" ? (s(fd, "rental_unit") === "hour" ? "hour" : "day") : null,
      price_per_hour_cents: kind === "rental" ? cents(fd, "price_per_hour") : null,
      price_per_day_cents: kind === "rental" ? cents(fd, "price_per_day") : null,
      price_per_week_cents: kind === "rental" ? cents(fd, "price_per_week") : null,
      deposit_cents: kind === "rental" ? cents(fd, "deposit") ?? 0 : 0,
      min_units: kind === "rental" ? Math.max(1, int(fd, "min_units", 1)) : 1,
      max_units: kind === "rental" ? optInt(fd, "max_units") : null,
      pickup_time: kind === "rental" ? hhmm.nullable().parse(opt(fd, "pickup_time")) : null,
      return_time: kind === "rental" ? hhmm.nullable().parse(opt(fd, "return_time")) : null,
      allow_resource_choice: bool(fd, "allow_resource_choice"),
      active: bool(fd, "active"),
      sort_order: int(fd, "sort_order"),
    };
    const id = opt(fd, "id");
    savedId = await manage.saveService(m, id ? uuid.parse(id) : null, input, ids(fd, "resourceIds"));
  });
  if (res?.ok && savedId && !s(fd, "id")) redirect(`/admin/services/${savedId}?saved=1`);
  return res;
}

export async function deleteServiceAction(fd: FormData) {
  await run(MANAGERS, async (m) => manage.deleteService(m, uuid.parse(s(fd, "id"))));
  redirect("/admin/services");
}

// ───────────────────────── Team & rental units ─────────────────────────

export async function saveResourceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  let savedId: string | null = null;
  const res = await run(MANAGERS, async (m) => {
    const input: manage.ResourceInput = {
      kind: s(fd, "kind") === "asset" ? "asset" : "employee",
      name: z.string().min(1, "Name is required").max(120).parse(s(fd, "name")),
      email: s(fd, "email") ? email.parse(s(fd, "email")) : null,
      description: text(500).parse(s(fd, "description")),
      color: /^#[0-9a-f]{6}$/i.test(s(fd, "color")) ? s(fd, "color") : "#6366f1",
      image_url: httpsUrl.parse(opt(fd, "image_url")),
      custom_hours: bool(fd, "custom_hours"),
      active: bool(fd, "active"),
      sort_order: int(fd, "sort_order"),
    };
    const id = opt(fd, "id");
    savedId = await manage.saveResource(m, id ? uuid.parse(id) : null, input, ids(fd, "serviceIds"));
  });
  if (res?.ok && savedId && !s(fd, "id")) redirect(`/admin/team/${savedId}?saved=1`);
  return res;
}

export async function deleteResourceAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const res = await run(MANAGERS, async (m) => manage.deleteResource(m, uuid.parse(s(fd, "id"))));
  if (res?.ok) redirect("/admin/team");
  return res;
}

// ───────────────────────── Schedules ─────────────────────────

export async function saveHoursAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(MANAGERS, async (m) => {
    const resourceId = opt(fd, "resourceId");
    const rows: manage.WeeklyRow[] = [];
    for (let d = 1; d <= 7; d++) {
      const starts = fd.getAll(`start_${d}`).map(String);
      const ends = fd.getAll(`end_${d}`).map(String);
      starts.forEach((st, i) => {
        if (st && ends[i]) rows.push({ weekday: d, start: hhmm.parse(st), end: hhmm.parse(ends[i]) });
      });
    }
    await manage.setWeeklyHours(m, resourceId ? uuid.parse(resourceId) : null, rows);
    return { ok: true, message: "Hours saved" };
  });
}

export async function addExceptionAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(MANAGERS, async (m) => {
    const resourceId = opt(fd, "resourceId");
    const from = isoDate.parse(s(fd, "date"));
    const to = s(fd, "dateTo") ? isoDate.parse(s(fd, "dateTo")) : from;
    if (to < from) throw new AppError("invalid", "The end date is before the start date.", 422);
    const start = s(fd, "closed") === "on" ? null : hhmm.nullable().parse(opt(fd, "start"));
    const end = s(fd, "closed") === "on" ? null : hhmm.nullable().parse(opt(fd, "end"));
    let d = DateTime.fromISO(from);
    let n = 0;
    while (d.toISODate()! <= to && n++ < 366) {
      await manage.addException(m, resourceId ? uuid.parse(resourceId) : null, d.toISODate()!, start, end, text(120).parse(s(fd, "label")));
      d = d.plus({ days: 1 });
    }
    return { ok: true, message: start ? "Special hours added" : "Closed day(s) added" };
  });
}

export async function deleteExceptionAction(fd: FormData) {
  await run(MANAGERS, async (m) => manage.deleteException(m, uuid.parse(s(fd, "id"))));
}

export async function addBlockAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(MANAGERS, async (m) => {
    const business = (await getBusinessById(m.businessId))!;
    const zone = business.timezone;
    const from = DateTime.fromISO(`${isoDate.parse(s(fd, "fromDate"))}T${s(fd, "fromTime") ? hhmm.parse(s(fd, "fromTime")) : "00:00"}`, { zone });
    const toDate = isoDate.parse(s(fd, "toDate"));
    const to = s(fd, "toTime") ? DateTime.fromISO(`${toDate}T${hhmm.parse(s(fd, "toTime"))}`, { zone }) : DateTime.fromISO(toDate, { zone }).plus({ days: 1 });
    const resourceId = opt(fd, "resourceId");
    await manage.addBlock(m, resourceId ? uuid.parse(resourceId) : null, from.toJSDate(), to.toJSDate(), text(200).parse(s(fd, "reason")));
    return { ok: true, message: "Blocked period added" };
  });
}

export async function deleteBlockAction(fd: FormData) {
  await run(MANAGERS, async (m) => manage.deleteBlock(m, uuid.parse(s(fd, "id"))));
}

// ───────────────────────── Settings ─────────────────────────

export async function saveProfileAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(MANAGERS, async (m) => {
    await manage.updateBusinessProfile(m, {
      name: z.string().min(1).max(200).parse(s(fd, "name")),
      email: s(fd, "email") ? email.parse(s(fd, "email")) : null,
      phone: opt(fd, "phone"),
      address: opt(fd, "address"),
      logo_url: httpsUrl.parse(opt(fd, "logo_url")),
      timezone: s(fd, "timezone"),
      currency: z.string().regex(/^[A-Za-z]{3}$/, "Use a 3-letter currency code").parse(s(fd, "currency")),
      locale: z.enum(["en-GB", "nl-NL"]).parse(s(fd, "locale")),
    });
    const hex = (k: string) => (/^#[0-9a-f]{6}$/i.test(s(fd, k)) ? s(fd, k) : undefined);
    await manage.updateBranding(m, {
      primaryColor: hex("primaryColor"),
      secondaryColor: hex("secondaryColor"),
      radius: Math.min(28, Math.max(0, int(fd, "radius", 12))),
      font: /^[A-Za-z0-9 ,'"-]{0,80}$/.test(s(fd, "font")) && s(fd, "font") ? s(fd, "font") : undefined,
      fontUrl: s(fd, "fontUrl").startsWith("https://fonts.googleapis.com/") ? s(fd, "fontUrl") : undefined,
      buttonStyle: z.enum(["solid", "outline", "pill"]).catch("solid").parse(s(fd, "buttonStyle")),
    });
  });
}

export async function saveBookingRulesAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(MANAGERS, async (m) => {
    const n = (k: string, min: number, max: number, def: number) => z.number().int().min(min).max(max).parse(int(fd, k, def));
    await manage.updateBookingRules(m, {
      slot_interval_minutes: n("slot_interval_minutes", 5, 240, 15),
      min_notice_minutes: n("min_notice_minutes", 0, 60 * 24 * 30, 60),
      max_advance_days: n("max_advance_days", 1, 730, 60),
      max_simultaneous: optInt(fd, "max_simultaneous"),
      require_approval: bool(fd, "require_approval"),
      allow_customer_cancel: bool(fd, "allow_customer_cancel"),
      cancel_cutoff_hours: n("cancel_cutoff_hours", 0, 24 * 60, 24),
      cancellation_policy: text(2000).parse(s(fd, "cancellation_policy")),
    });
  });
}

export async function saveNotificationsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(MANAGERS, async (m) => {
    await manage.updateNotifications(m, {
      notify_owner: bool(fd, "notify_owner"),
      notify_owner_email: s(fd, "notify_owner_email") ? email.parse(s(fd, "notify_owner_email")) : null,
      notify_employee: bool(fd, "notify_employee"),
      send_customer_confirmation: bool(fd, "send_customer_confirmation"),
      reminder_hours_before: optInt(fd, "reminder_hours_before"),
      email_sender_name: text(80).parse(s(fd, "email_sender_name")) || null,
      email_reply_to: s(fd, "email_reply_to") ? email.parse(s(fd, "email_reply_to")) : null,
    });
  });
}

export async function savePaymentsAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(OWNERS, async (m) => {
    await manage.updatePayments(
      m,
      {
        payment_mode: z.enum(["none", "pay_at_location", "deposit", "full"]).parse(s(fd, "payment_mode")),
        payment_provider: z.enum(["none", "stripe", "mollie"]).parse(s(fd, "payment_provider")),
        deposit_percent: z.number().int().min(1).max(100).parse(int(fd, "deposit_percent", 25)),
        payment_hold_minutes: z.number().int().min(10).max(1440).parse(int(fd, "payment_hold_minutes", 30)),
      },
      {
        stripe_secret_key: s(fd, "stripe_secret_key") || undefined,
        stripe_webhook_secret: s(fd, "stripe_webhook_secret") || undefined,
        mollie_api_key: s(fd, "mollie_api_key") || undefined,
      },
    );
  });
}

export async function saveTemplateAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(MANAGERS, async (m) => {
    const type = z.enum(Object.keys(EMAIL_TYPES) as [string, ...string[]]).parse(s(fd, "type"));
    if (s(fd, "reset") === "1") {
      await manage.resetTemplate(m, type);
      return { ok: true, message: "Template reset to default" };
    }
    await manage.saveTemplate(m, type, z.string().min(1).max(200).parse(s(fd, "subject")), z.string().min(1).max(5000).parse(fd.get("body")?.toString() ?? ""), bool(fd, "enabled"));
  });
}

export async function inviteMemberAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(OWNERS, async (m) => {
    const role = z.enum(["owner", "admin", "staff"]).parse(s(fd, "role"));
    const r = await manage.inviteMember(m, { email: email.parse(s(fd, "email")), name: z.string().min(1).max(120).parse(s(fd, "name")), role, resourceId: opt(fd, "resourceId") });
    return { ok: true, message: r.password ? `Account created. Temporary password (shown once): ${r.password}` : "Existing account added to this business." };
  });
}

export async function removeMemberAction(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(OWNERS, async (m) => manage.removeMember(m, uuid.parse(s(fd, "userId"))));
}
