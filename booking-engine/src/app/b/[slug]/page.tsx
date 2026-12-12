import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBusinessBySlug } from "@/lib/data/business";
import { publicConfig } from "@/lib/public";
import { BookingWidget } from "@/components/booking/BookingWidget";
import { BrandFrame } from "@/components/booking/BrandFrame";

export async function generateMetadata(props: PageProps<"/b/[slug]">): Promise<Metadata> {
  const business = await getBusinessBySlug((await props.params).slug);
  return { title: business ? `Book online — ${business.name}` : "Not found" };
}

export default async function BookingPage(props: PageProps<"/b/[slug]">) {
  const { slug } = await props.params;
  const sp = await props.searchParams;
  const business = await getBusinessBySlug(slug);
  if (!business) notFound();
  const config = await publicConfig(business);
  const service = typeof sp.service === "string" ? sp.service : null;
  return (
    <BrandFrame branding={business.branding} className="min-h-screen bg-gradient-to-b from-accent/60 to-zinc-50 px-3 py-6 sm:px-6 sm:py-12">
      <BookingWidget config={config} initialServiceId={service} />
    </BrandFrame>
  );
}
