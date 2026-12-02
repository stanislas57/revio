import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { LinkCard } from "@/components/revio/link-card";
import { OrganicCard } from "@/components/revio/organic-card";
import type { Dashboard } from "../domain/dashboard";
import { formatAverage } from "../domain/format";

/**
 * Home: the overall average as a gauge out of 20 (a bar, not a table), with one sentence, and a short link to « Quelle note
 * viser ? ». The card leads to Notes. The average is Revio's convention, not a school's rule.
 */
export function HomeNotesCard({
  dashboard,
  subjectNames,
}: {
  dashboard: Dashboard;
  subjectNames: Map<string, string>;
}) {
  const first = dashboard.priorities.find((p) => p.needsAttention);
  const percent =
    dashboard.overall === null ? 0 : Math.min(100, Math.max(0, Math.round((dashboard.overall / 20) * 100)));
  return (
    <div className="space-y-2">
      <LinkCard href="/notes" label="Voir mes notes" className="h-full">
        <OrganicCard className="h-full justify-center">
          <span
            aria-hidden
            className="flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-text"
          >
            <BarChart3 className="size-7" />
          </span>
          <h2 className="text-sm font-bold tracking-wide text-muted-foreground uppercase">Mes notes</h2>
          <p className="font-heading text-4xl font-extrabold tabular-nums">
            {dashboard.overall === null ? "—" : formatAverage(dashboard.overall)}
          </p>
          {dashboard.overall !== null && (
            <div
              role="progressbar"
              aria-label="Moyenne sur 20"
              aria-valuemin={0}
              aria-valuemax={20}
              aria-valuenow={Math.round(dashboard.overall * 10) / 10}
              className="h-3 w-full max-w-xs overflow-hidden rounded-full bg-revio-lilac"
            >
              <div className="h-full rounded-full bg-revio-deep" style={{ width: `${percent}%` }} />
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            {dashboard.activeSubjects.length === 0
              ? "Ajoute ta première matière."
              : first
                ? `À réviser : ${subjectNames.get(first.id) ?? first.name}`
                : "Ta moyenne sur 20."}
          </p>
        </OrganicCard>
      </LinkCard>
      {dashboard.activeSubjects.length > 0 && (
        <Link
          href="/notes/simulateur"
          className="mx-auto flex min-h-11 w-fit items-center rounded-full px-5 text-sm font-bold text-brand-text underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          Quelle note viser ?
        </Link>
      )}
    </div>
  );
}
