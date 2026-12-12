import { DateTime } from "luxon";
import { addBlockAction, addExceptionAction, deleteBlockAction, deleteExceptionAction } from "@/app/admin/actions";
import { ActionForm, ConfirmForm, SubmitButton } from "@/components/ui/ActionForm";
import { Card, Checkbox, Field, Input } from "@/components/ui";

type Exception = { id: string; date: string; start: string | null; end: string | null; label: string };
type Block = { id: string; resource_name?: string | null; starts_at: Date; ends_at: Date; reason: string };

function RemoveButton({ action, id, what }: { action: (fd: FormData) => Promise<void>; id: string; what: string }) {
  return (
    <ConfirmForm action={action} confirm={`Remove this ${what}?`}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="text-sm text-zinc-400 hover:text-red-600">Remove</button>
    </ConfirmForm>
  );
}

/** Special hours and days off (holidays, vacation days) for the business or one resource. */
export function ExceptionsCard({ resourceId, exceptions, locale, title = "Special days & holidays" }: { resourceId?: string; exceptions: Exception[]; locale: string; title?: string }) {
  return (
    <Card title={title} description="Close on a holiday or vacation, or use different hours on a specific date. These replace the weekly hours for that date.">
      <ActionForm action={addExceptionAction} resetOnSuccess className="grid gap-3 sm:grid-cols-2 sm:items-end">
        {resourceId && <input type="hidden" name="resourceId" value={resourceId} />}
        <Field label="From"><Input type="date" name="date" required /></Field>
        <Field label="Until (optional)"><Input type="date" name="dateTo" /></Field>
        <Field label="Label" className="sm:col-span-2"><Input name="label" placeholder="e.g. Christmas" maxLength={120} /></Field>
        <div className="sm:col-span-2"><Checkbox name="closed" defaultChecked label="Closed all day" /></div>
        <Field label="Special hours: open from"><Input type="time" name="start" /></Field>
        <Field label="until"><Input type="time" name="end" /></Field>
        <div className="sm:col-span-2"><SubmitButton variant="secondary">Add</SubmitButton></div>
      </ActionForm>
      <p className="mt-2 text-xs text-zinc-500">For special opening hours, untick “Closed all day” and enter the times.</p>
      {exceptions.length > 0 && (
        <ul className="mt-4 divide-y divide-zinc-100 border-t border-zinc-100">
          {exceptions.map((e) => (
            <li key={e.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <span className="font-medium">{DateTime.fromISO(e.date).setLocale(locale).toFormat("ccc d LLL yyyy")}</span>
                <span className="ml-2 text-zinc-600">{e.start ? `${e.start}–${e.end}` : "Closed"}</span>
                {e.label && <span className="ml-2 text-zinc-500">· {e.label}</span>}
              </div>
              <RemoveButton action={deleteExceptionAction} id={e.id} what="special day" />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Blocked periods: absolute ranges where nothing can be booked (maintenance, a meeting, a long vacation). */
export function BlocksCard({ resourceId, blocks, zone, locale, showResource }: { resourceId?: string; blocks: Block[]; zone: string; locale: string; showResource?: boolean }) {
  const fmt = (d: Date) => DateTime.fromJSDate(d, { zone }).setLocale(locale).toFormat("ccc d LLL yyyy, HH:mm");
  return (
    <Card title="Blocked periods" description="Time that can't be booked — e.g. maintenance, a meeting or a multi-day absence. Leave times empty to block whole days.">
      <ActionForm action={addBlockAction} resetOnSuccess className="grid grid-cols-2 gap-3 sm:items-end">
        {resourceId && <input type="hidden" name="resourceId" value={resourceId} />}
        <Field label="From date"><Input type="date" name="fromDate" required /></Field>
        <Field label="From time"><Input type="time" name="fromTime" /></Field>
        <Field label="To date"><Input type="date" name="toDate" required /></Field>
        <Field label="To time"><Input type="time" name="toTime" /></Field>
        <Field label="Reason (internal)" className="col-span-2"><Input name="reason" maxLength={200} /></Field>
        <div className="col-span-2"><SubmitButton variant="secondary">Block</SubmitButton></div>
      </ActionForm>
      {blocks.length > 0 && (
        <ul className="mt-4 divide-y divide-zinc-100 border-t border-zinc-100">
          {blocks.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div>
                <span className="font-medium">{fmt(b.starts_at)} → {fmt(b.ends_at)}</span>
                {showResource && <span className="ml-2 text-zinc-600">· {b.resource_name ?? "Whole business"}</span>}
                {b.reason && <span className="ml-2 text-zinc-500">· {b.reason}</span>}
              </div>
              <RemoveButton action={deleteBlockAction} id={b.id} what="blocked period" />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
