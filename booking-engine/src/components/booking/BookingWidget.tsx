"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dict } from "@/lib/i18n";
import { Calendar } from "./Calendar";
import {
  ApiError, addDays, api, cx, dateTime, durationLabel, longDate, money, monthBounds, shortDate, todayIn,
  type DayStatus, type PublicConfig, type PublicService, type SlotDto,
} from "./client-utils";

type Step = "service" | "resource" | "when" | "details" | "review" | "done";

interface Quote {
  ok: boolean;
  units?: number | null;
  start?: string;
  end?: string;
  priceCents?: number;
  depositCents?: number;
  dueNowCents?: number;
  message?: string;
}

interface Result {
  booking: { id: string; reference: string; status: string; paymentStatus: string; start: string; end: string; priceCents: number; amountDueNowCents: number };
  manageUrl: string;
  checkoutUrl: string | null;
}

interface Props {
  config: PublicConfig;
  compact?: boolean;
  embedded?: boolean;
  frameId?: string | null;
  initialServiceId?: string | null;
}

const emptyCustomer = { firstName: "", lastName: "", email: "", phone: "", notes: "" };

export function BookingWidget({ config, compact = false, embedded = false, frameId = null, initialServiceId = null }: Props) {
  const { business, settings } = config;
  const t = dict(business.locale);
  const loc = business.locale;
  const tz = business.timezone;
  const base = `/api/public/${business.slug}`;
  const fmt = (c: number) => money(c, business.currency, loc);

  const initial = config.services.find((s) => s.id === initialServiceId) ?? null;
  const [step, setStep] = useState<Step>(initial ? "resource" : "service");
  const [service, setService] = useState<PublicService | null>(initial);
  const [resourceId, setResourceId] = useState<string | null>(null);
  const today = todayIn(tz);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [days, setDays] = useState<Record<string, DayStatus> | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotDto[] | null>(null);
  const [slot, setSlot] = useState<SlotDto | null>(null);
  const [returnDate, setReturnDate] = useState<string | null>(null);
  const [hours, setHours] = useState<number>(1);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [customer, setCustomer] = useState(emptyCustomer);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const idemKey = useRef<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const isRental = service?.kind === "rental";
  const dayRental = isRental && service?.rentalUnit === "day";
  const serviceResources = useMemo(
    () => config.resources.filter((r) => service?.resourceIds.includes(r.id)),
    [config.resources, service],
  );
  const resource = config.resources.find((r) => r.id === (slot?.resourceIds.length === 1 ? slot.resourceIds[0] : resourceId)) ?? null;
  const maxMonth = addDays(today, settings.maxAdvanceDays).slice(0, 7);

  // ── auto-height for iframes ──
  useEffect(() => {
    if (!embedded || typeof window === "undefined" || window.parent === window) return;
    const post = () => window.parent.postMessage({ type: "bk:height", frame: frameId, height: document.documentElement.scrollHeight }, "*");
    const ro = new ResizeObserver(post);
    ro.observe(document.body);
    post();
    // Escape inside the iframe closes the host page's popup (key events don't cross frames)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && window.parent.postMessage({ type: "bk:close", frame: frameId }, "*");
    document.addEventListener("keydown", onKey);
    return () => {
      ro.disconnect();
      document.removeEventListener("keydown", onKey);
    };
  }, [embedded, frameId]);

  // Move focus to the new step's title for screen readers, but never on first load:
  // an embedded widget must not steal focus from the host page.
  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    rootRef.current?.querySelector<HTMLElement>("[data-step-title]")?.focus({ preventScroll: compact });
  }, [step, compact]);

  // ── month availability ──
  const monthRequest = useRef(0);
  const loadMonth = useCallback(async () => {
    if (!service) return;
    const req = ++monthRequest.current;
    setDays(null);
    const { from, to } = monthBounds(month);
    const qs = new URLSearchParams({ service: service.id, from, to, ...(resourceId ? { resource: resourceId } : {}) });
    try {
      const r = await api<{ days: Record<string, DayStatus> }>(`${base}/calendar?${qs}`);
      if (req !== monthRequest.current) return;
      setDays(r.days);
    } catch {
      if (req !== monthRequest.current) return;
      setDays({});
      setNotice(t.genericError);
    }
  }, [service, month, resourceId, base, t.genericError]);

  useEffect(() => {
    if (step === "when") loadMonth();
  }, [step, loadMonth]);

  // ── slots for the chosen day (appointments + hourly rentals), live-refreshed ──
  const slotRequest = useRef(0);
  const loadSlots = useCallback(async (silent = false) => {
    if (!service || !date || dayRental) return;
    // only the latest request may update the list (fast date clicks, polling)
    const req = ++slotRequest.current;
    if (!silent) setSlots(null);
    const qs = new URLSearchParams({ service: service.id, date, ...(resourceId ? { resource: resourceId } : {}), ...(isRental ? { hours: String(hours) } : {}) });
    try {
      const r = await api<{ slots: SlotDto[] }>(`${base}/slots?${qs}`);
      if (req !== slotRequest.current) return;
      setSlots(r.slots);
      setSlot((current) => {
        if (current && !r.slots.some((s) => s.start === current.start)) {
          setNotice(t.slotTaken);
          return null;
        }
        return current ? r.slots.find((s) => s.start === current.start) ?? null : null;
      });
    } catch {
      if (!silent && req === slotRequest.current) setSlots([]);
    }
  }, [service, date, resourceId, base, dayRental, isRental, hours, t.slotTaken]);

  useEffect(() => {
    if (step !== "when" || !date) return;
    loadSlots();
    const id = setInterval(() => loadSlots(true), 30_000);
    const onFocus = () => loadSlots(true);
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [step, date, loadSlots]);

  // ── rental quote (day rentals) ──
  useEffect(() => {
    if (!service || !dayRental || !date || !returnDate) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    const qs = new URLSearchParams({ service: service.id, pickupDate: date, returnDate, ...(resourceId ? { resource: resourceId } : {}) });
    api<Quote>(`${base}/rental-quote?${qs}`).then((q) => !cancelled && setQuote(q)).catch(() => !cancelled && setQuote({ ok: false, message: t.genericError }));
    return () => {
      cancelled = true;
    };
  }, [service, dayRental, date, returnDate, resourceId, base, t.genericError]);

  // ── pricing summary ──
  const price = useMemo(() => {
    if (!service) return null;
    if (service.kind === "appointment") return { total: service.priceCents, deposit: 0 };
    if (dayRental) return quote?.ok ? { total: quote.priceCents!, deposit: quote.depositCents! } : null;
    return { total: hours * (service.pricePerHourCents ?? 0), deposit: service.depositCents };
  }, [service, dayRental, quote, hours]);
  const dueNow = useMemo(() => {
    if (!price || !settings.onlinePayment) return 0;
    if (settings.paymentMode === "full") return price.total + price.deposit;
    return Math.ceil((price.total * settings.depositPercent) / 100) + price.deposit;
  }, [price, settings]);

  // ── navigation ──
  function chooseService(s: PublicService) {
    setService(s);
    setResourceId(null);
    setDate(null);
    setSlot(null);
    setReturnDate(null);
    setHours(Math.max(1, s.minUnits));
    setNotice(null);
    const choice = s.allowResourceChoice && s.resourceIds.length > 1;
    setStep(choice ? "resource" : "when");
  }
  useEffect(() => {
    // deep-linked service without a resource choice skips straight on
    if (step === "resource" && service && !(service.allowResourceChoice && service.resourceIds.length > 1)) setStep("when");
  }, [step, service]);

  function pickDate(d: string) {
    setNotice(null);
    if (dayRental) {
      if (!date || returnDate || d < date) {
        setDate(d);
        setReturnDate(null);
      } else setReturnDate(d);
      return;
    }
    setDate(d);
    setSlot(null);
  }

  const whenComplete = dayRental ? !!(date && returnDate && quote?.ok) : !!slot;

  async function submit() {
    if (!service || submitting) return;
    setSubmitting(true);
    setNotice(null);
    idemKey.current ??= crypto.randomUUID();
    const body = {
      serviceId: service.id,
      resourceId,
      ...(dayRental
        ? { rental: { pickupDate: date, returnDate } }
        : isRental
          ? { rental: { date, startTime: slot!.time, hours } }
          : { start: slot!.start }),
      customer: { firstName: customer.firstName, lastName: customer.lastName, email: customer.email, phone: customer.phone },
      notes: customer.notes,
      website: (document.getElementById("bk-website") as HTMLInputElement | null)?.value ?? "",
    };
    try {
      const r = await api<Result>(`${base}/bookings`, { method: "POST", body: JSON.stringify(body), headers: { "Idempotency-Key": idemKey.current } });
      setResult(r);
      setStep("done");
      if (r.checkoutUrl && !embedded) window.location.assign(r.checkoutUrl);
    } catch (e) {
      idemKey.current = null;
      if (e instanceof ApiError && e.code === "slot_unavailable") {
        setSlot(null);
        setReturnDate(null);
        setNotice(t.slotTaken);
        setStep("when");
        loadMonth();
        loadSlots();
      } else if (e instanceof ApiError && e.code === "validation" && e.details) {
        const errs: Record<string, string> = {};
        for (const d of e.details) errs[d.path.replace(/^customer\./, "")] = d.message;
        setFieldErrors(errs);
        setStep("details");
      } else setNotice(e instanceof ApiError ? e.message : t.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  function validateDetails() {
    const errs: Record<string, string> = {};
    if (!customer.firstName.trim()) errs.firstName = t.required;
    if (!customer.lastName.trim()) errs.lastName = t.required;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) errs.email = t.invalidEmail;
    if (!/^\+?[0-9 ()./-]{6,25}$/.test(customer.phone.trim())) errs.phone = t.invalidPhone;
    setFieldErrors(errs);
    if (Object.keys(errs).length === 0) setStep("review");
  }

  function reset() {
    setStep("service");
    setService(null);
    setResourceId(null);
    setDate(null);
    setSlot(null);
    setReturnDate(null);
    setResult(null);
    setQuote(null);
    setNotice(null);
    idemKey.current = null;
  }

  const steps: { key: Step; label: string }[] = [
    { key: "service", label: t.service },
    { key: "when", label: dayRental ? t.date : t.time },
    { key: "details", label: t.yourDetails },
    { key: "review", label: t.confirm },
  ];
  const stepIndex = step === "resource" ? 0 : step === "done" ? 4 : steps.findIndex((s) => s.key === step);
  const back: Partial<Record<Step, Step>> = {
    resource: "service",
    when: service?.allowResourceChoice && (service?.resourceIds.length ?? 0) > 1 ? "resource" : "service",
    details: "when",
    review: "details",
  };

  // ── summary ──
  const whenText = (() => {
    if (dayRental && date)
      return returnDate ? `${longDate(date, loc)} → ${longDate(returnDate, loc)}` : longDate(date, loc);
    if (slot) return `${dateTime(slot.start, loc, tz, { weekday: "long", day: "numeric", month: "long" })}, ${slot.time}–${dateTime(slot.end, loc, tz, { hour: "2-digit", minute: "2-digit", hour12: false })}`;
    return null;
  })();

  const summary = service && step !== "done" && (
    <div className="space-y-3 text-sm">
      <SummaryRow label={t.service} value={service.name} />
      {resource && <SummaryRow label={resource.kind === "asset" ? t.unit : t.with} value={resource.name} />}
      {!resource && resourceId === null && serviceResources.length > 1 && step !== "service" && step !== "resource" && <SummaryRow label={t.with} value={t.anyResource} />}
      {whenText && <SummaryRow label={t.date} value={whenText} />}
      {service.kind === "appointment" && service.durationMinutes && <SummaryRow label={t.duration} value={durationLabel(service.durationMinutes, t)} />}
      {isRental && dayRental && quote?.ok && <SummaryRow label={t.duration} value={`${quote.units} ${quote.units === 1 ? t.day : t.days}`} />}
      {isRental && !dayRental && <SummaryRow label={t.duration} value={`${hours} ${t.hoursShort}`} />}
      {price && (
        <div className="border-t border-zinc-200 pt-3">
          <div className="flex items-baseline justify-between font-semibold text-zinc-900"><span>{t.total}</span><span>{fmt(price.total)}</span></div>
          {price.deposit > 0 && <div className="mt-1 flex justify-between text-zinc-500"><span>{t.securityDeposit}</span><span>{fmt(price.deposit)}</span></div>}
          {dueNow > 0 ? (
            <div className="mt-1 flex justify-between text-zinc-500"><span>{t.dueNow}</span><span>{fmt(dueNow)}</span></div>
          ) : settings.paymentMode === "pay_at_location" ? (
            <div className="mt-1 text-zinc-500">{t.payAtLocation}</div>
          ) : null}
        </div>
      )}
    </div>
  );

  return (
    <div ref={rootRef} className={cx("mx-auto w-full", compact ? "max-w-xl" : "max-w-5xl")}>
      <div className={cx("overflow-hidden rounded-[calc(var(--bk-radius)+6px)] bg-white", embedded ? "ring-1 ring-zinc-200" : "shadow-xl shadow-zinc-900/5 ring-1 ring-zinc-200")}>
        {/* header */}
        <div className="flex items-center gap-3 border-b border-zinc-100 px-5 py-4 sm:px-7">
          {business.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={business.logoUrl} alt="" className="size-9 rounded-full object-cover ring-1 ring-zinc-200" />
          ) : (
            <div className="grid size-9 place-items-center rounded-full bg-brand text-sm font-bold text-brand-fg">{business.name.slice(0, 1)}</div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold text-zinc-900">{business.name}</div>
            {!compact && business.address && <div className="truncate text-xs text-zinc-500">{business.address}</div>}
          </div>
          {step !== "done" && (
            <ol className="hidden items-center gap-1.5 sm:flex" aria-label="Progress">
              {steps.map((s, i) => (
                <li key={s.key} className={cx("h-1.5 rounded-full transition-all", i <= stepIndex ? "w-6 bg-brand" : "w-3 bg-zinc-200")} title={s.label} />
              ))}
            </ol>
          )}
        </div>

        <div className={cx("grid", !compact && step !== "done" && "lg:grid-cols-[1fr_300px]")}>
          <div className="min-w-0 px-5 py-6 sm:px-7">
            {notice && (
              <div role="alert" className="bk-in mb-4 flex items-start gap-2 rounded-brand border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
                <svg viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0" fill="currentColor"><path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 6a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 6Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd" /></svg>
                {notice}
              </div>
            )}

            {back[step] && step !== "done" && (
              <button type="button" onClick={() => { setNotice(null); setStep(back[step]!); }} className="mb-3 -ml-1 inline-flex items-center gap-1 rounded-md px-1 text-sm text-zinc-500 hover:text-zinc-900">
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12.5 15 7.5 10l5-5" /></svg>
                {t.back}
              </button>
            )}

            {step === "service" && (
              <section className="bk-in">
                <StepTitle>{config.services.every((s) => s.kind === "rental") ? t.chooseRental : t.chooseService}</StepTitle>
                <ServiceList services={config.services} onPick={chooseService} t={t} fmt={fmt} />
              </section>
            )}

            {step === "resource" && service && (
              <section className="bk-in">
                <StepTitle>{isRental ? t.chooseUnit : t.chooseResource}</StepTitle>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <OptionCard selected={false} onClick={() => { setResourceId(null); setStep("when"); }} title={t.anyResource} subtitle={t.anyResourceHint}
                    icon={<div className="grid size-10 place-items-center rounded-full bg-zinc-100 text-zinc-500"><svg viewBox="0 0 20 20" className="size-5" fill="currentColor"><path d="M10 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM1.49 15.326a.78.78 0 0 1-.358-.442 3 3 0 0 1 4.308-3.516 6.484 6.484 0 0 0-1.905 3.959c-.023.222-.014.442.025.654a4.97 4.97 0 0 1-2.07-.655ZM16.44 15.98a4.97 4.97 0 0 0 2.07-.654.78.78 0 0 0 .357-.442 3 3 0 0 0-4.308-3.517 6.484 6.484 0 0 1 1.907 3.96 2.32 2.32 0 0 1-.026.654ZM18 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM5.304 16.19a.844.844 0 0 1-.277-.71 5 5 0 0 1 9.947 0 .843.843 0 0 1-.277.71A6.975 6.975 0 0 1 10 18a6.974 6.974 0 0 1-4.696-1.81Z" /></svg></div>} />
                  {serviceResources.map((r) => (
                    <OptionCard key={r.id} selected={resourceId === r.id} onClick={() => { setResourceId(r.id); setStep("when"); }} title={r.name} subtitle={r.description}
                      icon={r.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.imageUrl} alt="" className="size-10 rounded-full object-cover" />
                      ) : (
                        <div className="grid size-10 place-items-center rounded-full text-sm font-semibold text-white" style={{ background: r.color }}>{r.name.slice(0, 1)}</div>
                      )} />
                  ))}
                </div>
              </section>
            )}

            {step === "when" && service && (
              <section className="bk-in">
                <StepTitle>{dayRental ? t.chooseDates : t.chooseDate}</StepTitle>
                {isRental && !dayRental && (
                  <label className="mb-4 flex items-center gap-3 text-sm">
                    <span className="font-medium text-zinc-700">{t.hours}</span>
                    <select value={hours} onChange={(e) => { setHours(Number(e.target.value)); setSlot(null); }}
                      className="rounded-brand border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none">
                      {Array.from({ length: (service.maxUnits ?? 12) - service.minUnits + 1 }, (_, i) => service.minUnits + i).map((h) => <option key={h} value={h}>{h} {t.hoursShort}</option>)}
                    </select>
                  </label>
                )}
                <div className={cx("grid gap-6", !dayRental && !compact && "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]")}>
                  <div>
                    {dayRental && (
                      <div className="mb-3 grid grid-cols-2 gap-2 text-sm">
                        <DateChip label={`${t.pickupDate}${service.pickupTime ? ` · ${service.pickupTime}` : ""}`} value={date ? shortDate(date, loc) : "—"} active={!date || !!returnDate} />
                        <DateChip label={`${t.returnDate}${service.returnTime ? ` · ${service.returnTime}` : ""}`} value={returnDate ? shortDate(returnDate, loc) : "—"} active={!!date && !returnDate} />
                      </div>
                    )}
                    <Calendar month={month} onMonthChange={setMonth} days={days} locale={loc} selected={date} rangeEnd={dayRental ? returnDate : null} onSelect={pickDate}
                      minMonth={today.slice(0, 7)} maxMonth={maxMonth} labels={{ available: t.available, fullyBooked: t.fullyBooked, closed: t.closed }}
                      // return day may be any date after pickup (the quote validates the whole period)
                      selectableStatuses={dayRental && date && !returnDate ? ["available", "full", "closed"] : ["available"]} />
                  </div>
                  {!dayRental && (
                    <div>
                      <div className="mb-3 text-sm font-medium text-zinc-700">{date ? longDate(date, loc) : t.chooseDate}</div>
                      {date && !slots && <div className="grid grid-cols-3 gap-2">{Array.from({ length: 9 }, (_, i) => <div key={i} className="h-10 animate-pulse rounded-btn bg-zinc-100" />)}</div>}
                      {date && slots?.length === 0 && <p className="rounded-brand bg-zinc-50 px-4 py-6 text-center text-sm text-zinc-500">{t.noSlots}</p>}
                      {slots && slots.length > 0 && (
                        <div className="grid max-h-80 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 md:grid-cols-3" role="listbox" aria-label={t.chooseTime}>
                          {slots.map((s) => (
                            <button key={s.start} type="button" role="option" aria-selected={slot?.start === s.start} onClick={() => { setNotice(null); setSlot(s); }}
                              className={cx("h-10 rounded-btn border text-sm font-medium tabular-nums transition",
                                slot?.start === s.start ? "border-brand bg-brand text-brand-fg shadow-sm" : "border-zinc-200 text-zinc-800 hover:border-brand hover:bg-brand-soft")}>
                              {s.time}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {dayRental && date && returnDate && (
                  <div className="mt-4 text-sm" aria-live="polite">
                    {!quote && <div className="h-5 w-48 animate-pulse rounded bg-zinc-100" />}
                    {quote && !quote.ok && <p className="text-red-600">{quote.message}</p>}
                    {quote?.ok && <p className="text-zinc-600">{quote.units} {quote.units === 1 ? t.day : t.days} · <span className="font-semibold text-zinc-900">{fmt(quote.priceCents!)}</span></p>}
                  </div>
                )}
                <PrimaryButton className="mt-6" disabled={!whenComplete} onClick={() => setStep("details")}>{t.next}</PrimaryButton>
              </section>
            )}

            {step === "details" && (
              <section className="bk-in">
                <StepTitle>{t.yourDetails}</StepTitle>
                <form onSubmit={(e) => { e.preventDefault(); validateDetails(); }} noValidate className="grid gap-4 sm:grid-cols-2">
                  <Field id="firstName" label={t.firstName} value={customer.firstName} error={fieldErrors.firstName} autoComplete="given-name" onChange={(v) => setCustomer({ ...customer, firstName: v })} />
                  <Field id="lastName" label={t.lastName} value={customer.lastName} error={fieldErrors.lastName} autoComplete="family-name" onChange={(v) => setCustomer({ ...customer, lastName: v })} />
                  <Field id="email" type="email" label={t.email} value={customer.email} error={fieldErrors.email} autoComplete="email" onChange={(v) => setCustomer({ ...customer, email: v })} />
                  <Field id="phone" type="tel" label={t.phone} value={customer.phone} error={fieldErrors.phone} autoComplete="tel" onChange={(v) => setCustomer({ ...customer, phone: v })} />
                  <div className="sm:col-span-2">
                    <label htmlFor="bk-notes" className="mb-1.5 block text-sm font-medium text-zinc-700">{t.notes}</label>
                    <textarea id="bk-notes" rows={3} maxLength={1000} value={customer.notes} onChange={(e) => setCustomer({ ...customer, notes: e.target.value })}
                      className="w-full rounded-brand border border-zinc-300 px-3.5 py-2.5 text-sm shadow-sm focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-ring/40" />
                  </div>
                  {/* honeypot */}
                  <input id="bk-website" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                  <div className="sm:col-span-2"><PrimaryButton type="submit">{t.next}</PrimaryButton></div>
                </form>
              </section>
            )}

            {step === "review" && service && (
              <section className="bk-in">
                <StepTitle>{t.review}</StepTitle>
                <div className="rounded-brand border border-zinc-200 p-4 sm:p-5">
                  {summary}
                  <div className="mt-4 border-t border-zinc-200 pt-4 text-sm text-zinc-600">
                    <div className="font-medium text-zinc-900">{customer.firstName} {customer.lastName}</div>
                    <div>{customer.email} · {customer.phone}</div>
                    {customer.notes && <div className="mt-2 whitespace-pre-line text-zinc-500">{customer.notes}</div>}
                  </div>
                </div>
                {settings.cancellationPolicy && (
                  <p className="mt-4 text-xs leading-relaxed text-zinc-500"><span className="font-medium text-zinc-700">{t.cancellationPolicy}:</span> {settings.cancellationPolicy}</p>
                )}
                <PrimaryButton className="mt-6" onClick={submit} disabled={submitting}>
                  {submitting && <Spinner />}
                  {dueNow > 0 ? `${t.confirmAndPay} · ${fmt(dueNow)}` : t.confirm}
                </PrimaryButton>
              </section>
            )}

            {step === "done" && result && (
              <section className="bk-in py-4 text-center">
                {result.checkoutUrl ? (
                  <>
                    <StepTitle center>{t.awaitingPayment}</StepTitle>
                    <a href={result.checkoutUrl} target="_top" className="mt-4 inline-flex h-12 items-center justify-center gap-2 rounded-btn bg-brand px-6 font-semibold text-brand-fg shadow-sm hover:opacity-90">
                      {t.confirmAndPay} · {fmt(result.booking.amountDueNowCents)}
                    </a>
                  </>
                ) : (
                  <>
                    <div className={cx("mx-auto mb-4 grid size-14 place-items-center rounded-full", result.booking.status === "confirmed" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600")}>
                      {result.booking.status === "confirmed" ? (
                        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
                      ) : (
                        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                      )}
                    </div>
                    <StepTitle center>{result.booking.status === "confirmed" ? t.bookingConfirmed : t.bookingPending}</StepTitle>
                    {result.booking.status !== "confirmed" && <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-600">{t.bookingPendingText}</p>}
                    <p className="mt-2 text-sm text-zinc-600">{dateTime(result.booking.start, loc, tz, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false })}</p>
                    <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full bg-zinc-100 px-4 py-1.5 text-sm">
                      <span className="text-zinc-500">{t.reference}</span>
                      <span className="font-mono font-semibold tracking-wide text-zinc-900">{result.booking.reference}</span>
                    </div>
                    <p className="mt-4 text-xs text-zinc-500">{t.emailSentNote} {customer.email}</p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <a href={result.manageUrl} target={embedded ? "_blank" : undefined} rel="noopener" className="inline-flex h-10 items-center rounded-btn border border-zinc-300 px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50">{t.manageBooking}</a>
                      <button type="button" onClick={reset} className="inline-flex h-10 items-center rounded-btn px-4 text-sm font-medium text-brand hover:bg-brand-soft">{t.bookAnother}</button>
                    </div>
                  </>
                )}
              </section>
            )}
          </div>

          {!compact && step !== "done" && (
            <aside className="hidden border-l border-zinc-100 bg-zinc-50/60 px-6 py-6 lg:block">
              <div className="mb-4 text-xs font-semibold uppercase tracking-wider text-zinc-400">{t.summary}</div>
              {summary || <p className="text-sm text-zinc-400">{t.chooseService}</p>}
            </aside>
          )}
        </div>
        {compact && service && step !== "done" && step !== "review" && price && (
          <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/70 px-5 py-3 text-sm sm:px-7">
            <span className="truncate text-zinc-600">{service.name}{whenText ? ` · ${whenText}` : ""}</span>
            <span className="ml-3 shrink-0 font-semibold">{fmt(price.total)}</span>
          </div>
        )}
      </div>
      {!embedded && <p className="mt-4 text-center text-xs text-zinc-400">{t.poweredBy}</p>}
    </div>
  );
}

// ───────────────────────── small pieces ─────────────────────────

function StepTitle({ children, center }: { children: React.ReactNode; center?: boolean }) {
  return <h2 data-step-title tabIndex={-1} className={cx("mb-5 text-xl font-semibold tracking-tight text-zinc-900 outline-none", center && "text-center")}>{children}</h2>;
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="shrink-0 text-zinc-500">{label}</span>
      <span className="text-right font-medium text-zinc-900">{value}</span>
    </div>
  );
}

function PrimaryButton({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...props}
      className={cx("inline-flex h-12 w-full items-center justify-center gap-2 rounded-btn bg-brand px-6 font-semibold text-brand-fg shadow-sm transition hover:opacity-90 active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:min-w-44", className)}>
      {children}
    </button>
  );
}

function Spinner() {
  return <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".25" strokeWidth="4" /><path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" /></svg>;
}

function OptionCard({ selected, onClick, title, subtitle, icon }: { selected: boolean; onClick: () => void; title: string; subtitle?: string; icon: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={cx("flex items-center gap-3 rounded-brand border p-3.5 text-left transition hover:border-brand hover:shadow-sm", selected ? "border-brand ring-2 ring-brand-ring/50" : "border-zinc-200")}>
      {icon}
      <div className="min-w-0">
        <div className="font-medium text-zinc-900">{title}</div>
        {subtitle && <div className="truncate text-xs text-zinc-500">{subtitle}</div>}
      </div>
    </button>
  );
}

function DateChip({ label, value, active }: { label: string; value: string; active: boolean }) {
  return (
    <div className={cx("rounded-brand border px-3 py-2", active ? "border-brand bg-brand-soft" : "border-zinc-200")}>
      <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="truncate font-medium text-zinc-900">{value}</div>
    </div>
  );
}

function Field({ id, label, value, onChange, error, type = "text", autoComplete }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; type?: string; autoComplete?: string }) {
  return (
    <div>
      <label htmlFor={`bk-${id}`} className="mb-1.5 block text-sm font-medium text-zinc-700">{label}</label>
      <input id={`bk-${id}`} type={type} value={value} autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `bk-${id}-err` : undefined}
        className={cx("h-11 w-full rounded-brand border px-3.5 text-sm shadow-sm focus:outline-none focus:ring-4", error ? "border-red-400 focus:ring-red-100" : "border-zinc-300 focus:border-brand focus:ring-brand-ring/40")} />
      {error && <p id={`bk-${id}-err`} className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function ServiceList({ services, onPick, t, fmt }: { services: PublicService[]; onPick: (s: PublicService) => void; t: ReturnType<typeof dict>; fmt: (c: number) => string }) {
  const groups = new Map<string, PublicService[]>();
  for (const s of services) groups.set(s.category ?? "", [...(groups.get(s.category ?? "") ?? []), s]);
  return (
    <div className="space-y-6">
      {[...groups.entries()].map(([category, list]) => (
        <div key={category}>
          {category && <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">{category}</div>}
          <div className="divide-y divide-zinc-100 overflow-hidden rounded-brand border border-zinc-200">
            {list.map((s) => {
              const priceLabel = s.kind === "appointment"
                ? fmt(s.priceCents)
                : s.rentalUnit === "hour"
                  ? `${fmt(s.pricePerHourCents ?? 0)} ${t.perHour}`
                  : `${t.from} ${fmt(s.pricePerDayCents ?? 0)} ${t.perDay}`;
              return (
                <button key={s.id} type="button" onClick={() => onPick(s)} className="group flex w-full items-center gap-4 p-4 text-left transition hover:bg-zinc-50">
                  {s.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.imageUrl} alt="" className="size-14 shrink-0 rounded-brand object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-zinc-900">{s.name}</div>
                    {s.description && <div className="mt-0.5 line-clamp-2 text-sm text-zinc-500">{s.description}</div>}
                    <div className="mt-1 text-xs text-zinc-500">
                      {s.kind === "appointment" && s.durationMinutes ? durationLabel(s.durationMinutes, t) : s.depositCents > 0 ? `${t.securityDeposit}: ${fmt(s.depositCents)}` : ""}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-semibold text-zinc-900">{priceLabel}</div>
                    <svg viewBox="0 0 20 20" className="ml-auto mt-1 size-4 text-zinc-300 transition group-hover:translate-x-0.5 group-hover:text-brand" fill="none" stroke="currentColor" strokeWidth="2"><path d="m7.5 15 5-5-5-5" /></svg>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
