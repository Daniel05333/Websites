"use client";
import { addDays, addMonths, cx, type DayStatus } from "./client-utils";

interface Props {
  month: string; // YYYY-MM
  onMonthChange: (m: string) => void;
  days: Record<string, DayStatus> | null;
  locale: string;
  selected?: string | null;
  rangeEnd?: string | null;
  onSelect: (date: string) => void;
  minMonth: string;
  maxMonth: string;
  labels: { available: string; fullyBooked: string; closed: string };
  /** Allow choosing any open date (rental return dates). */
  selectableStatuses?: DayStatus[];
}

export function Calendar({ month, onMonthChange, days, locale, selected, rangeEnd, onSelect, minMonth, maxMonth, labels, selectableStatuses = ["available"] }: Props) {
  const first = new Date(`${month}-01T00:00:00Z`);
  const lead = (first.getUTCDay() + 6) % 7; // Monday-first
  const start = addDays(`${month}-01`, -lead);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + i))),
  );
  const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(first);
  const lastRowNeeded = cells.slice(35).some((d) => d.startsWith(month));

  return (
    <div className="select-none">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Previous month" disabled={month <= minMonth} onClick={() => onMonthChange(addMonths(month, -1))}
          className="grid size-9 place-items-center rounded-full text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-30 disabled:hover:bg-transparent">
          <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12.5 15 7.5 10l5-5" /></svg>
        </button>
        <div className="text-sm font-semibold capitalize text-zinc-900" aria-live="polite">{title}</div>
        <button type="button" aria-label="Next month" disabled={month >= maxMonth} onClick={() => onMonthChange(addMonths(month, 1))}
          className="grid size-9 place-items-center rounded-full text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-30 disabled:hover:bg-transparent">
          <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="m7.5 15 5-5-5-5" /></svg>
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] font-medium uppercase tracking-wide text-zinc-400">
        {weekdays.map((w) => <div key={w} className="py-1.5">{w}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1" role="grid">
        {(lastRowNeeded ? cells : cells.slice(0, 35)).map((date) => {
          const inMonth = date.startsWith(month);
          const status = days?.[date];
          const selectable = inMonth && !!status && selectableStatuses.includes(status);
          const isSel = date === selected || date === rangeEnd;
          const inRange = selected && rangeEnd && date > selected && date < rangeEnd;
          const label = status === "full" ? labels.fullyBooked : status === "closed" ? labels.closed : status === "available" ? labels.available : "";
          return (
            <button key={date} type="button" disabled={!selectable} onClick={() => onSelect(date)} aria-pressed={isSel} title={inMonth ? label : undefined}
              aria-label={`${new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`))}${label ? `, ${label}` : ""}`}
              className={cx(
                "relative flex aspect-square flex-col items-center justify-center rounded-brand text-sm transition",
                !inMonth && "invisible",
                inMonth && !days && "animate-pulse text-zinc-300",
                selectable && !isSel && "font-semibold text-zinc-900 hover:bg-brand-soft",
                inRange && "bg-brand-soft",
                isSel && "bg-brand font-semibold text-brand-fg shadow-sm",
                status === "full" && "text-zinc-400 line-through decoration-zinc-300",
                (status === "closed" || status === "unavailable") && "text-zinc-300",
              )}>
              {Number(date.slice(8))}
              {status === "available" && !isSel && <span className="absolute bottom-1.5 size-1 rounded-full bg-brand" />}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
        <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-brand" />{labels.available}</span>
        <span className="flex items-center gap-1.5"><span className="text-zinc-400 line-through">12</span>{labels.fullyBooked}</span>
        <span className="flex items-center gap-1.5"><span className="text-zinc-300">12</span>{labels.closed}</span>
      </div>
    </div>
  );
}
