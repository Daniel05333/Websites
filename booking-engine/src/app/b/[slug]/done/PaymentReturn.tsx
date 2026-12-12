"use client";
import { useEffect, useState } from "react";
import { dict } from "@/lib/i18n";
import { api, dateTime } from "@/components/booking/client-utils";

type Status = { reference: string; status: string; payment_status: string; starts_at: string; service: string };

/** Shows the verified booking state after returning from the payment provider. */
export function PaymentReturn({ slug, bookingId, reference, businessName, locale, timezone }: { slug: string; bookingId: string; reference: string; businessName: string; locale: string; timezone: string }) {
  const t = dict(locale);
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let stop = false;
    let tries = 0;
    async function poll() {
      try {
        const r = await api<{ status: Status }>(`/api/public/${slug}/status?${new URLSearchParams({ booking: bookingId, ref: reference })}`);
        if (stop) return;
        setStatus(r.status);
        if (r.status.payment_status === "awaiting_payment" && tries++ < 40) setTimeout(poll, 3000);
      } catch {
        if (!stop) setError(true);
      }
    }
    poll();
    return () => {
      stop = true;
    };
  }, [slug, bookingId, reference]);

  const paid = status && ["paid", "deposit_paid"].includes(status.payment_status);
  const failed = status && (status.payment_status === "failed" || status.status === "expired");
  return (
    <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl shadow-zinc-900/5 ring-1 ring-zinc-200" aria-live="polite">
      <div className="mb-1 text-sm font-medium text-zinc-500">{businessName}</div>
      {error && <p className="text-red-600">{t.genericError}</p>}
      {!status && !error && <p className="text-zinc-500">{t.awaitingPayment}</p>}
      {status && !paid && !failed && <p className="text-lg font-semibold">{t.awaitingPayment}</p>}
      {failed && <p className="text-lg font-semibold text-red-600">{t.paymentFailed}</p>}
      {paid && (
        <>
          <div className="mx-auto my-4 grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
          </div>
          <h1 className="text-xl font-semibold">{status.status === "confirmed" ? t.bookingConfirmed : t.bookingPending}</h1>
          <p className="mt-2 text-sm text-zinc-600">{status.service} · {dateTime(status.starts_at, locale, timezone, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false })}</p>
        </>
      )}
      <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full bg-zinc-100 px-4 py-1.5 text-sm">
        <span className="text-zinc-500">{t.reference}</span><span className="font-mono font-semibold">{reference}</span>
      </div>
      {failed && <a href={`/b/${slug}`} className="mt-6 block text-sm font-medium text-brand">{t.bookAnother}</a>}
    </div>
  );
}
