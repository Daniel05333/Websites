import { notFound } from "next/navigation";
import { getBusinessBySlug } from "@/lib/data/business";
import { publicConfig } from "@/lib/public";
import { BookingWidget } from "@/components/booking/BookingWidget";
import { BrandFrame } from "@/components/booking/BrandFrame";

export const metadata = { robots: { index: false } };

/**
 * Iframe target used by /widget.js. Query parameters let the host website
 * pass its own look: primary, secondary (hex without #), radius (px), font,
 * layout=compact|full, service=<id>, frame=<id for auto-height messages>.
 */
export default async function EmbedPage(props: PageProps<"/embed/[slug]">) {
  const { slug } = await props.params;
  const sp = await props.searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : null);
  const business = await getBusinessBySlug(slug);
  if (!business) notFound();
  const config = await publicConfig(business);
  return (
    <BrandFrame branding={business.branding} overrides={{ primary: str("primary"), secondary: str("secondary"), radius: str("radius"), font: str("font") }}
      className="bg-transparent p-1">
      <style>{`html,body{background:transparent!important}`}</style>
      <BookingWidget config={config} embedded compact={str("layout") !== "full"} frameId={str("frame")} initialServiceId={str("service")} />
    </BrandFrame>
  );
}
