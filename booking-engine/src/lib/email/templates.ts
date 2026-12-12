// Default email templates. Owners can override subject/body per type in the
// dashboard (email_templates table). Bodies are plain text with {{placeholders}};
// a details block and a branded layout are added automatically.
import { lang } from "../i18n";

export type Audience = "customer" | "owner" | "employee";

export const EMAIL_TYPES = {
  booking_confirmed_customer: { audience: "customer", label: "Booking confirmed (customer)" },
  booking_pending_customer: { audience: "customer", label: "Booking request received, awaiting approval (customer)" },
  booking_new_owner: { audience: "owner", label: "New booking (owner)" },
  booking_request_owner: { audience: "owner", label: "New booking request needing approval (owner)" },
  booking_new_employee: { audience: "employee", label: "New booking (employee)" },
  booking_cancelled_customer: { audience: "customer", label: "Booking cancelled (customer)" },
  booking_cancelled_owner: { audience: "owner", label: "Booking cancelled (owner)" },
  booking_rescheduled_customer: { audience: "customer", label: "Booking rescheduled (customer)" },
  booking_rescheduled_owner: { audience: "owner", label: "Booking rescheduled (owner)" },
  booking_reminder_customer: { audience: "customer", label: "Reminder before the appointment (customer)" },
  booking_rejected_customer: { audience: "customer", label: "Booking request declined (customer)" },
  payment_confirmed_customer: { audience: "customer", label: "Payment received (customer)" },
  payment_late_owner: { audience: "owner", label: "Payment received after the slot was released (owner)" },
} as const satisfies Record<string, { audience: Audience; label: string }>;

export type EmailType = keyof typeof EMAIL_TYPES;

export const PLACEHOLDERS = [
  "business_name", "business_phone", "business_email", "address",
  "customer_name", "customer_first_name", "customer_email", "customer_phone",
  "service", "resource", "date", "time", "end_time", "duration", "price",
  "reference", "notes", "manage_url", "cancellation_policy", "reason", "amount_paid",
] as const;

type Template = { subject: string; body: string };

const en: Record<EmailType, Template> = {
  booking_confirmed_customer: {
    subject: "Your booking is confirmed!",
    body: "Hi {{customer_first_name}},\n\nThank you for booking with {{business_name}}. Your booking for {{service}} on {{date}} at {{time}} is confirmed.\n\nNeed to cancel or reschedule? Use the button below.\n\n{{cancellation_policy}}\n\nSee you soon,\n{{business_name}}",
  },
  booking_pending_customer: {
    subject: "We received your booking request",
    body: "Hi {{customer_first_name}},\n\nThanks for your request for {{service}} on {{date}} at {{time}}. {{business_name}} will review it and you'll get another email as soon as it's confirmed.\n\n{{business_name}}",
  },
  booking_new_owner: {
    subject: "New booking received!",
    body: "{{customer_name}} booked {{service}} with {{resource}} on {{date}} at {{time}}.",
  },
  booking_request_owner: {
    subject: "New booking request — approval needed",
    body: "{{customer_name}} requested {{service}} with {{resource}} on {{date}} at {{time}}. Confirm or decline it in your dashboard.",
  },
  booking_new_employee: {
    subject: "New booking: {{service}} on {{date}} at {{time}}",
    body: "You have a new booking: {{service}} with {{customer_name}} on {{date}} at {{time}}.",
  },
  booking_cancelled_customer: {
    subject: "Your booking has been cancelled",
    body: "Hi {{customer_first_name}},\n\nYour booking for {{service}} on {{date}} at {{time}} has been cancelled.\n\n{{reason}}\n\nWe hope to see you another time.\n{{business_name}}",
  },
  booking_cancelled_owner: {
    subject: "Booking cancelled: {{reference}}",
    body: "The booking of {{customer_name}} for {{service}} on {{date}} at {{time}} was cancelled.\n\n{{reason}}",
  },
  booking_rescheduled_customer: {
    subject: "Your booking has been moved",
    body: "Hi {{customer_first_name}},\n\nYour booking for {{service}} has been moved to {{date}} at {{time}}.\n\n{{business_name}}",
  },
  booking_rescheduled_owner: {
    subject: "Booking rescheduled: {{reference}}",
    body: "The booking of {{customer_name}} for {{service}} has been moved to {{date}} at {{time}} with {{resource}}.",
  },
  booking_reminder_customer: {
    subject: "Reminder: {{service}} on {{date}} at {{time}}",
    body: "Hi {{customer_first_name}},\n\nThis is a friendly reminder of your booking at {{business_name}} on {{date}} at {{time}}.\n\nCan't make it? Please let us know in time using the button below.",
  },
  booking_rejected_customer: {
    subject: "Your booking request could not be accepted",
    body: "Hi {{customer_first_name}},\n\nUnfortunately {{business_name}} could not accept your request for {{service}} on {{date}} at {{time}}.\n\n{{reason}}\n\nFeel free to choose another time.",
  },
  payment_confirmed_customer: {
    subject: "Payment received for {{reference}}",
    body: "Hi {{customer_first_name}},\n\nWe received your payment of {{amount_paid}} for {{service}} on {{date}} at {{time}}. Thank you!",
  },
  payment_late_owner: {
    subject: "Action needed: payment received for released slot {{reference}}",
    body: "{{customer_name}} paid {{amount_paid}} for {{service}} on {{date}} at {{time}}, but the payment arrived after the reservation hold expired and the slot was no longer free. Please contact the customer to reschedule or refund.",
  },
};

