import { BarChart3, Trees, Users, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/**
 * The tabs of the bottom bar, the only menu of the app on every screen (D-73), in the order of variant B (D-90):
 * Notes first (the average and the grade to aim for are the first use of Revio, D-31), then the raised « Réviser »
 * button (Focus), then the forest the sessions grow (D-70) and the friends (`/social`, named « Amis »). There is no
 * home tab any more: `/accueil` redirects to Notes. The profile, the trophies, the statistics and the settings (« Plus »)
 * are behind the avatar of the header; the ranking, the duels and the sheets are links of « Amis ».
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/notes", label: "Notes", icon: BarChart3 },
  { href: "/profil/foret", label: "Forêt", icon: Trees },
  { href: "/social", label: "Amis", icon: Users },
];

/** How many tabs come before the raised « Réviser » button: only Notes (D-90). */
export const TABS_BEFORE_REVISE = 1;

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
