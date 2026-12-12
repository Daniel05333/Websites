"use client";
import { useEffect, useMemo, useState } from "react";
import { createBookingAction } from "../../../actions";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { Card, Checkbox, Field, Input, Select, Textarea, cx } from "@/components/ui";

interface Svc { id: string; name: string; kind: "appointment" | "rental"; rentalUnit: "hour" | "day" | null; active: boolean; minUnits: number; resourceIds: string[] }

export function NewBookingForm({ slug, timezone, services, resources, publicServiceIds, prefill }: {
  slug: string; timezone: string; services: Svc[]; resources: { id: string; name: string }[]; publicServiceIds: string[];
  prefill: { date?: string; time?: string; resource?: string; service?: string };
}) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
  const [serviceId, setServiceId] = useState(prefill.service ?? (services.find((s) => s.resourceIds.includes(prefill.resource ?? ""))?.id ?? services[0]?.id ?? ""));
  const service = services.find((s) => s.id === serviceId);
  const [resourceId, setResourceId] = useState(prefill.resource ?? "");
  const [date, setDate] = useState(prefill.date ?? today);
  const [time, setTime] = useState(prefill.time ?? "");
  const [override, setOverride] = useState(!!prefill.time);
  const [slots, setSlots] = useState<{ time: string; resourceIds: string[] }[] | null>(null);
  const kind = service?.kind === "rental" ? (service.rentalUnit === "hour" ? "rental-hour" : "rental-day") : "appointment";
  const options = useMemo(() => resources.filter((r) => service?.resourceIds.includes(r.id)), [resources, service]);
  const canQuerySlots = service && publicServiceIds.includes(service.id) && kind === "appointment";

  useEffect(() => {
    if (!canQuerySlots || override || !date) return;
    setSlots(null);
    const qs = new URLSearchParams({ service: serviceId, date, ...(resourceId ? { resource: resourceId } : {}) });
    const ctrl = new AbortController();
    fetch(`/api/public/${slug}/slots?${qs}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((r) => setSlots(r.slots ?? []))
      .catch((e) => { if (e?.name !== "AbortError") setSlots([]); });
    // a slower response for a previous date/service must never overwrite the current one
    return () => ctrl.abort();
  }, [canQuerySlots, override, date, serviceId, resourceId, slug]);

  return (
    <ActionForm action={createBookingAction} className="grid gap-6 lg:grid-cols-2">
      <input type="hidden" name="kind" value={kind} />
      <Card title="What & when">
        <div className="space-y-4">
          <Field label="Service">
            <Select name="serviceId" value={serviceId} onChange={(e) => { setServiceId(e.target.value); setResourceId(""); }}>
              {services.map((s) => <option key={s.id} value={s.id}>{s.name}{s.active ? "" : " (inactive)"}{s.kind === "rental" ? " — rental" : ""}</option>)}
            </Select>
          </Field>
          <Field label={service?.kind === "rental" ? "Unit" : "With"}>
            <Select name="resourceId" value={resourceId} onChange={(e) => setResourceId(e.target.value)}>
              <option value="">Any available</option>
              {options.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
          </Field>
          {kind === "rental-day" ? (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Pickup date"><Input type="date" name="pickupDate" required defaultValue={prefill.date ?? today} /></Field>
              <Field label="Return date"><Input type="date" name="returnDate" required /></Field>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date"><Input type="date" name="date" required value={date} onChange={(e) => { setDate(e.target.value); setTime(""); }} /></Field>
              {kind === "rental-hour" && <Field label="Hours"><Input type="number" name="hours" min={service?.minUnits ?? 1} defaultValue={service?.minUnits ?? 1} required /></Field>}
              {(override || kind !== "appointment" || !canQuerySlots) && <Field label="Time"><Input type="time" name="time" required step={300} value={time} onChange={(e) => setTime(e.target.value)} /></Field>}
            </div>
          )}
          {kind === "appointment" && canQuerySlots && !override && (
            <div>
              <input type="hidden" name="time" value={time} />
              <div className="mb-2 text-sm font-medium text-zinc-700">Available times</div>
              {!slots && <div className="h-9 animate-pulse rounded-lg bg-zinc-100" />}
              {slots?.length === 0 && <p className="text-sm text-zinc-500">No free times on this day. Tick “ignore opening hours” to book manually.</p>}
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {slots?.map((s) => (
                  <button type="button" key={s.time} onClick={() => setTime(s.time)}
                    className={cx("h-9 rounded-lg text-sm tabular-nums ring-1 ring-inset", time === s.time ? "bg-zinc-900 text-white ring-zinc-900" : "ring-zinc-300 hover:bg-zinc-50")}>{s.time}</button>
                ))}
              </div>
            </div>
          )}
          <Checkbox name="override" checked={override} onChange={(e) => setOverride(e.target.checked)} label="Ignore opening hours, notice and advance limits" hint="Overlapping bookings are always blocked." />
          <Field label="Status">
            <Select name="status" defaultValue="confirmed"><option value="confirmed">Confirmed</option><option value="pending">Pending</option></Select>
          </Field>
        </div>
      </Card>
      <Card title="Customer">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name"><Input name="firstName" required autoComplete="off" /></Field>
          <Field label="Last name"><Input name="lastName" required autoComplete="off" /></Field>
          <Field label="Email" hint="Existing customers are matched by email."><Input name="email" type="email" required autoComplete="off" /></Field>
          <Field label="Phone"><Input name="phone" type="tel" autoComplete="off" /></Field>
          <Field label="Notes" className="sm:col-span-2"><Textarea name="notes" rows={3} /></Field>
        </div>
        <div className="mt-6"><SubmitButton>Create booking</SubmitButton></div>
      </Card>
    </ActionForm>
  );
}
