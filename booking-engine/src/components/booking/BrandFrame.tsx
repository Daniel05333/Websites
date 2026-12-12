import { resolveBrand, type BrandOverrides } from "@/lib/brand";
import type { Branding } from "@/lib/types";

/** Applies business branding as CSS variables to everything inside. */
export function BrandFrame({ branding, overrides, className, children }: { branding: Branding; overrides?: BrandOverrides; className?: string; children: React.ReactNode }) {
  const brand = resolveBrand(branding, overrides);
  return (
    <div style={brand.style} className={className}>
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      {brand.fontUrl && <link rel="stylesheet" href={brand.fontUrl} />}
      {children}
    </div>
  );
}
