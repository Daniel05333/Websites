import { all, one, type Queryable } from "../db";
import { getBusinessById, getSettings } from "../data/business";
import type { BookingRow, BusinessRow, CustomerRow, ResourceRow, ServiceRow, SettingsRow } from "../types";

export interface BookingContext {
  business: BusinessRow;
  settings: SettingsRow;
  booking: BookingRow;
  service: ServiceRow;
  resource: ResourceRow;
  customer: CustomerRow;
}

/** Loads a booking with everything around it, always scoped to the business. */
export async function loadBookingContext(businessId: string, bookingId: string, client?: Queryable): Promise<BookingContext | null> {
  const booking = await one<BookingRow>("SELECT * FROM bookings WHERE business_id = $1 AND id = $2", [businessId, bookingId], client);
  if (!booking) return null;
  const [business, settings, service, resource, customer] = await all(client, [
    () => getBusinessById(businessId, client),
    () => getSettings(businessId, client),
    () => one<ServiceRow>("SELECT * FROM services WHERE business_id = $1 AND id = $2", [businessId, booking.service_id], client),
    () => one<ResourceRow>("SELECT * FROM resources WHERE business_id = $1 AND id = $2", [businessId, booking.resource_id], client),
    () => one<CustomerRow>("SELECT * FROM customers WHERE business_id = $1 AND id = $2", [businessId, booking.customer_id], client),
  ] as const);
  if (!business || !service || !resource || !customer) return null;
  return { business, settings, booking, service, resource, customer };
}
