import Link from "next/link";
import { notFound } from "next/navigation";
import { MANAGERS } from "@/lib/auth/session";
import { listResources, listServices, serviceResourceMap } from "@/lib/data/business";
import { getWeeklyHours, listBlocks, listExceptions } from "@/lib/data/manage";
import { deleteResourceAction, saveResourceAction } from "@/app/admin/actions";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { Card, Checkbox, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { HoursEditor } from "@/components/admin/HoursEditor";
import { BlocksCard, ExceptionsCard } from "@/components/admin/ScheduleCards";
import { adminContext, param } from "../../context";

export const metadata = { title: "Team member" };

export default async function ResourcePage(props: PageProps<"/admin/team/[id]">) {
  const [{ id }, sp] = await Promise.all([props.params, props.searchParams]);
  const { business } = await adminContext(MANAGERS);
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [resources, services, map] = await Promise.all([listResources(business.id), listServices(business.id), serviceResourceMap(business.id)]);
  const r = isNew ? null : resources.find((x) => x.id === id);
  if (!isNew && !r) notFound();
  const kind = r?.kind ?? (param(sp, "kind") === "asset" ? "asset" : "employee");
  const [hours, exceptions, blocks, businessHours] = r
    ? await Promise.all([getWeeklyHours(business.id, r.id), listExceptions(business.id, r.id), listBlocks(business.id, r.id), getWeeklyHours(business.id, null)])
    : [[], [], [], []];
  const assigned = r ? map.filter((m) => m.resource_id === r.id).map((m) => m.service_id) : [];
  const noun = kind === "asset" ? "resource" : "team member";

  return (
    <>
      <div className="mb-2 text-sm"><Link href="/admin/team" className="text-zinc-500 hover:text-zinc-900">← Team & resources</Link></div>
      <PageHeader title={r ? r.name : `New ${noun}`}
        actions={r && (
          <ActionForm action={deleteResourceAction} confirm={`Delete ${r.name}? Past bookings are kept.`}>
            <input type="hidden" name="id" value={r.id} />
            <SubmitButton variant="danger" size="sm">Delete</SubmitButton>
          </ActionForm>
        )} />
      {param(sp, "saved") && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">Created. You can now set working hours and days off below.</p>}

      <ActionForm action={saveResourceAction} className="grid gap-6 lg:grid-cols-3">
        {r && <input type="hidden" name="id" value={r.id} />}
        <Card title="Profile" className="lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type">
              <Select name="kind" defaultValue={kind}><option value="employee">Team member</option><option value="asset">Resource / rental unit</option></Select>
            </Field>
            <Field label="Name"><Input name="name" required maxLength={120} defaultValue={r?.name} /></Field>
            <Field label="Email" hint="Receives booking notifications when enabled in Settings."><Input name="email" type="email" defaultValue={r?.email ?? ""} /></Field>
            <Field label="Calendar colour"><Input name="color" type="color" defaultValue={r?.color ?? "#6366f1"} className="h-10 p-1" /></Field>
            <Field label="Photo URL" hint="Optional, https only."><Input name="image_url" type="url" defaultValue={r?.image_url ?? ""} /></Field>
            <Field label="Sort order"><Input name="sort_order" type="number" defaultValue={r?.sort_order ?? 0} /></Field>
            <Field label="Description" className="sm:col-span-2" hint="Shown to customers when choosing."><Textarea name="description" rows={2} maxLength={500} defaultValue={r?.description} /></Field>
          </div>
        </Card>
        <div className="space-y-6">
          <Card title="Services">
            {services.length === 0 ? <p className="text-sm text-zinc-500">No services yet.</p> : (
              <div className="space-y-2">{services.map((s) => <Checkbox key={s.id} name="serviceIds" value={s.id} defaultChecked={assigned.includes(s.id)} label={s.name} />)}</div>
            )}
          </Card>
          <Card title="Availability">
            <div className="space-y-3">
              <Checkbox name="active" defaultChecked={r?.active ?? true} label="Bookable" />
              <Checkbox name="custom_hours" defaultChecked={r?.custom_hours ?? false} label="Own working hours" hint="Otherwise follows the business opening hours." />
            </div>
          </Card>
          <SubmitButton className="w-full">{r ? "Save" : `Create ${noun}`}</SubmitButton>
        </div>
      </ActionForm>

      {r && (
        <div className="mt-8 grid gap-6 xl:grid-cols-2">
          <Card title="Working hours" description={r.custom_hours ? "Bookable only inside these hours and the business opening hours." : "Tick “Own working hours” and save to use a personal schedule."}>
            <HoursEditor resourceId={r.id} initial={r.custom_hours ? hours : businessHours} disabled={!r.custom_hours} />
          </Card>
          <div className="space-y-6">
            <ExceptionsCard resourceId={r.id} exceptions={exceptions} locale={business.locale} title={kind === "asset" ? "Unavailable days" : "Days off, vacation & special hours"} />
            <BlocksCard resourceId={r.id} blocks={blocks} zone={business.timezone} locale={business.locale} />
          </div>
        </div>
      )}
    </>
  );
}
