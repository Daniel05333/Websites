import { listMemberships, requireMember } from "@/lib/auth/session";
import { logoutAction } from "../actions";
import { BusinessSwitcher } from "./BusinessSwitcher";
import { NavLinks } from "./NavLinks";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const member = await requireMember();
  const memberships = await listMemberships(member.userId);
  const manager = member.role !== "staff";
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="border-b border-zinc-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-2.5 px-4 py-4 lg:px-5">
            <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-zinc-900 text-sm font-bold text-white">{member.businessName.slice(0, 1)}</div>
            {memberships.length > 1 ? (
              <BusinessSwitcher current={member.businessId} options={memberships} />
            ) : (
              <div className="min-w-0 truncate text-sm font-semibold text-zinc-900">{member.businessName}</div>
            )}
          </div>
          <NavLinks manager={manager} slug={member.businessSlug} />
          <div className="mt-auto hidden border-t border-zinc-100 px-5 py-4 lg:block">
            <div className="truncate text-sm font-medium text-zinc-800">{member.name}</div>
            <div className="truncate text-xs capitalize text-zinc-500">{member.role}</div>
            <form action={logoutAction}><button className="mt-2 text-xs font-medium text-zinc-500 hover:text-zinc-900">Sign out</button></form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
        <form action={logoutAction} className="mt-10 lg:hidden"><button className="text-sm text-zinc-500">Sign out ({member.name})</button></form>
      </main>
    </div>
  );
}
