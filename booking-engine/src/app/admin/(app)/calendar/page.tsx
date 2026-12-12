import Link from "next/link";
import { DateTime } from "luxon";
import { bookingsInRange, type BookingListRow } from "@/lib/data/admin";
import { listResources } from "@/lib/data/business";
import { loadEngineInput } from "@/lib/availability/load";
import { businessOpenRanges, resourceWorkingRanges } from "@/lib/availability/engine";
import { normalize, subtract, type Range } from "@/lib/availability/time";
import { Button, LinkButton, PageHeader, Select, cx } from "@/components/ui";
import { adminContext, param } from "../context";

export const metadata = { title: "Calendar" };

type View = "day" | "week" | "month";
const HOUR_PX = 56;

interface Column {
  key: string;
  label: string;
  sub?: string;
  date: string;
  resourceId?: string;
  color?: string;
  working: Range[];
  blocks: Range[];
  bookings: BookingListRow[];
}

export default async function CalendarPage(props: PageProps<"/admin/calendar">) {
  const sp = await props.searchParams;
  const { member, business, settings } = await adminContext();
  const zone = business.timezone;
  const today = DateTime.now().setZone(zone).toISODate()!;
  const view: View = (["day", "week", "month"] as const).find((v) => v === param(sp, "view")) ?? "week";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(param(sp, "date") ?? "") && DateTime.fromISO(param(sp, "date")!).isValid ? param(sp, "date")! : today;
  const isStaff = member.role === "staff";
  const canBook = !isStaff;

  const allResources = await listResources(business.id, { activeOnly: true });
  const resources = isStaff ? allResources.filter((r) => r.id === member.resourceId) : allResources;
  const requested = param(sp, "resource");
  const selected = isStaff ? member.resourceId ?? undefined : resources.find((r) => r.id === requested)?.id;

  const d = DateTime.fromISO(date, { zone });
  const [fromDate, toDate] =
    view === "day" ? [date, date]
    : view === "week" ? [d.startOf("week").toISODate()!, d.endOf("week").toISODate()!]
    : [d.startOf("month").startOf("week").toISODate()!, d.endOf("month").endOf("week").toISODate()!];
  const from = DateTime.fromISO(fromDate, { zone });
  const to = DateTime.fromISO(toDate, { zone }).plus({ days: 1 });

  const shownIds = selected ? [selected] : resources.map((r) => r.id);
  const [bookings, input] = await Promise.all([
    bookingsInRange(member, from.toJSDate(), to.toJSDate(), { resourceIds: shownIds }),
    loadEngineInput({ business, settings, serviceId: null, fromDate, toDate }),
  ]);
  const days: string[] = [];
  for (let x = from; x < to; x = x.plus({ days: 1 })) days.push(x.toISODate()!);

  const nav = (v: View, dt: string, res = selected) => `/admin/calendar?${new URLSearchParams({ view: v, date: dt, ...(res && !isStaff ? { resource: res } : {}) })}`;
  const step = view === "day" ? { days: 1 } : view === "week" ? { weeks: 1 } : { months: 1 };
  const prev = d.minus(step).toISODate()!;
  const next = d.plus(step).toISODate()!;
  const title =
    view === "day" ? d.setLocale(business.locale).toFormat("cccc d LLLL yyyy")
    : view === "week" ? `${from.setLocale(business.locale).toFormat("d LLL")} – ${to.minus({ days: 1 }).setLocale(business.locale).toFormat("d LLL yyyy")}`
    : d.setLocale(business.locale).toFormat("LLLL yyyy");

  const engineRes = (id: string) => input.resources.find((r) => r.id === id);
  const dayRange = (day: string): Range => ({ start: DateTime.fromISO(day, { zone }).toMillis(), end: DateTime.fromISO(day, { zone }).plus({ days: 1 }).toMillis() });
  const clip = (ranges: Range[], day: string) => {
    const r = dayRange(day);
    return ranges.filter((x) => x.end > r.start && x.start < r.end).map((x) => ({ start: Math.max(x.start, r.start), end: Math.min(x.end, r.end) }));
  };
  const workingFor = (day: string, resourceId?: string) => {
    const res = resourceId ? engineRes(resourceId) : undefined;
    return res ? resourceWorkingRanges(input, res, day) : businessOpenRanges(input, day);
  };
  const blocksFor = (day: string, resourceId?: string) =>
    clip(normalize([...input.business.blocks, ...(resourceId ? engineRes(resourceId)?.blocks ?? [] : [])]), day);
  const bookingsFor = (day: string, resourceId?: string) => {
    const r = dayRange(day);
    return bookings.filter((b) => b.starts_at.getTime() < r.end && b.ends_at.getTime() > r.start && (!resourceId || b.resource_id === resourceId));
  };

  let columns: Column[] = [];
  if (view === "day") {
    columns = (selected ? resources.filter((r) => r.id === selected) : resources).map((r) => ({
      key: r.id, label: r.name, sub: r.kind === "asset" ? "Resource" : undefined, date, resourceId: r.id, color: r.color,
      working: workingFor(date, r.id), blocks: blocksFor(date, r.id), bookings: bookingsFor(date, r.id),
    }));
  } else if (view === "week") {
    columns = days.map((day) => ({
      key: day, label: DateTime.fromISO(day).setLocale(business.locale).toFormat("ccc d"), date: day, resourceId: selected,
      working: workingFor(day, selected), blocks: blocksFor(day, selected), bookings: bookingsFor(day, selected),
    }));
  }

  const colorOf = new Map(allResources.map((r) => [r.id, r.color]));

  return (
    <>
      <PageHeader title="Calendar" description={title} actions={canBook && <LinkButton href={`/admin/bookings/new?date=${date}${selected ? `&resource=${selected}` : ""}`}>New booking</LinkButton>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg bg-white shadow-sm ring-1 ring-zinc-200">
          <Link href={nav(view, prev)} className="px-3 py-2 text-sm hover:bg-zinc-50" aria-label="Previous">‹</Link>
          <Link href={nav(view, today)} className="border-x border-zinc-200 px-3 py-2 text-sm font-medium hover:bg-zinc-50">Today</Link>
          <Link href={nav(view, next)} className="px-3 py-2 text-sm hover:bg-zinc-50" aria-label="Next">›</Link>
        </div>
        <div className="flex rounded-lg bg-white p-0.5 shadow-sm ring-1 ring-zinc-200">
          {(["day", "week", "month"] as const).map((v) => (
            <Link key={v} href={nav(v, date)} className={cx("rounded-md px-3 py-1.5 text-sm capitalize", v === view ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-50")}>{v}</Link>
          ))}
        </div>
        {!isStaff && (
          <form className="ml-auto flex gap-2">
            <input type="hidden" name="view" value={view} />
            <input type="hidden" name="date" value={date} />
            <Select name="resource" defaultValue={selected ?? ""} aria-label="Team member or resource">
              <option value="">{view === "day" ? "All team & resources" : "Everyone"}</option>
              {resources.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
            <Button type="submit" variant="secondary">Show</Button>
          </form>
        )}
      </div>

      {view === "month" ? (
        <MonthGrid days={days} month={d.month} today={today} bookings={bookings} zone={zone} locale={business.locale} colorOf={colorOf} nav={(dt) => nav("day", dt)}
          closed={(day) => workingFor(day, selected).length === 0} />
      ) : columns.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-sm text-zinc-500 ring-1 ring-zinc-200">No active team members or resources yet.</p>
      ) : (
        <TimeGrid columns={columns} zone={zone} today={today} intervalMin={settings.slot_interval_minutes} canBook={canBook} colorOf={colorOf} showResourceName={view === "week" && !selected} />
      )}
      <Legend />
    </>
  );
}

function hourBounds(columns: Column[], zone: string) {
  let min = 24, max = 0;
  for (const c of columns) {
    const base = DateTime.fromISO(c.date, { zone }).toMillis();
    for (const r of [...c.working, ...c.bookings.map((b) => ({ start: b.starts_at.getTime(), end: b.ends_at.getTime() }))]) {
      min = Math.min(min, Math.max(0, Math.floor((r.start - base) / 3_600_000)));
      max = Math.max(max, Math.min(24, Math.ceil((r.end - base) / 3_600_000)));
    }
  }
  if (min >= max) return [8, 18];
  return [Math.min(min, 8), Math.max(max, Math.min(24, min + 8))];
}

/** Assigns overlapping bookings to side-by-side lanes. */
function lanes(bs: BookingListRow[]) {
  const sorted = [...bs].sort((a, b) => a.starts_at.getTime() - b.starts_at.getTime());
  const out = new Map<string, { lane: number; of: number }>();
  let cluster: BookingListRow[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -Infinity;
  const flush = () => {
    for (const b of cluster) out.get(b.id)!.of = laneEnds.length;
    cluster = []; laneEnds = [];
  };
  for (const b of sorted) {
    if (b.starts_at.getTime() >= clusterEnd) { flush(); clusterEnd = -Infinity; }
    let lane = laneEnds.findIndex((e) => e <= b.starts_at.getTime());
    if (lane === -1) { lane = laneEnds.length; laneEnds.push(0); }
    laneEnds[lane] = b.ends_at.getTime();
    out.set(b.id, { lane, of: 1 });
    cluster.push(b);
    clusterEnd = Math.max(clusterEnd, b.ends_at.getTime());
  }
  flush();
  return out;
}

const STATUS_STYLE: Record<string, string> = {
  confirmed: "",
  pending: "border-dashed",
  completed: "opacity-60",
  no_show: "opacity-60 line-through",
};

function TimeGrid({ columns, zone, today, intervalMin, canBook, colorOf, showResourceName }: {
  columns: Column[]; zone: string; today: string; intervalMin: number; canBook: boolean; colorOf: Map<string, string>; showResourceName: boolean;
}) {
  const [h0, h1] = hourBounds(columns, zone);
  const height = (h1 - h0) * HOUR_PX;
  const now = Date.now();
  const hours = Array.from({ length: h1 - h0 }, (_, i) => h0 + i);

  return (
    <div className="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-zinc-200">
      <div className="grid min-w-[640px]" style={{ gridTemplateColumns: `3.5rem repeat(${columns.length}, minmax(${columns.length > 4 ? 110 : 160}px, 1fr))` }}>
        <div className="sticky left-0 z-20 border-b border-zinc-200 bg-white" />
        {columns.map((c) => (
          <div key={c.key} className={cx("border-b border-l border-zinc-200 px-2 py-2 text-center", c.date === today && columns[0].date !== columns[columns.length - 1].date && "bg-zinc-50")}>
            <div className="flex items-center justify-center gap-1.5 text-sm font-medium text-zinc-900">
              {c.color && <span className="size-2.5 rounded-full" style={{ background: c.color }} />}
              {c.label}
            </div>
            <div className="text-xs text-zinc-500">{c.working.length ? `${c.bookings.length} booking${c.bookings.length === 1 ? "" : "s"}` : "Closed"}</div>
          </div>
        ))}

        <div className="sticky left-0 z-20 bg-white" style={{ height }}>
          {hours.map((h) => (
            <div key={h} className="relative text-right text-[11px] text-zinc-400" style={{ height: HOUR_PX }}>
              <span className="absolute -top-2 right-2">{String(h).padStart(2, "0")}:00</span>
            </div>
          ))}
        </div>
        {columns.map((c) => {
          const base = DateTime.fromISO(c.date, { zone }).toMillis() + h0 * 3_600_000;
          const y = (t: number) => ((t - base) / 3_600_000) * HOUR_PX;
          const box = (r: Range) => ({ top: Math.max(0, y(r.start)), height: Math.max(2, Math.min(height, y(r.end)) - Math.max(0, y(r.start))) });
          const busy = c.bookings.map((b) => ({ start: b.starts_at.getTime(), end: b.ends_at.getTime() }));
          const free: Range[] = [];
          if (canBook) {
            const step = intervalMin * 60_000;
            for (const w of subtract(c.working, busy)) {
              for (let t = w.start; t + step <= w.end; t += step) if (t >= now) free.push({ start: t, end: t + step });
            }
          }
          const laneOf = lanes(c.bookings);
          return (
            <div key={c.key} className="relative border-l border-zinc-200 bg-[repeating-linear-gradient(135deg,#f4f4f5_0,#f4f4f5_6px,#fafafa_6px,#fafafa_12px)]" style={{ height }}>
              {c.working.map((w, i) => <div key={i} className="absolute inset-x-0 bg-white" style={box(w)} />)}
              {hours.map((h) => <div key={h} className="pointer-events-none absolute inset-x-0 border-t border-zinc-100" style={{ top: (h - h0) * HOUR_PX }} />)}
              {c.blocks.map((b, i) => (
                <div key={i} className="absolute inset-x-0 flex items-start justify-center bg-[repeating-linear-gradient(45deg,#fee2e2_0,#fee2e2_5px,#fef2f2_5px,#fef2f2_10px)] pt-1 text-[11px] font-medium text-red-700" style={box(b)}>Blocked</div>
              ))}
              {free.map((f) => {
                const local = DateTime.fromMillis(f.start, { zone });
                const time = local.toFormat("HH:mm");
                return (
                  <Link key={f.start} href={`/admin/bookings/new?${new URLSearchParams({ date: local.toISODate()!, time, ...(c.resourceId ? { resource: c.resourceId } : {}) })}`}
                    className="group absolute inset-x-1 z-0 flex items-center rounded px-1.5 text-[11px] text-transparent hover:bg-emerald-50 hover:text-emerald-700 focus-visible:bg-emerald-50 focus-visible:text-emerald-700"
                    style={box(f)} aria-label={`Book ${time}${c.label ? ` (${c.label})` : ""}`}>
                    + {time}
                  </Link>
                );
              })}
              {c.date === DateTime.fromMillis(now, { zone }).toISODate() && y(now) > 0 && y(now) < height && (
                <div className="pointer-events-none absolute inset-x-0 z-20 border-t-2 border-red-500" style={{ top: y(now) }} />
              )}
              {c.bookings.map((b) => {
                const l = laneOf.get(b.id)!;
                const color = colorOf.get(b.resource_id) ?? "#64748b";
                const bx = box({ start: b.starts_at.getTime(), end: b.ends_at.getTime() });
                return (
                  <Link key={b.id} href={`/admin/bookings/${b.id}`}
                    className={cx("absolute z-10 overflow-hidden rounded-md border-l-4 border px-1.5 py-1 text-[11px] leading-tight shadow-sm hover:z-30 hover:shadow-md", STATUS_STYLE[b.status])}
                    style={{ ...bx, left: `calc(${(l.lane / l.of) * 100}% + 2px)`, width: `calc(${100 / l.of}% - 4px)`, background: `color-mix(in srgb, ${color} 14%, white)`, borderColor: color }}
                    title={`${b.customer_name} · ${b.service_name} · ${b.status}`}>
                    <div className="font-semibold text-zinc-900">{DateTime.fromJSDate(b.starts_at, { zone }).toFormat("HH:mm")} {b.customer_name}</div>
                    <div className="truncate text-zinc-600">{b.service_name}{showResourceName ? ` · ${b.resource_name}` : ""}</div>
                    {b.status === "pending" && <div className="font-medium text-amber-700">Pending</div>}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MonthGrid({ days, month, today, bookings, zone, locale, colorOf, nav, closed }: {
  days: string[]; month: number; today: string; bookings: BookingListRow[]; zone: string; locale: string; colorOf: Map<string, string>; nav: (d: string) => string; closed: (d: string) => boolean;
}) {
  const byDay = new Map<string, BookingListRow[]>();
  for (const b of bookings) {
    // multi-day rentals appear on every day they cover
    let x = DateTime.fromJSDate(b.starts_at, { zone }).startOf("day");
    const end = DateTime.fromJSDate(b.ends_at, { zone });
    do {
      const k = x.toISODate()!;
      byDay.set(k, [...(byDay.get(k) ?? []), b]);
      x = x.plus({ days: 1 });
    } while (x < end);
  }
  const weekdays = days.slice(0, 7).map((d) => DateTime.fromISO(d).setLocale(locale).toFormat("ccc"));
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-zinc-200">
      <div className="grid grid-cols-7 border-b border-zinc-200 text-center text-xs font-medium text-zinc-500">
        {weekdays.map((w) => <div key={w} className="py-2">{w}</div>)}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const list = byDay.get(day) ?? [];
          const inMonth = DateTime.fromISO(day).month === month;
          const isClosed = closed(day);
          return (
            <Link key={day} href={nav(day)} className={cx("min-h-24 border-b border-r border-zinc-100 p-1.5 text-left hover:bg-zinc-50 sm:min-h-28", !inMonth && "bg-zinc-50/60 text-zinc-400", isClosed && inMonth && "bg-[repeating-linear-gradient(135deg,#f4f4f5_0,#f4f4f5_6px,#fafafa_6px,#fafafa_12px)]")}>
              <div className="flex items-center justify-between">
                <span className={cx("inline-flex size-6 items-center justify-center rounded-full text-xs", day === today ? "bg-zinc-900 font-semibold text-white" : "text-zinc-700")}>{Number(day.slice(8))}</span>
                {isClosed && inMonth && <span className="text-[10px] text-zinc-400">Closed</span>}
              </div>
              <div className="mt-1 space-y-0.5">
                {list.slice(0, 3).map((b) => (
                  <div key={b.id} className={cx("flex items-center gap-1 truncate rounded px-1 text-[11px]", b.status === "pending" && "italic")} style={{ background: `color-mix(in srgb, ${colorOf.get(b.resource_id) ?? "#64748b"} 14%, white)` }}>
                    <span className="size-1.5 shrink-0 rounded-full" style={{ background: colorOf.get(b.resource_id) ?? "#64748b" }} />
                    <span className="hidden tabular-nums sm:inline">{DateTime.fromJSDate(b.starts_at, { zone }).toFormat("HH:mm")}</span>
                    <span className="truncate">{b.customer_name}</span>
                  </div>
                ))}
                {list.length > 3 && <div className="px-1 text-[11px] text-zinc-500">+{list.length - 3} more</div>}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="mt-3 flex flex-wrap gap-4 text-xs text-zinc-500">
      <span className="flex items-center gap-1.5"><span className="size-3 rounded border border-zinc-300 bg-white" />Working hours (click to book)</span>
      <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-[repeating-linear-gradient(135deg,#e4e4e7_0,#e4e4e7_3px,#fafafa_3px,#fafafa_6px)]" />Closed / off</span>
      <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-red-100" />Blocked</span>
      <span className="flex items-center gap-1.5"><span className="size-3 rounded border border-dashed border-zinc-500" />Pending</span>
      <span className="flex items-center gap-1.5"><span className="size-3 rounded border-l-4 border-zinc-500 bg-zinc-100" />Confirmed (team colour)</span>
    </div>
  );
}
