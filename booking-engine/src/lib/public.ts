// Public, unauthenticated read model for the booking widget. Only fields that
// are safe to show to anyone are returned (no emails, no internal notes).
import { DateTime } from "luxon";
import { one, q } from "./db";
import { AppError, notFound } from "./errors";
import { getBusinessBySlug, getSettings, listServices, serviceResourceMap } from "./data/business";
import { calendarForRange, checkRental, rentalCalendar, rentalStartTimes, slotsForDate, type RentalRequest } from "./availability/engine";
import { loadEngineInput, rentalRule, serviceTiming } from "./availability/load";
import { addDays, formatLocalTime } from "./availability/time";
import { amountDueNow, servicePrice } from "./pricing";
import { rentalErrorMessage } from "./bookings/service";
import type { Branding, BusinessRow, ServiceRow, SettingsRow } from "./types";

export interface PublicService {
  id: string;
  kind: "appointment" | "rental";
  name: string;
  description: string;
  imageUrl: string | null;
  category: string | null;
  durationMinutes: number | null;
  priceCents: number;
  rentalUnit: "hour" | "day" | null;
  pricePerHourCents: number | null;
  pricePerDayCents: number | null;
  pricePerWeekCents: number | null;
  depositCents: number;
  minUnits: number;
  maxUnits: number | null;
  pickupTime: string | null;
  returnTime: string | null;
  allowResourceChoice: boolean;
  resourceIds: string[];
}

export interface PublicConfig {
  business: {
    slug: string;
    name: string;
    logoUrl: string | null;
    address: string | null;
    phone: string | null;
    timezone: string;
    currency: string;
    locale: string;
    branding: Branding;
  };
  settings: {
    paymentMode: SettingsRow["payment_mode"];
    onlinePayment: boolean;
    depositPercent: number;
    requireApproval: boolean;
    cancellationPolicy: string;
    maxAdvanceDays: number;
  };
  services: PublicService[];
  resources: { id: string; name: string; kind: "employee" | "asset"; color: string; imageUrl: string | null; description: string }[];
}

export async function requirePublicBusiness(slug: string) {
  const business = await getBusinessBySlug(slug);
  if (!business) throw notFound("Business not found");
  return business;
}

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : null);

export async function publicConfig(business: BusinessRow): Promise<PublicConfig> {
  const [settings, services, map, resources] = await Promise.all([
    getSettings(business.id),
    listServices(business.id, { activeOnly: true }),
    serviceResourceMap(business.id),
    q<{ id: string; name: string; kind: "employee" | "asset"; color: string; image_url: string | null; description: string }>(
      `SELECT id, name, kind, color, image_url, description FROM resources WHERE business_id=$1 AND active AND deleted_at IS NULL ORDER BY sort_order, name`,
      [business.id],
    ),
  ]);
  const activeIds = new Set(resources.map((r) => r.id));
  return {
    business: {
      slug: business.slug,
      name: business.name,
      logoUrl: business.logo_url,
      address: business.address,
      phone: business.phone,
      timezone: business.timezone,
      currency: business.currency,
      locale: business.locale,
      branding: business.branding ?? {},
    },
    settings: {
      paymentMode: settings.payment_mode,
      onlinePayment: settings.payment_provider !== "none" && (settings.payment_mode === "deposit" || settings.payment_mode === "full"),
      depositPercent: settings.deposit_percent,
      requireApproval: settings.require_approval,
      cancellationPolicy: settings.cancellation_policy,
      maxAdvanceDays: settings.max_advance_days,
    },
    services: services
      .map((s) => ({
        id: s.id,
        kind: s.kind,
        name: s.name,
        description: s.description,
        imageUrl: s.image_url,
        category: s.category,
        durationMinutes: s.duration_minutes,
        priceCents: s.price_cents,
        rentalUnit: s.rental_unit,
        pricePerHourCents: s.price_per_hour_cents,
        pricePerDayCents: s.price_per_day_cents,
        pricePerWeekCents: s.price_per_week_cents,
        depositCents: s.deposit_cents,
        minUnits: s.min_units,
        maxUnits: s.max_units,
        pickupTime: hhmm(s.pickup_time),
        returnTime: hhmm(s.return_time),
        allowResourceChoice: s.allow_resource_choice,
        resourceIds: map.filter((m) => m.service_id === s.id && activeIds.has(m.resource_id)).map((m) => m.resource_id),
      }))
      .filter((s) => s.resourceIds.length > 0),
    resources: resources.map((r) => ({ id: r.id, name: r.name, kind: r.kind, color: r.color, imageUrl: r.image_url, description: r.description })),
  };
}

