import { z } from "zod";

// Strip control characters (keep newlines/tabs in multi-line fields).
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
export const text = (max: number) => z.string().max(max * 2).transform(clean).pipe(z.string().max(max));
export const requiredText = (max: number) => text(max).pipe(z.string().min(1, "Required"));

export const uuid = z.string().uuid();
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
export const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$|^24:00$/, "Expected HH:mm");
export const email = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address"));
export const phone = z.string().trim().max(30).regex(/^\+?[0-9 ()./-]{6,25}$/, "Enter a valid phone number");

export const customerSchema = z.object({
  firstName: requiredText(80),
  lastName: requiredText(80),
  email,
  phone,
});

export const rentalSchema = z.object({
  pickupDate: isoDate.optional(),
  returnDate: isoDate.optional(),
  date: isoDate.optional(),
  startTime: hhmm.optional(),
  hours: z.coerce.number().int().min(1).max(24 * 14).optional(),
});

export const createBookingSchema = z.object({
  serviceId: uuid,
  resourceId: uuid.nullish(),
  start: z.iso.datetime({ offset: true }).optional(),
  rental: rentalSchema.optional(),
  customer: customerSchema,
  notes: text(1000).optional().default(""),
  // honeypot: real people never fill this hidden field
  website: z.string().max(0).optional(),
});

export const rescheduleSchema = z.object({
  start: z.iso.datetime({ offset: true }).optional(),
  rental: rentalSchema.optional(),
  resourceId: uuid.nullish(),
});
