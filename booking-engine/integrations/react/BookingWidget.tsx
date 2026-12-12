// Drop-in React component for any React / Next.js website.
// Copy this file into your project. Only the public business slug is needed.
//
//   <BookingWidget baseUrl="https://bookings.example.com" businessId="your-slug" />
//   <BookingWidget baseUrl="…" businessId="your-slug" mode="button" label="Book now" />
"use client";
import { useEffect, useId, useRef, useState } from "react";

type Props = {
  baseUrl: string;
  /** The business's public slug. */
  businessId: string;
  mode?: "inline" | "button";
  label?: string;
  serviceId?: string;
  layout?: "compact" | "full";
  primary?: string;
  secondary?: string;
  radius?: number;
  font?: string;
  className?: string;
};

function embedUrl(p: Props, frame: string) {
  const q = new URLSearchParams({ frame, layout: p.layout ?? "compact" });
  if (p.primary) q.set("primary", p.primary.replace("#", ""));
  if (p.secondary) q.set("secondary", p.secondary.replace("#", ""));
  if (p.radius != null) q.set("radius", String(p.radius));
  if (p.font) q.set("font", p.font);
  if (p.serviceId) q.set("service", p.serviceId);
  return `${p.baseUrl.replace(/\/$/, "")}/embed/${encodeURIComponent(p.businessId)}?${q}`;
}

function Frame({ props, fill, onClose }: { props: Props; fill?: boolean; onClose?: () => void }) {
  const frame = `bk-${useId().replace(/:/g, "")}`;
  const [height, setHeight] = useState(560);
  useEffect(() => {
    const origin = new URL(props.baseUrl).origin;
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== origin || e.data?.frame !== frame) return;
      if (e.data.type === "bk:height" && typeof e.data.height === "number") setHeight(Math.max(300, Math.min(e.data.height + 4, 6000)));
      if (e.data.type === "bk:close") onClose?.();
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [props.baseUrl, frame, onClose]);
  return (
    <iframe title="Online booking" src={embedUrl(props, frame)} allow="payment"
      style={{ display: "block", width: "100%", border: 0, background: "transparent", height: fill ? "100%" : height }} />
  );
}

export function BookingWidget(props: Props) {
  const [open, setOpen] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.style.overflow = prev; };
  }, [open]);

  if (props.mode !== "button") return <div className={props.className}><Frame props={props} /></div>;
  return (
    <>
      <button type="button" className={props.className} onClick={() => setOpen(true)}>{props.label ?? "Book now"}</button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Online booking" onClick={(e) => e.target === e.currentTarget && setOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 2147483646, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(9,9,11,.55)" }}>
          <div style={{ position: "relative", width: "100%", maxWidth: props.layout === "full" ? 960 : 560, height: "min(760px, 94vh)", background: "#fff", borderRadius: 18, overflow: "hidden" }}>
            <Frame props={props} fill onClose={() => setOpen(false)} />
            <button ref={close} type="button" aria-label="Close" onClick={() => setOpen(false)}
              style={{ position: "absolute", top: 10, right: 10, width: 36, height: 36, border: 0, borderRadius: 999, background: "#f4f4f5", cursor: "pointer", fontSize: 18 }}>×</button>
          </div>
        </div>
      )}
    </>
  );
}

export default BookingWidget;
