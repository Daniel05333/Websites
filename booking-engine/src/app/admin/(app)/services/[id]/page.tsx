import Link from "next/link";
import { notFound } from "next/navigation";
import { getService, listResources, serviceResourceMap } from "@/lib/data/business";
import { MANAGERS } from "@/lib/auth/session";
import { deleteServiceAction } from "@/app/admin/actions";
import { ConfirmForm } from "@/components/ui/ActionForm";
import { Button, PageHeader } from "@/components/ui";
import { adminContext, param } from "../../context";
import { ServiceForm } from "./ServiceForm";

export const metadata = { title: "Service" };

export default async function ServicePage(props: PageProps<"/admin/services/[id]">) {
  const [{ id }, sp] = await Promise.all([props.params, props.searchParams]);
  const { business } = await adminContext(MANAGERS);
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [service, resources, map] = await Promise.all([isNew ? null : getService(business.id, id), listResources(business.id), serviceResourceMap(business.id)]);
  if (!isNew && !service) notFound();
  const assigned = service ? map.filter((m) => m.service_id === service.id).map((m) => m.resource_id) : resources.map((r) => r.id);
  return (
    <>
      <div className="mb-2 text-sm"><Link href="/admin/services" className="text-zinc-500 hover:text-zinc-900">← Services</Link></div>
      <PageHeader title={service ? service.name : "New service"}
        actions={service && (
          <ConfirmForm action={deleteServiceAction} confirm="Delete this service? Existing bookings are kept.">
            <input type="hidden" name="id" value={service.id} />
            <Button type="submit" variant="danger" size="sm">Delete</Button>
          </ConfirmForm>
        )} />
      {param(sp, "saved") && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">Service created.</p>}
      <ServiceForm service={service} resources={resources.map((r) => ({ id: r.id, name: r.name, kind: r.kind, active: r.active }))} assigned={assigned} currency={business.currency} />
    </>
  );
}
