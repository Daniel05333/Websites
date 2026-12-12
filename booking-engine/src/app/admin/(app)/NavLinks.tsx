"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

const icons: Record<string, string> = {
  overview: "M3 12 12 3l9 9M5 10v10h5v-6h4v6h5V10",
  calendar: "M3 5h18v16H3zM16 3v4M8 3v4M3 10h18",
  bookings: "M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01",
  customers: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM22 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8",
  services: "M4 7h16M4 12h16M4 17h10",
  team: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0",
  schedule: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z",
  embed: "m16 18 6-6-6-6M8 6l-6 6 6 6",
  emails: "M4 4h16v16H4zM22 6l-10 7L2 6",
  audit: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
};

export function NavLinks({ manager, slug }: { manager: boolean; slug: string }) {
  const path = usePathname();
  const items = [
    { href: "/admin", label: "Overview", icon: "overview" },
    { href: "/admin/calendar", label: "Calendar", icon: "calendar" },
    { href: "/admin/bookings", label: "Bookings", icon: "bookings" },
    { href: "/admin/customers", label: "Customers", icon: "customers" },
    ...(manager
      ? [
          { href: "/admin/services", label: "Services & rentals", icon: "services" },
          { href: "/admin/team", label: "Team & resources", icon: "team" },
          { href: "/admin/schedule", label: "Opening hours", icon: "schedule" },
          { href: "/admin/settings", label: "Settings", icon: "settings" },
          { href: "/admin/embed", label: "Website widget", icon: "embed" },
          { href: "/admin/emails", label: "Email log", icon: "emails" },
          { href: "/admin/audit", label: "Audit log", icon: "audit" },
        ]
      : []),
  ];
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:pb-0">
      {items.map((i) => {
        const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={cx("flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition", active ? "bg-zinc-100 text-zinc-900" : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900")}>
            <svg viewBox="0 0 24 24" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[i.icon]} /></svg>
            {i.label}
          </Link>
        );
      })}
      <a href={`/b/${slug}`} target="_blank" rel="noopener" className="flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900">
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 3h7v7M10 14 21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" /></svg>
        Booking page
      </a>
    </nav>
  );
}
