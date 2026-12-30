"use client";

import { usePathname } from "next/navigation";
import { MobileDock, type NavItem as RevioNavItem } from "@/components/revio/mobile-dock";
import { activeNavHref, NAV_ITEMS, REVISE_HREF, TABS_BEFORE_REVISE } from "./nav-items";

export type ShellProfile = {
  name: string;
  subtitle: string;
  initials: string;
  level: number;
  xp: number;
  xpMax: number;
  /** Unread notifications: the badge of the « Amis » tab. */
  unread?: number;
};

const DOCK_ITEMS: RevioNavItem[] = NAV_ITEMS.map(({ href, label, shortLabel, icon }) => ({
  href,
  label,
  shortLabel,
  Icon: icon,
}));

/** The bottom bar, on every screen: Aujourd'hui, Notes, the raised « Réviser » button (Focus), Forêt and Amis (D-73, D-127). */
export function ShellDock({ unread = 0 }: { unread?: number }) {
  const pathname = usePathname();
  return (
    <MobileDock
      items={DOCK_ITEMS.map((i) => (i.href === "/social" && unread > 0 ? { ...i, badge: unread } : i))}
      activeHref={activeNavHref(pathname, DOCK_ITEMS)}
      reviseHref={REVISE_HREF}
      reviseActive={activeNavHref(pathname, [{ href: REVISE_HREF }]) === REVISE_HREF}
      splitAt={TABS_BEFORE_REVISE}
    />
  );
}
