import { notFound } from "next/navigation";
import { verifyManageToken } from "@/lib/crypto";
import { one } from "@/lib/db";
import { loadBookingContext } from "@/lib/bookings/context";
import { customerMayChange } from "@/lib/bookings/service";
import { BrandFrame } from "@/components/booking/BrandFrame";
import { ManageBooking } from "./ManageBooking";

export const metadata = { title: "Your booking", robots: { index: false } };

export default async function ManagePage(props: PageProps<"/m/[token]">) {
  const { token } = await props.params;
  const id = verifyManageToken(token);
  if (!id) notFound();
  const row = await one<{ business_id: string }>("SELECT business_id FROM bookings WHERE id=$1", [id]);
  if (!row) notFound();
  const ctx = await loadBookingContext(row.business_id, id);
  if (!ctx) notFound();
  const { business, booking, service, resource, customer, settings } = ctx;
  return (
    <BrandFrame branding={business.branding} className="min-h-screen bg-zinc-50 px-4 py-10">
      <ManageBooking
        token={token}
        canChange={customerMayChange(booking, settings)}
        canReschedule={service.kind === "appointment"}
        business={{ slug: business.slug, name: business.name, locale: business.locale, timezone: business.timezone, currency: business.currency, address: business.address, phone: business.phone, maxAdvanceDays: settings.max_advance_days, cancellationPolicy: settings.cancellation_policy }}
        booking={{
          reference: booking.reference,
          status: booking.status,
          start: booking.starts_at.toISOString(),
          end: booking.ends_at.toISOString(),
          priceCents: booking.price_cents,
          service: service.name,
          serviceId: service.id,
          resource: resource.name,
          resourceId: resource.id,
          customerName: `${customer.first_name} ${customer.last_name}`,
        }}
      />
    </BrandFrame>
  );
}
