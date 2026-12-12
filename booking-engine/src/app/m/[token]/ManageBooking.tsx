"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { dict } from "@/lib/i18n";
import { Calendar } from "@/components/booking/Calendar";
import { ApiError, addDays, api, cx, dateTime, longDate, money, monthBounds, todayIn, type DayStatus, type SlotDto } from "@/components/booking/client-utils";

interface Props {
  token: string;
  canChange: boolean;
  canReschedule: boolean;
  business: { slug: string; name: string; locale: string; timezone: string; currency: string; address: string | null; phone: string | null; maxAdvanceDays: number; cancellationPolicy: string };
  booking: { reference: string; status: string; start: string; end: string; priceCents: number; service: string; serviceId: string; resource: string; resourceId: string; customerName: string };
}

export function ManageBooking({ token, canChange, canReschedule, business, booking }: Props) {
  const t = dict(business.locale);
  const router = useRouter();
  const tz = business.timezone;
  const loc = business.locale;
  const [mode, setMode] = useState<"view" | "reschedule">("view");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const today = todayIn(tz);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [days, setDays] = useState<Record<string, DayStatus> | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotDto[] | null>(null);
  const [slot, setSlot] = useState<SlotDto | null>(null);
  const base = `/api/public/${business.slug}`;

  const loadMonth = useCallback(async () => {
    setDays(null);
    const { from, to } = monthBounds(month);
    const r = await api<{ days: Record<string, DayStatus> }>(`${base}/calendar?${new URLSearchParams({ service: booking.serviceId, resource: booking.resourceId, from, to })}`).catch(() => ({ days: {} }));
    setDays(r.days);
  }, [base, month, booking.serviceId, booking.resourceId]);

  useEffect(() => {
    if (mode === "reschedule") loadMonth();
  }, [mode, loadMonth]);

  useEffect(() => {
    if (!date) return;
    setSlots(null);
    setSlot(null);
    api<{ slots: SlotDto[] }>(`${base}/slots?${new URLSearchParams({ service: booking.serviceId, resource: booking.resourceId, date })}`)
      .then((r) => setSlots(r.slots))
      .catch(() => setSlots([]));
  }, [date, base, booking.serviceId, booking.resourceId]);

  async function act(body: object) {
    setBusy(true);
    setMessage(null);
    try {
      await api(`/api/manage/${token}`, { method: "POST", body: JSON.stringify(body) });
      setMode("view");
      router.refresh();
    } catch (e) {
      setMessage(e instanceof ApiError ? (e.code === "slot_unavailable" ? t.slotTaken : e.message) : t.genericError);
    } finally {
      setBusy(false);
    }
  }

  const active = booking.status === "confirmed" || booking.status === "pending";
  return (
    <div className="mx-auto max-w-lg">
      <div className="overflow-hidden rounded-2xl bg-white shadow-xl shadow-zinc-900/5 ring-1 ring-zinc-200">
        <div className="border-b border-zinc-100 px-6 py-5">
          <div className="text-sm text-zinc-500">{business.name}</div>
          <h1 className="text-xl font-semibold tracking-tight">{t.manageBooking}</h1>
        </div>
        <div className="space-y-3 px-6 py-5 text-sm">
          <Row k={t.reference} v={<span className="font-mono">{booking.reference}</span>} />
          <Row k={t.status} v={<span className={cx("rounded-full px-2 py-0.5 text-xs font-semibold", booking.status === "confirmed" ? "bg-emerald-50 text-emerald-700" : booking.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-zinc-100 text-zinc-600")}>{t.statusLabels[booking.status] ?? booking.status}</span>} />
          <Row k={t.service} v={booking.service} />
          <Row k={t.with} v={booking.resource} />
          <Row k={t.date} v={dateTime(booking.start, loc, tz, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} />
          <Row k={t.time} v={`${dateTime(booking.start, loc, tz, { hour: "2-digit", minute: "2-digit", hour12: false })} – ${dateTime(booking.end, loc, tz, { hour: "2-digit", minute: "2-digit", hour12: false })}`} />
          <Row k={t.total} v={money(booking.priceCents, business.currency, loc)} />
          {business.address && <Row k={t.emailAddress} v={business.address} />}
        </div>

        {message && <div role="alert" className="mx-6 mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{message}</div>}

        {!active && <p className="px-6 pb-6 text-sm text-zinc-600">{booking.status === "cancelled" ? t.cancelled : ""}</p>}
        {active && !canChange && <p className="px-6 pb-6 text-sm text-zinc-600">{t.cannotChange}{business.phone ? ` ${business.phone}` : ""}</p>}

        {active && canChange && mode === "view" && (
          <div className="flex flex-wrap gap-3 border-t border-zinc-100 px-6 py-5">
            {canReschedule && (
              <button onClick={() => setMode("reschedule")} className="h-11 rounded-btn bg-brand px-5 text-sm font-semibold text-brand-fg hover:opacity-90">{t.reschedule}</button>
            )}
            <button disabled={busy} onClick={() => { if (confirm(t.cancelConfirm)) act({ action: "cancel" }); }}
              className="h-11 rounded-btn border border-zinc-300 px-5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">{t.cancelBooking}</button>
          </div>
        )}

        {active && canChange && mode === "reschedule" && (
          <div className="border-t border-zinc-100 px-6 py-5">
            <Calendar month={month} onMonthChange={setMonth} days={days} locale={loc} selected={date} onSelect={setDate}
              minMonth={today.slice(0, 7)} maxMonth={addDays(today, business.maxAdvanceDays).slice(0, 7)} labels={{ available: t.available, fullyBooked: t.fullyBooked, closed: t.closed }} />
            {date && (
              <div className="mt-5">
                <div className="mb-2 text-sm font-medium">{longDate(date, loc)}</div>
                {!slots && <div className="h-10 animate-pulse rounded bg-zinc-100" />}
                {slots?.length === 0 && <p className="text-sm text-zinc-500">{t.noSlots}</p>}
                <div className="grid grid-cols-4 gap-2">
                  {slots?.map((s) => (
                    <button key={s.start} onClick={() => setSlot(s)} aria-pressed={slot?.start === s.start}
                      className={cx("h-10 rounded-btn border text-sm tabular-nums", slot?.start === s.start ? "border-brand bg-brand text-brand-fg" : "border-zinc-200 hover:border-brand")}>{s.time}</button>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-5 flex gap-3">
              <button disabled={!slot || busy} onClick={() => act({ action: "reschedule", start: slot!.start })}
                className="h-11 rounded-btn bg-brand px-5 text-sm font-semibold text-brand-fg disabled:opacity-40">{t.saveNewTime}</button>
              <button onClick={() => setMode("view")} className="h-11 px-3 text-sm text-zinc-600">{t.back}</button>
            </div>
          </div>
        )}
      </div>
      {business.cancellationPolicy && <p className="mt-4 px-2 text-xs text-zinc-500"><span className="font-medium">{t.cancellationPolicy}:</span> {business.cancellationPolicy}</p>}
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex justify-between gap-4"><span className="text-zinc-500">{k}</span><span className="text-right font-medium text-zinc-900">{v}</span></div>;
}
