import type { Metadata } from "next";
import Link from "next/link";
import { Play } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/auth";
import { todayIso } from "@/modules/academic/domain/dates";
import { getMyGamification } from "@/modules/gamification/server/queries";
import { loadSettings } from "@/modules/profile/server/queries";
import { GardenWeek } from "@/modules/forest/components/garden-week";
import { MyForestSection } from "@/modules/forest/components/my-forest-section";
import { ForestView } from "@/modules/forest/components/forest-view";
import { getMyForest, getMyForestSpots } from "@/modules/forest/server/queries";

export const metadata: Metadata = { title: "Forêt" };

export default async function ForestPage() {
  const { supabase, user } = await requireUser();
  const [trees, spots, settings, gamification] = await Promise.all([
    getMyForest(),
    getMyForestSpots(),
    loadSettings(supabase, user.id),
    // The level and the figures are a help: without them the forest still shows.
    getMyGamification().catch(() => null),
  ]);
  const today = todayIso(settings.timezone);
  const streakDays = gamification?.streak.currentDays ?? 0;
  const progress = gamification
    ? {
        level: gamification.level,
        streakDays,
        totalMinutes: gamification.totalMinutes,
        sessionsCount: gamification.sessionsCount,
      }
    : null;
  // A tab of its own (D-73, D-90): no « back » link. D-122: « Mon jardin cette semaine » first, then « Ma forêt »
  // (level, figures and the forest to arrange), moved here from Réviser.
  return (
    <>
      <PageHeader
        title="Forêt"
        description={
          trees.length > 0
            ? `${trees.length} arbre${trees.length > 1 ? "s" : ""} planté${trees.length > 1 ? "s" : ""}. Toi seul peux les voir.`
            : "Chaque séance de révision plante un arbre."
        }
      />
      <div className="space-y-8">
        <GardenWeek trees={trees} today={today} streakDays={streakDays} />
        <Link
          href="/focus"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-revio-lime font-heading font-bold text-revio-midnight outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
        >
          <Play className="size-4" aria-hidden />{" "}
          {trees.length > 0 ? "Planter un nouvel arbre" : "Plante ton premier arbre"}
        </Link>
        <MyForestSection trees={trees} progress={progress} spots={spots} editable showLink={false} />
        {trees.length > 0 && (
          <details className="[border-radius:26px_22px_28px_24px/22px_28px_24px_26px] border-[1.5px] border-revio-lilac-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 font-heading text-sm font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              Voir la liste de mes arbres
            </summary>
            <div className="px-3 pb-4">
              <ForestView trees={trees} />
            </div>
          </details>
        )}
      </div>
    </>
  );
}
