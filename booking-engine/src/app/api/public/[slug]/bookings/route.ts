import { handler, ipOf, json, limitByIp } from "@/lib/api";
import { requirePublicBusiness } from "@/lib/public";
import { createBookingSchema } from "@/lib/validation";
import { createBooking } from "@/lib/bookings/service";
import { startPayment } from "@/lib/payments/service";
import { manageToken } from "@/lib/crypto";
import { rateLimit } from "@/lib/rate-limit";
import { AppError } from "@/lib/errors";

export const POST = handler(async (req: Request, ctx: RouteContext<"/api/public/[slug]/bookings">) => {
  await limitByIp(req, "public:book", 15, 600);
  const business = await requirePublicBusiness((await ctx.params).slug);
  const body = createBookingSchema.parse(await req.json().catch(() => ({})));
  if (body.website) throw new AppError("rejected", "Request rejected.", 400);
  await rateLimit(`public:book:email:${business.id}:${body.customer.email}`, 6, 3600);

  const idem = req.headers.get("idempotency-key");
  const result = await createBooking({
    businessId: business.id,
    serviceId: body.serviceId,
    resourceId: body.resourceId ?? null,
    start: body.start,
    rental: body.rental,
    customer: body.customer,
    notes: body.notes,
    idempotencyKey: idem && /^[A-Za-z0-9-]{16,80}$/.test(idem) ? idem : null,
    source: "online",
    actor: { type: "customer", ip: ipOf(req) },
  });

  let checkoutUrl: string | null = null;
  if (result.requiresPayment && result.booking.status === "pending") checkoutUrl = (await startPayment(business.id, result.booking.id)).checkoutUrl;

  const b = result.booking;
  return json(
    {
      booking: {
        id: b.id,
        reference: b.reference,
        status: b.status,
        paymentStatus: b.payment_status,
        start: b.starts_at,
        end: b.ends_at,
        priceCents: b.price_cents,
        amountDueNowCents: b.amount_due_now_cents,
        rentalUnits: b.rental_units,
      },
      manageUrl: `/m/${manageToken(b.id)}`,
      checkoutUrl,
    },
    { status: result.duplicate ? 200 : 201 },
  );
});
