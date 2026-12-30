import { BarChart3, Sun, Trees, Users, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  /** Shown instead of the label on very small screens (below 360 px). */
  shortLabel?: string;
  icon: LucideIcon;
};

/**
 * The tabs of the bottom bar, the only menu of the app on every screen (D-73). « Revio idéal » (D-127): « Aujourd'hui »
 * (`/accueil`, the one thing to do now) and Notes, then the raised « Réviser » button (Focus), then the forest the
 * sessions grow (D-70) and the friends (`/social`, named « Amis »). The profile, the trophies, the statistics and the settings (« Plus »)
 * are behind the avatar of the header; the ranking, the duels and the sheets are links of « Amis ».
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/accueil", label: "Aujourd'hui", shortLabel: "Auj.", icon: Sun },
  { href: "/notes", label: "Notes", icon: BarChart3 },
  { href: "/profil/foret", label: "Forêt", icon: Trees },
  { href: "/social", label: "Amis", icon: Users },
];

/** How many tabs come before the raised « Réviser » button: Aujourd'hui and Notes (D-127). */
export const TABS_BEFORE_REVISE = 2;

/** Where the raised button of the bar leads. */
export const REVISE_HREF = "/focus";

/** Where the avatar of the header leads. */
export const PROFILE_HREF = "/profil";

const matches = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** The entry of `items` the page belongs to: the longest matching route (`/notes/temps` belongs to `/notes`). */
export function activeNavHref(pathname: string, items: readonly { href: string }[]): string {
  return (
    items.filter((i) => matches(pathname, i.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href ??
    ""
  );
}
