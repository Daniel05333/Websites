import Link from "next/link";
import { publicConfig } from "@/lib/public";
import { MANAGERS } from "@/lib/auth/session";
import { PageHeader } from "@/components/ui";
import { adminContext, param } from "../../context";
import { NewBookingForm } from "./NewBookingForm";
import { listServices, serviceResourceMap, listResources } from "@/lib/data/business";

export const metadata = { title: "New booking" };

export default async function NewBooking(props: PageProps<"/admin/bookings/new">) {
  const sp = await props.searchParams;
  const { business } = await adminContext(MANAGERS);
  // admins may also book inactive services, so build the list here rather than from the public config
  const [config, services, map, resources] = await Promise.all([publicConfig(business), listServices(business.id), serviceResourceMap(business.id), listResources(business.id, { activeOnly: true })]);
  return (
    <>
      <div className="mb-2 text-sm"><Link href="/admin/bookings" className="text-zinc-500 hover:text-zinc-900">← Bookings</Link></div>
      <PageHeader title="New booking" description="Bookings you create here are confirmed immediately and never require online payment." />
      <NewBookingForm
        slug={business.slug}
        timezone={business.timezone}
        services={services.map((s) => ({ id: s.id, name: s.name, kind: s.kind, rentalUnit: s.rental_unit, active: s.active, minUnits: s.min_units, resourceIds: map.filter((m) => m.service_id === s.id).map((m) => m.resource_id) }))}
        resources={resources.map((r) => ({ id: r.id, name: r.name }))}
        publicServiceIds={config.services.map((s) => s.id)}
        prefill={{ date: param(sp, "date"), time: param(sp, "time"), resource: param(sp, "resource"), service: param(sp, "service") }}
      />
    </>
  );
}
