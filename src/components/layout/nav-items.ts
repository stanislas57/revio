import { BarChart3, Home, Trees, Users, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/**
 * The four tabs of the bottom bar, the only menu of the app on every screen (D-73): Accueil and Notes before the raised
 * « Réviser » button (Focus), Social and Forêt after it, five targets in all. Notes comes right after the home: the
 * average and the grade to aim for are the first use of the app (D-31). The forest (`/profil/foret`) follows Social: it
 * is what the sessions grow (D-70). The profile, the statistics and the ranking have no tab: the profile is the avatar
 * of the header, the statistics a link of the profile, the ranking a link of Social. There is no agenda any more (D-84): the calendar was removed, the Revio advice for three days is a
 * card of the home and of « Réviser ».
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/accueil", label: "Accueil", icon: Home },
  { href: "/notes", label: "Notes", icon: BarChart3 },
  { href: "/social", label: "Social", icon: Users },
  { href: "/profil/foret", label: "Forêt", icon: Trees },
];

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
