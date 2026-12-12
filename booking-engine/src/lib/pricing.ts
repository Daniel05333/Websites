// Price calculation. Integers in cents only; never floats for money.

export interface PricedService {
  kind: "appointment" | "rental";
  price_cents: number;
  rental_unit: "hour" | "day" | null;
  price_per_hour_cents: number | null;
  price_per_day_cents: number | null;
  price_per_week_cents: number | null;
  deposit_cents: number;
}

export function rentalPrice(service: PricedService, units: number): number {
  if (service.rental_unit === "hour") return units * (service.price_per_hour_cents ?? 0);
  const day = service.price_per_day_cents ?? 0;
  const week = service.price_per_week_cents;
  if (!week) return units * day;
  const weeks = Math.floor(units / 7);
  const rest = units % 7;
  // the remaining days never cost more than another full week
  return weeks * week + Math.min(rest * day, week);
}

export function servicePrice(service: PricedService, units: number | null): number {
  return service.kind === "rental" ? rentalPrice(service, units ?? 1) : service.price_cents;
}

export type PaymentMode = "none" | "pay_at_location" | "deposit" | "full";

/** What the customer pays online now. Rental security deposits are collected with online payments. */
export function amountDueNow(mode: PaymentMode, price: number, depositPercent: number, securityDeposit: number): number {
  if (mode === "full") return price + securityDeposit;
  if (mode === "deposit") return Math.ceil((price * depositPercent) / 100) + securityDeposit;
  return 0;
}

export function formatMoney(cents: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
}
