// Turns business branding (+ optional embed overrides) into safe CSS variables.
import type { Branding } from "./types";

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const FONT = /^[A-Za-z0-9 ,'"-]{1,80}$/;

function expand(hex: string) {
  const h = hex.slice(1);
  return h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
}

/** Black or white text, whichever contrasts better with the background. */
export function contrastText(hex: string): string {
  const h = expand(hex);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.4 ? "#111111" : "#ffffff";
}

export interface BrandOverrides {
  primary?: string | null;
  secondary?: string | null;
  radius?: string | null;
  font?: string | null;
}

export function resolveBrand(branding: Branding, o: BrandOverrides = {}) {
  const primary = [o.primary && `#${o.primary.replace(/^#/, "")}`, branding.primaryColor].find((c) => c && HEX.test(c)) ?? "#18181b";
  const secondary = [o.secondary && `#${o.secondary.replace(/^#/, "")}`, branding.secondaryColor].find((c) => c && HEX.test(c)) ?? "#f4f4f5";
  const radiusNum = Number(o.radius ?? branding.radius ?? 12);
  const radius = Number.isFinite(radiusNum) ? Math.min(Math.max(radiusNum, 0), 28) : 12;
  const font = [o.font, branding.font].find((f) => f && FONT.test(f)) ?? null;
  const buttonStyle = branding.buttonStyle ?? "solid";
  return {
    style: {
      "--bk-primary": primary,
      "--bk-primary-fg": contrastText(primary),
      "--bk-secondary": secondary,
      "--bk-secondary-fg": contrastText(secondary),
      "--bk-radius": `${radius}px`,
      "--bk-btn-radius": buttonStyle === "pill" ? "999px" : `${radius}px`,
      ...(font ? { "--bk-font": font } : {}),
    } as Record<string, string>,
    buttonStyle,
    fontUrl: branding.fontUrl && /^https:\/\/fonts\.googleapis\.com\//.test(branding.fontUrl) ? branding.fontUrl : null,
  };
}