async function activeService(business: BusinessRow, serviceId: string): Promise<ServiceRow> {
  const s = await one<ServiceRow>(
    "SELECT * FROM services WHERE business_id=$1 AND id=$2 AND active AND deleted_at IS NULL",
    [business.id, serviceId],
  );
  if (!s) throw notFound("Service not found");
  return s;
}

/** Day statuses for a month view (appointments and rentals). */
export async function publicCalendar(business: BusinessRow, serviceId: string, resourceId: string | null, from: string, to: string) {
  if (to < from || DateTime.fromISO(to).diff(DateTime.fromISO(from), "days").days > 62) throw new AppError("invalid_range", "Range too large");
  const [settings, service] = await Promise.all([getSettings(business.id), activeService(business, serviceId)]);
  const input = await loadEngineInput({ business, settings, serviceId, resourceId, fromDate: from, toDate: addDays(to, service.kind === "rental" ? 1 : 0) });
  return service.kind === "rental"
    ? rentalCalendar(input, rentalRule(service), from, to)
    : calendarForRange(input, from, to, serviceTiming(service));
}

export async function publicSlots(business: BusinessRow, serviceId: string, resourceId: string | null, date: string, hours?: number) {
  const [settings, service] = await Promise.all([getSettings(business.id), activeService(business, serviceId)]);
  const input = await loadEngineInput({ business, settings, serviceId, resourceId, fromDate: date, toDate: date });
  const slots =
    service.kind === "rental"
      ? rentalStartTimes(input, rentalRule(service), date, Math.max(service.min_units, hours ?? service.min_units))
      : slotsForDate(input, date, serviceTiming(service));
  return slots.map((s) => ({
    start: new Date(s.start).toISOString(),
    end: new Date(s.end).toISOString(),
    time: formatLocalTime(s.start, business.timezone),
    resourceIds: s.resourceIds,
  }));
}

export async function publicRentalQuote(business: BusinessRow, serviceId: string, resourceId: string | null, req: RentalRequest) {
  const [settings, service] = await Promise.all([getSettings(business.id), activeService(business, serviceId)]);
  if (service.kind !== "rental") throw new AppError("invalid_service", "Not a rental");
  const from = req.pickupDate ?? req.date!;
  const to = req.returnDate ?? req.date!;
  const input = await loadEngineInput({ business, settings, serviceId, resourceId, fromDate: from, toDate: addDays(to, 1) });
  const rule = rentalRule(service);
  const check = checkRental(input, rule, req);
  if (!check.ok)
    return { ok: false as const, reason: check.reason, message: check.reason === "not_available" ? "Not available for this period." : rentalErrorMessage(check.reason, rule.minUnits, rule.maxUnits), units: check.units ?? null };
  const price = servicePrice(service, check.units);
  const online = settings.payment_provider !== "none" && (settings.payment_mode === "deposit" || settings.payment_mode === "full");
  return {
    ok: true as const,
    units: check.units,
    start: new Date(check.start).toISOString(),
    end: new Date(check.end).toISOString(),
    priceCents: price,
    depositCents: service.deposit_cents,
    dueNowCents: online ? amountDueNow(settings.payment_mode, price, settings.deposit_percent, service.deposit_cents) : 0,
    resourceIds: check.resourceIds,
  };
}

/** Minimal, PII-free status for the return page after payment. */
export async function publicBookingStatus(business: BusinessRow, bookingId: string, reference: string) {
  return one<{ reference: string; status: string; payment_status: string; starts_at: Date; ends_at: Date; service: string }>(
    `SELECT b.reference, b.status, b.payment_status, b.starts_at, b.ends_at, s.name AS service
       FROM bookings b JOIN services s ON s.id = b.service_id
      WHERE b.business_id=$1 AND b.id=$2 AND b.reference=$3`,
    [business.id, bookingId, reference],
  );
}
