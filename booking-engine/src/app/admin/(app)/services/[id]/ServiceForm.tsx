"use client";
import { useState } from "react";
import { saveServiceAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { Card, Checkbox, Field, Input, Select, Textarea } from "@/components/ui";
import type { ServiceRow } from "@/lib/types";

const euros = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2));

export function ServiceForm({ service, resources, assigned, currency }: {
  service: ServiceRow | null; resources: { id: string; name: string; kind: string; active: boolean }[]; assigned: string[]; currency: string;
}) {
  const [kind, setKind] = useState<"appointment" | "rental">(service?.kind ?? "appointment");
  const [unit, setUnit] = useState<"hour" | "day">(service?.rental_unit ?? "day");
  return (
    <ActionForm action={saveServiceAction} className="grid gap-6 lg:grid-cols-3">
      {service && <input type="hidden" name="id" value={service.id} />}
      <div className="space-y-6 lg:col-span-2">
        <Card title="Details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type">
              <Select name="kind" value={kind} onChange={(e) => setKind(e.target.value as "appointment" | "rental")}>
                <option value="appointment">Appointment (fixed duration)</option>
                <option value="rental">Rental (per hour or day)</option>
              </Select>
            </Field>
            <Field label="Name"><Input name="name" required maxLength={160} defaultValue={service?.name} /></Field>
            <Field label="Category" hint="Optional, groups services in the booking page."><Input name="category" maxLength={80} defaultValue={service?.category ?? ""} /></Field>
            <Field label="Image URL" hint="Optional, https only."><Input name="image_url" type="url" defaultValue={service?.image_url ?? ""} placeholder="https://…" /></Field>
            <Field label="Description" className="sm:col-span-2"><Textarea name="description" rows={3} maxLength={2000} defaultValue={service?.description} /></Field>
          </div>
        </Card>

        {kind === "appointment" ? (
          <Card title="Duration & price">
            <div className="grid gap-4 sm:grid-cols-4">
              <Field label="Duration (min)"><Input name="duration_minutes" type="number" min={5} max={1440} step={5} required defaultValue={service?.duration_minutes ?? 30} /></Field>
              <Field label={`Price (${currency})`}><Input name="price" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" defaultValue={euros(service?.price_cents ?? 0)} /></Field>
              <Field label="Buffer before (min)"><Input name="buffer_before_minutes" type="number" min={0} max={240} defaultValue={service?.buffer_before_minutes ?? 0} /></Field>
              <Field label="Buffer after (min)"><Input name="buffer_after_minutes" type="number" min={0} max={240} defaultValue={service?.buffer_after_minutes ?? 0} /></Field>
            </div>
            <p className="mt-3 text-xs text-zinc-500">Buffers keep the team member blocked before/after the appointment (preparation, cleaning) but are not shown to customers.</p>
          </Card>
        ) : (
          <Card title="Rental pricing & rules">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Rented per">
                <Select name="rental_unit" value={unit} onChange={(e) => setUnit(e.target.value as "hour" | "day")}>
                  <option value="day">Day</option><option value="hour">Hour</option>
                </Select>
              </Field>
              {unit === "hour" ? (
                <Field label={`Price per hour (${currency})`}><Input name="price_per_hour" inputMode="decimal" required defaultValue={euros(service?.price_per_hour_cents)} /></Field>
              ) : (
                <>
                  <Field label={`Price per day (${currency})`}><Input name="price_per_day" inputMode="decimal" required defaultValue={euros(service?.price_per_day_cents)} /></Field>
                  <Field label={`Price per week (${currency})`} hint="Optional; applied per 7 days."><Input name="price_per_week" inputMode="decimal" defaultValue={euros(service?.price_per_week_cents)} /></Field>
                </>
              )}
              <Field label={`Deposit (${currency})`} hint="Paid online when payments are enabled."><Input name="deposit" inputMode="decimal" defaultValue={euros(service?.deposit_cents ?? 0)} /></Field>
              <Field label={`Minimum ${unit}s`}><Input name="min_units" type="number" min={1} defaultValue={service?.min_units ?? 1} /></Field>
              <Field label={`Maximum ${unit}s`} hint="Empty = no maximum."><Input name="max_units" type="number" min={1} defaultValue={service?.max_units ?? ""} /></Field>
              {unit === "day" && (
                <>
                  <Field label="Pickup time"><Input name="pickup_time" type="time" defaultValue={service?.pickup_time?.slice(0, 5) ?? "09:00"} /></Field>
                  <Field label="Return time"><Input name="return_time" type="time" defaultValue={service?.return_time?.slice(0, 5) ?? "17:00"} /></Field>
                </>
              )}
              <Field label="Turnaround after (min)" hint="Cleaning / check between rentals."><Input name="buffer_after_minutes" type="number" min={0} max={1440} defaultValue={service?.buffer_after_minutes ?? 0} /></Field>
            </div>
          </Card>
        )}
      </div>

      <div className="space-y-6">
        <Card title={kind === "rental" ? "Units" : "Who performs it"}>
          {resources.length === 0 ? <p className="text-sm text-zinc-500">Add team members or rental units first.</p> : (
            <div className="space-y-2">
              {resources.map((r) => (
                <Checkbox key={r.id} name="resourceIds" value={r.id} defaultChecked={assigned.includes(r.id)} label={`${r.name}${r.active ? "" : " (inactive)"}`} hint={r.kind === "asset" ? "Resource" : "Team member"} />
              ))}
            </div>
          )}
        </Card>
        <Card title="Visibility">
          <div className="space-y-3">
            <Checkbox name="active" defaultChecked={service?.active ?? true} label="Bookable online" />
            <Checkbox name="allow_resource_choice" defaultChecked={service?.allow_resource_choice ?? true} label={kind === "rental" ? "Customer picks the unit" : "Customer picks the team member"} hint="Otherwise the first available one is assigned." />
            <Field label="Sort order"><Input name="sort_order" type="number" defaultValue={service?.sort_order ?? 0} /></Field>
          </div>
        </Card>
        <SubmitButton className="w-full">{service ? "Save changes" : "Create service"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
