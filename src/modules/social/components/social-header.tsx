import Link from "next/link";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export const SOCIAL_TABS = [
  { id: "amis", label: "Amis" },
  { id: "groupes", label: "Groupes" },
] as const;
/** « Ma classe » is not a tab any more (D-60): it is not available yet, so it is no longer offered; ?onglet=classe still opens its note. */
export type SocialTab = (typeof SOCIAL_TABS)[number]["id"] | "classe";

/** Amis / Groupes, as in the design: the current one is Deep Violet. */
export function SocialTabs({ current }: { current: SocialTab }) {
  return (
    <nav aria-label="Affichage" className="flex [border-radius:26px_20px_24px_22px] bg-brand-soft p-1">
      {SOCIAL_TABS.map((t) => (
        <Link
          key={t.id}
          href={t.id === "amis" ? "/social" : `/social?onglet=${t.id}`}
          aria-current={t.id === current ? "page" : undefined}
          className={cn(
            "flex min-h-11 items-center px-4 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            t.id === current
              ? "[border-radius:22px_16px_20px_18px/18px_22px_16px_20px] bg-revio-deep text-white"
              : "rounded-full text-revio-text-readable hover:bg-card/60",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * The search of the header: the first letters of a friend's username (3 to 24), answered in « Ajouter un ami » just
 * below. A plain form (it works before the page is interactive). Looking for a shared sheet is not possible yet.
 */
export function SocialSearch({ defaultValue }: { defaultValue?: string }) {
  return (
    <form action="/social#ajouter-ami" role="search" className="relative max-md:hidden">
      <label htmlFor="header-search" className="sr-only">
        Rechercher un ami
      </label>
      <input
        id="header-search"
        name="q"
        type="search"
        minLength={3}
        maxLength={24}
        autoComplete="off"
        defaultValue={defaultValue}
        placeholder="Rechercher un ami…"
        className="h-[46px] w-[260px] max-w-full [border-radius:26px_20px_24px_22px] border bg-card pr-12 pl-[18px] text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      <button
        type="submit"
        aria-label="Lancer la recherche"
        className="absolute top-0 right-0 grid size-[46px] place-items-center rounded-full text-brand-text outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <Search className="size-4" aria-hidden />
      </button>
    </form>
  );
}