const nl: Record<EmailType, Template> = {
  booking_confirmed_customer: {
    subject: "Je afspraak is bevestigd!",
    body: "Hoi {{customer_first_name}},\n\nBedankt voor je boeking bij {{business_name}}. Je afspraak voor {{service}} op {{date}} om {{time}} is bevestigd.\n\nWil je annuleren of verzetten? Gebruik de knop hieronder.\n\n{{cancellation_policy}}\n\nTot snel,\n{{business_name}}",
  },
  booking_pending_customer: {
    subject: "We hebben je aanvraag ontvangen",
    body: "Hoi {{customer_first_name}},\n\nBedankt voor je aanvraag voor {{service}} op {{date}} om {{time}}. {{business_name}} bekijkt je aanvraag; je krijgt een e-mail zodra hij is bevestigd.\n\n{{business_name}}",
  },
  booking_new_owner: {
    subject: "Nieuwe boeking ontvangen!",
    body: "{{customer_name}} heeft {{service}} bij {{resource}} geboekt op {{date}} om {{time}}.",
  },
  booking_request_owner: {
    subject: "Nieuwe aanvraag — goedkeuring nodig",
    body: "{{customer_name}} vraagt {{service}} aan bij {{resource}} op {{date}} om {{time}}. Bevestig of wijs af in je dashboard.",
  },
  booking_new_employee: {
    subject: "Nieuwe afspraak: {{service}} op {{date}} om {{time}}",
    body: "Je hebt een nieuwe afspraak: {{service}} met {{customer_name}} op {{date}} om {{time}}.",
  },
  booking_cancelled_customer: {
    subject: "Je afspraak is geannuleerd",
    body: "Hoi {{customer_first_name}},\n\nJe afspraak voor {{service}} op {{date}} om {{time}} is geannuleerd.\n\n{{reason}}\n\nHopelijk tot een volgende keer.\n{{business_name}}",
  },
  booking_cancelled_owner: {
    subject: "Afspraak geannuleerd: {{reference}}",
    body: "De afspraak van {{customer_name}} voor {{service}} op {{date}} om {{time}} is geannuleerd.\n\n{{reason}}",
  },
  booking_rescheduled_customer: {
    subject: "Je afspraak is verzet",
    body: "Hoi {{customer_first_name}},\n\nJe afspraak voor {{service}} is verzet naar {{date}} om {{time}}.\n\n{{business_name}}",
  },
  booking_rescheduled_owner: {
    subject: "Afspraak verzet: {{reference}}",
    body: "De afspraak van {{customer_name}} voor {{service}} is verzet naar {{date}} om {{time}} bij {{resource}}.",
  },
  booking_reminder_customer: {
    subject: "Herinnering: {{service}} op {{date}} om {{time}}",
    body: "Hoi {{customer_first_name}},\n\nEven een herinnering aan je afspraak bij {{business_name}} op {{date}} om {{time}}.\n\nKun je niet? Laat het ons op tijd weten via de knop hieronder.",
  },
  booking_rejected_customer: {
    subject: "Je aanvraag kon helaas niet worden geaccepteerd",
    body: "Hoi {{customer_first_name}},\n\nHelaas kan {{business_name}} je aanvraag voor {{service}} op {{date}} om {{time}} niet accepteren.\n\n{{reason}}\n\nKies gerust een ander moment.",
  },
  payment_confirmed_customer: {
    subject: "Betaling ontvangen voor {{reference}}",
    body: "Hoi {{customer_first_name}},\n\nWe hebben je betaling van {{amount_paid}} ontvangen voor {{service}} op {{date}} om {{time}}. Bedankt!",
  },
  payment_late_owner: {
    subject: "Actie nodig: betaling ontvangen voor vrijgegeven tijdslot {{reference}}",
    body: "{{customer_name}} heeft {{amount_paid}} betaald voor {{service}} op {{date}} om {{time}}, maar de betaling kwam binnen nadat de reservering was verlopen en het tijdslot niet meer vrij was. Neem contact op met de klant om te verzetten of terug te betalen.",
  },
};

export function defaultTemplate(type: EmailType, locale: string): Template {
  return (lang(locale) === "nl" ? nl : en)[type];
}
