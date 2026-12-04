"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Vue d'ensemble" },
  { href: "/admin/audience", label: "Audience" },
  { href: "/admin/utilisateurs", label: "Utilisateurs" },
  { href: "/admin/activite", label: "Activité" },
  { href: "/admin/comptes", label: "Comptes" },
] as const;

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Console d'administration" className="flex flex-wrap gap-1">
      {ITEMS.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center rounded-md px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50",
              active ? "bg-muted text-foreground" : "text-muted-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
