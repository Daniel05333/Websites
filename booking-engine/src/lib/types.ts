export type Role = "owner" | "admin" | "staff";
export type BookingStatus = "pending" | "confirmed" | "cancelled" | "rejected" | "expired" | "completed" | "no_show";
export type BookingPaymentStatus =
  | "not_required" | "pay_at_location" | "awaiting_payment" | "deposit_paid" | "paid" | "failed" | "refunded";
export type PaymentMode = "none" | "pay_at_location" | "deposit" | "full";
export type PaymentProviderName = "none" | "stripe" | "mollie";

export interface Branding {
  primaryColor?: string;
  secondaryColor?: string;
  radius?: number;
  font?: string;
  fontUrl?: string;
  buttonStyle?: "solid" | "outline" | "pill";
}

export interface BusinessRow {
  id: string;
  slug: string;
  name: string;
  timezone: string;
  currency: string;
  locale: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  logo_url: string | null;
  branding: Branding;
  active: boolean;
}

export interface SettingsRow {
  business_id: string;
  slot_interval_minutes: number;
  min_notice_minutes: number;
  max_advance_days: number;
  max_simultaneous: number | null;
  require_approval: boolean;
  allow_customer_cancel: boolean;
  cancel_cutoff_hours: number;
  cancellation_policy: string;
  payment_mode: PaymentMode;
  payment_provider: PaymentProviderName;
  deposit_percent: number;
  payment_hold_minutes: number;
  notify_owner_email: string | null;
  notify_owner: boolean;
  notify_employee: boolean;
  send_customer_confirmation: boolean;
  reminder_hours_before: number | null;
  email_sender_name: string | null;
  email_reply_to: string | null;
}

export interface ServiceRow {
  id: string;
  business_id: string;
  kind: "appointment" | "rental";
  name: string;
  description: string;
  image_url: string | null;
  category: string | null;
  duration_minutes: number | null;
  price_cents: number;
  buffer_before_minutes: number;
  buffer_after_minutes: number;
  rental_unit: "hour" | "day" | null;
  price_per_hour_cents: number | null;
  price_per_day_cents: number | null;
  price_per_week_cents: number | null;
  deposit_cents: number;
  min_units: number;
  max_units: number | null;
  pickup_time: string | null;
  return_time: string | null;
  allow_resource_choice: boolean;
  active: boolean;
  sort_order: number;
}

export interface ResourceRow {
  id: string;
  business_id: string;
  kind: "employee" | "asset";
  name: string;
  email: string | null;
  description: string;
  color: string;
  image_url: string | null;
  custom_hours: boolean;
  active: boolean;
  sort_order: number;
}

export interface BookingRow {
  id: string;
  business_id: string;
  reference: string;
  service_id: string;
  resource_id: string;
  customer_id: string;
  status: BookingStatus;
  payment_status: BookingPaymentStatus;
  starts_at: Date;
  ends_at: Date;
  block_start: Date;
  block_end: Date;
  price_cents: number;
  amount_due_now_cents: number;
  amount_paid_cents: number;
  currency: string;
  rental_units: number | null;
  notes: string;
  internal_notes: string;
  source: "online" | "admin";
  hold_expires_at: Date | null;
  cancelled_at: Date | null;
  cancel_reason: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface CustomerRow {
  id: string;
  business_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
}

export interface Member {
  userId: string;
  name: string;
  email: string;
  businessId: string;
  businessName: string;
  businessSlug: string;
  role: Role;
  /** For staff: the employee resource they are linked to. */
  resourceId: string | null;
  isPlatformAdmin: boolean;
}

/** SQL predicate: booking currently occupies its slot (alias b). */
export const ACTIVE_BOOKING_SQL =
  "(b.status = 'confirmed' OR (b.status = 'pending' AND (b.hold_expires_at IS NULL OR b.hold_expires_at > now())))";
