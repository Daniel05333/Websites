"use client";
import { useState } from "react";
import { saveHoursAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { inputClass, cx } from "@/components/ui";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
type P = { start: string; end: string };

/** Weekly opening / working hours with several periods per day (e.g. a lunch break). */
export function HoursEditor({ resourceId, initial, disabled }: { resourceId?: string; initial: { weekday: number; start: string; end: string }[]; disabled?: boolean }) {
  const [days, setDays] = useState<P[][]>(() => DAYS.map((_, i) => initial.filter((h) => h.weekday === i + 1).map(({ start, end }) => ({ start, end }))));
  const update = (d: number, fn: (p: P[]) => P[]) => setDays((all) => all.map((p, i) => (i === d ? fn(p) : p)));
  const copyToAll = (d: number) => setDays((all) => all.map((p, i) => (i < 5 || i === d ? days[d].map((x) => ({ ...x })) : p)));

  return (
    <ActionForm action={saveHoursAction}>
      {resourceId && <input type="hidden" name="resourceId" value={resourceId} />}
      <fieldset disabled={disabled} className="divide-y divide-zinc-100">
        {DAYS.map((name, d) => (
          <div key={name} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start">
            <div className="w-28 shrink-0 pt-2 text-sm font-medium text-zinc-800">{name}</div>
            <div className="flex-1 space-y-2">
              {days[d].length === 0 && <div className="pt-2 text-sm text-zinc-400">Closed</div>}
              {days[d].map((p, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input type="time" name={`start_${d + 1}`} value={p.start} required aria-label={`${name} start`}
                    onChange={(e) => update(d, (ps) => ps.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))} className={cx(inputClass, "w-32")} />
                  <span className="text-zinc-400">–</span>
                  <input type="time" name={`end_${d + 1}`} value={p.end === "24:00" ? "23:59" : p.end} required aria-label={`${name} end`}
                    onChange={(e) => update(d, (ps) => ps.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)))} className={cx(inputClass, "w-32")} />
                  <button type="button" onClick={() => update(d, (ps) => ps.filter((_, j) => j !== i))} className="rounded-md p-2 text-zinc-400 hover:bg-zinc-100 hover:text-red-600" aria-label="Remove period">✕</button>
                </div>
              ))}
              <div className="flex gap-4 text-sm">
                <button type="button" className="font-medium text-zinc-700 hover:text-zinc-950"
                  onClick={() => update(d, (ps) => [...ps, ps.length ? { start: ps[ps.length - 1].end, end: ps[ps.length - 1].end < "20:00" ? "20:00" : "23:00" } : { start: "09:00", end: "17:00" }])}>
                  + Add period
                </button>
                {d === 0 && days[0].length > 0 && <button type="button" onClick={() => copyToAll(0)} className="text-zinc-500 hover:text-zinc-900">Copy to Tue–Fri</button>}
              </div>
            </div>
          </div>
        ))}
      </fieldset>
      {!disabled && <div className="mt-4"><SubmitButton>Save hours</SubmitButton></div>}
    </ActionForm>
  );
}
