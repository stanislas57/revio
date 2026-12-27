import Link from "next/link";
import { Clock, GitBranch, Target } from "lucide-react";

/**
 * The other tools of « Mes notes », as short links (variant B, D-90): « Et si j'avais… » is on the page itself, and
 * adding a subject is in the header only (no duplicate).
 */
export function NotesActions() {
  return (
    <nav aria-label="Aller plus loin" className="flex flex-wrap gap-x-2 gap-y-1">
      {[
        { href: "/notes/simulateur", label: "Quelle note viser ?", Icon: Target },
        { href: "/notes/scenarios", label: "Mes scénarios", Icon: GitBranch },
        { href: "/notes/temps", label: "Répartir mon temps", Icon: Clock },
      ].map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-bold text-brand-text underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Icon className="size-4" aria-hidden /> {label}
        </Link>
      ))}
    </nav>
  );
}
