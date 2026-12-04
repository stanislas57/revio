"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { NavItem as RevioNavItem } from "@/components/revio/mobile-dock";
import { TopNav } from "@/components/revio/top-nav";
import { Zap } from "lucide-react";
import { activeNavHref, NAV_ITEMS } from "./nav-items";

export type ShellProfile = {
  name: string;
  levelNumber: number;
  levelName: string;
};

/** The entries of the menu, then Focus (« Réviser »). */
const TOP_ITEMS: RevioNavItem[] = [
  ...NAV_ITEMS.map(({ href, label, icon, children }) => ({ href, label, Icon: icon, children })),
  { href: "/focus", label: "Réviser", Icon: Zap },
];

/** Every entry (Focus included) in one bar, scrolling sideways on mobile. */
export function ShellTopNav({ profile, actions }: { profile: ShellProfile; actions: ReactNode }) {
  const pathname = usePathname();
  return (
    <TopNav
      items={TOP_ITEMS}
      activeHref={activeNavHref(pathname, TOP_ITEMS)}
      homeHref="/accueil"
      level={{ number: profile.levelNumber, name: profile.levelName }}
      actions={actions}
      className="sticky top-0 z-40"
    />
  );
}
