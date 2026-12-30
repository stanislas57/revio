import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/auth";
import { todayIso } from "@/modules/academic/domain/dates";
import { getMyGamification } from "@/modules/gamification/server/queries";
import { loadSettings } from "@/modules/profile/server/queries";
import { GardenWeek } from "@/modules/forest/components/garden-week";
import { MyForestSection } from "@/modules/forest/components/my-forest-section";
import { PlantButton } from "@/modules/forest/components/plant-button";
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
  // A tab of its own (D-73, D-90): no « back » link. D-134: the scene first, three figures, « Cette semaine » with the
  // next rare tree, then a button that says what it does. The level and the XP are on Profil.
  return (
    <>
      <PageHeader title="Forêt" />
      <div className="space-y-4">
        <MyForestSection trees={trees} progress={progress} spots={spots} editable showLink={false} />
        <GardenWeek trees={trees} today={today} streakDays={streakDays} />
        <PlantButton firstTree={trees.length === 0} />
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
