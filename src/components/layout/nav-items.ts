import { BarChart3, Home, Users, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Sub-pages, shown under the entry in the desktop sidebar while it is the current one. */
  children?: { href: string; label: string }[];
};

/**
 * The three entries of the menu (Accueil, Notes, Social), each on an existing route (D-63): with the raised "Réviser" button
 * (Focus) they are the four targets of the mobile bar, the most a teenager has to choose from. Notes comes right after the
 * home: the average and the grade to aim for are the first use of the app (D-31). The agenda has no entry of its own any more:
 * it is one tap from the home card « Aujourd'hui », from « Réviser » (Planifier) and from a test of Notes, and its address
 * (`/agenda`) is unchanged. The profile, the statistics and the ranking have no entry either: the profile is the card of the
 * sidebar (and the avatar of the header), the statistics a link of the profile, the ranking a link of Social.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/accueil", label: "Accueil", icon: Home },
  {
    href: "/notes",
    label: "Notes",
    icon: BarChart3,
    children: [
      { href: "/notes", label: "Mes notes" },
      { href: "/notes/simulateur", label: "Simulateur & scénarios" },
      { href: "/notes/temps", label: "Répartir mon temps" },
      { href: "/notes/importer", label: "Importer · ajouter" },
    ],
  },
  { href: "/social", label: "Social", icon: Users },
];

/** Where the profile card and the avatar lead. */
export const PROFILE_HREF = "/profil";

const matches = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** The entry of `items` the page belongs to: the longest matching route (`/notes/temps` belongs to `/notes`). */
export function activeNavHref(pathname: string, items: readonly { href: string }[]): string {
  return (
    items.filter((i) => matches(pathname, i.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href ??
    ""
  );
}
