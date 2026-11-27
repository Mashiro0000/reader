"use client";
import { Library, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/reader/library", label: "Library", Icon: Library },
  { href: "/reader/account", label: "Account", Icon: UserRound },
];

/** Sidebar on lg+, a top bar below. */
export function SidebarNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main"
      className="flex shrink-0 gap-1 border-b border-border bg-bg p-2 lg:h-full lg:w-sidebar lg:flex-col lg:border-r lg:border-b-0 lg:p-4">
      {items.map(({ href, label, Icon }) => {
        const active = path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={`flex h-10 items-center gap-3 rounded-md px-3 text-sm ${active ? "bg-surface font-semibold text-ink" : "text-muted hover:bg-surface hover:text-ink"}`}>
            <Icon aria-hidden className="size-4" />{label}
          </Link>
        );
      })}
    </nav>
  );
}
