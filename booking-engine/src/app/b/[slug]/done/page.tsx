import { notFound } from "next/navigation";
import { getBusinessBySlug } from "@/lib/data/business";
import { BrandFrame } from "@/components/booking/BrandFrame";
import { PaymentReturn } from "./PaymentReturn";

export const metadata = { robots: { index: false } };

export default async function DonePage(props: PageProps<"/b/[slug]/done">) {
  const { slug } = await props.params;
  const sp = await props.searchParams;
  const business = await getBusinessBySlug(slug);
  if (!business || typeof sp.booking !== "string" || typeof sp.ref !== "string") notFound();
  return (
    <BrandFrame branding={business.branding} className="grid min-h-screen place-items-center bg-zinc-50 px-4">
      <PaymentReturn slug={slug} bookingId={sp.booking} reference={sp.ref} businessName={business.name} locale={business.locale} timezone={business.timezone} />
    </BrandFrame>
  );
}
