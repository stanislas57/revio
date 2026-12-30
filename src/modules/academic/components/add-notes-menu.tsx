import Link from "next/link";
import { ChevronRight, Link2, PenLine, Plus, Upload } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type Choice = { href: string; label: string; hint: string; Icon: LucideIcon };

/**
 * One way in to add grades (passe de finition, D-133): a single lime button that unfolds the choices — Pronote and École
 * Directe when they are available, a report, by hand, a new subject. No JavaScript: a disclosure.
 */
export function AddNotesMenu({
  pronote,
  ecoledirecte,
}: {
  pronote: "unavailable" | "connected" | "disconnected";
  ecoledirecte: "unavailable" | "connected" | "disconnected";
}) {
  const choices: Choice[] = [
    ...(pronote !== "unavailable"
      ? [
          {
            href: "/notes/pronote",
            label: pronote === "connected" ? "Pronote connecté" : "Connecter Pronote",
            hint: "Tes notes arrivent toutes seules",
            Icon: Link2,
          },
        ]
      : []),
    ...(ecoledirecte !== "unavailable"
      ? [
          {
            href: "/notes/ecoledirecte",
            label: ecoledirecte === "connected" ? "École Directe connecté" : "Connecter École Directe",
            hint: "Tes notes arrivent toutes seules",
            Icon: Link2,
          },
        ]
      : []),
    {
      href: "/notes/importer#importer",
      label: "Importer un relevé",
      hint: "Une photo ou un PDF",
      Icon: Upload,
    },
    {
      href: "/notes/matieres",
      label: "À la main",
      hint: "Choisis la matière, puis ajoute ta note",
      Icon: PenLine,
    },
    {
      href: "/notes/importer#ajouter-matiere",
      label: "Ajouter une matière",
      hint: "Nom et coefficient",
      Icon: Plus,
    },
  ];
  return (
    <details className="group">
      <summary className="flex min-h-13 cursor-pointer list-none items-center justify-center gap-2 rounded-[20px] bg-revio-lime font-heading text-base font-black text-revio-midnight shadow-[0_10px_24px_-14px_rgba(11,76,70,0.6)] outline-none focus-visible:ring-4 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <Plus
          aria-hidden
          className="size-5 transition-transform group-open:rotate-45 motion-reduce:transition-none"
        />
        Ajouter des notes
      </summary>
      <nav
        aria-label="Ajouter des notes"
        className="mt-2 divide-y divide-revio-lilac-line overflow-hidden rounded-3xl border-[1.5px] border-revio-lilac-line bg-card"
      >
        {choices.map(({ href, label, hint, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-14 items-center gap-3 px-4 py-2 outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
              <Icon aria-hidden className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block font-heading text-[15px] font-bold">{label}</strong>
              <span className="block text-sm text-revio-text-readable">{hint}</span>
            </span>
            <ChevronRight aria-hidden className="size-5 text-revio-text-readable" />
          </Link>
        ))}
      </nav>
    </details>
  );
}
