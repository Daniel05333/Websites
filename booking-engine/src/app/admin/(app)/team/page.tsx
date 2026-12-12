import Link from "next/link";
import { MANAGERS } from "@/lib/auth/session";
import { listResources, listServices, serviceResourceMap } from "@/lib/data/business";
import { Badge, Empty, LinkButton, PageHeader } from "@/components/ui";
import { adminContext } from "../context";

export const metadata = { title: "Team & resources" };

export default async function TeamPage() {
  const { business } = await adminContext(MANAGERS);
  const [resources, services, map] = await Promise.all([listResources(business.id), listServices(business.id), serviceResourceMap(business.id)]);
  const groups = [
    { title: "Team members", kind: "employee" as const, items: resources.filter((r) => r.kind === "employee") },
    { title: "Rental units & resources", kind: "asset" as const, items: resources.filter((r) => r.kind === "asset") },
  ];
  return (
    <>
      <PageHeader title="Team & resources" description="Who (or what) can be booked. Each has its own calendar; double bookings are impossible per person or unit."
        actions={<div className="flex gap-2"><LinkButton href="/admin/team/new?kind=asset" variant="secondary">Add resource</LinkButton><LinkButton href="/admin/team/new">Add team member</LinkButton></div>} />
      <div className="space-y-8">
        {groups.map((g) => (
          <section key={g.kind}>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">{g.title}</h2>
            {g.items.length === 0 ? <Empty title={`No ${g.title.toLowerCase()} yet`} /> : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {g.items.map((r) => {
                  const svc = services.filter((s) => map.some((m) => m.resource_id === r.id && m.service_id === s.id));
                  return (
                    <Link key={r.id} href={`/admin/team/${r.id}`} className="flex gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 transition hover:ring-zinc-300">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white" style={{ background: r.color }}>{r.name.slice(0, 1).toUpperCase()}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-zinc-900">{r.name}</span>
                          {!r.active && <Badge status="cancelled">Inactive</Badge>}
                        </div>
                        <div className="text-xs text-zinc-500">{r.custom_hours ? "Own working hours" : "Business hours"}</div>
                        <div className="mt-1 truncate text-xs text-zinc-600">{svc.length ? svc.map((s) => s.name).join(", ") : "No services assigned"}</div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
