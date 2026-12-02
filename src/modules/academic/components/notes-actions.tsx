import Link from "next/link";
import { Clock, GitBranch, Plus, Target } from "lucide-react";

/**
 * « Mes notes » asks for ONE thing (D-60): « Quelle note viser ? », the simulator, as the big button; the other ways on are
 * three short links under it. The scenarios are saved from the simulator, and « Ajouter » leads to the one page that adds or
 * imports subjects.
 */
export function NotesActions({ hasSubjects }: { hasSubjects: boolean }) {
  return (
    <div role="group" aria-label="Aller plus loin" className="space-y-3">
      {hasSubjects ? (
        <Link
          href="/notes/simulateur"
          className="flex min-h-16 items-center justify-between gap-4 [border-radius:34px_28px_36px_30px/30px_36px_28px_34px] bg-[image:var(--revio-cta-gradient)] px-6 py-3 text-white shadow-[0_12px_28px_rgba(123,47,247,0.25)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          <span>
            <span className="block font-heading text-xl font-extrabold">Quelle note viser ?</span>
            <span className="block text-sm text-white/90">Teste : et si j&apos;avais cette note ?</span>
          </span>
          <Target className="size-7 shrink-0" aria-hidden />
        </Link>
      ) : (
        <Link
          href="/notes/importer#ajouter-matiere"
          className="flex min-h-16 items-center justify-between gap-4 [border-radius:34px_28px_36px_30px/30px_36px_28px_34px] bg-[image:var(--revio-cta-gradient)] px-6 py-3 text-white shadow-[0_12px_28px_rgba(123,47,247,0.25)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          <span>
            <span className="block font-heading text-xl font-extrabold">Ajoute ta première matière</span>
            <span className="block text-sm text-white/90">30 secondes, et Revio te dit quoi réviser.</span>
          </span>
          <Plus className="size-7 shrink-0" aria-hidden />
        </Link>
      )}
      <div className="flex flex-wrap gap-x-2 gap-y-1">
        {[
          { href: "/notes/temps", label: "Répartir mon temps", Icon: Clock },
          { href: "/notes/scenarios", label: "Mes scénarios", Icon: GitBranch },
          { href: "/notes/importer", label: "Ajouter une matière", Icon: Plus },
        ].map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold text-brand-text underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <Icon className="size-4" aria-hidden /> {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
