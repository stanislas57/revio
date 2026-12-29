import Link from "next/link";
import { StatCard } from "@/components/revio/stat-card";
import { Button } from "@/components/ui/button";
import { formatMinutes } from "@/modules/focus/domain/format";
import { LevelCard } from "@/modules/gamification/components/level-card";
import type { LevelProgress } from "@/modules/gamification/contracts";
import type { Tree } from "../domain/forest";
import { ForestScene } from "./forest-scene";

export type ForestProgress = {
  level: LevelProgress;
  streakDays: number;
  totalMinutes: number;
  sessionsCount: number;
};

/**
 * « Ma forêt » at the bottom of « Réviser »: level and XP, a few figures, then the forest itself. `trees` or `progress`
 * null means it could not be read: the section says so, and starting a session still works.
 */
export function MyForestSection({
  trees,
  progress,
  spots,
}: {
  trees: Tree[] | null;
  progress: ForestProgress | null;
  /** Where the owner arranged the trees on « Ma forêt » (D-116); arranging is done there. */
  spots?: Record<string, { x: number; y: number }>;
}) {
  const days = progress?.streakDays ?? 0;
  return (
    <section aria-labelledby="my-forest-title" className="space-y-4">
      <h2 id="my-forest-title" className="font-heading text-2xl font-extrabold">
        Ma forêt
      </h2>
      {progress ? (
        <>
          <LevelCard level={progress.level} />
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Arbres plantés" value={trees ? String(trees.length) : "—"} />
            <StatCard label="Série" value={`${days} jour${days > 1 ? "s" : ""}`} />
            <StatCard label="Temps révisé" value={formatMinutes(progress.totalMinutes)} />
            <StatCard label="Séances terminées" value={String(progress.sessionsCount)} />
          </dl>
        </>
      ) : (
        <p className="text-base text-revio-text-readable">
          Ta progression n&apos;est pas disponible pour l&apos;instant. Rien n&apos;est perdu.
        </p>
      )}
      {trees === null ? (
        <p className="text-base text-revio-text-readable">
          Ta forêt n&apos;est pas disponible pour l&apos;instant. Rien n&apos;est perdu.
        </p>
      ) : (
        <>
          <ForestScene trees={trees} spots={spots} />
          {trees.length === 0 && (
            <p className="text-center text-base text-revio-text-readable">
              Ta clairière attend son premier arbre : révise 10 minutes.
            </p>
          )}
        </>
      )}
      <Button asChild variant="outline" className="min-h-11 w-full rounded-full">
        <Link href="/profil/foret">Voir toute ma forêt</Link>
      </Button>
    </section>
  );
}
