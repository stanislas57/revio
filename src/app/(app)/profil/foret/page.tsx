import type { Metadata } from "next";
import Link from "next/link";
import { Play, Sprout } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { todayIso } from "@/modules/academic/domain/dates";
import { getMyGamification } from "@/modules/gamification/server/queries";
import { loadSettings } from "@/modules/profile/server/queries";
import { GardenWeek } from "@/modules/forest/components/garden-week";
import { ForestScene } from "@/modules/forest/components/forest-scene";
import { ForestView } from "@/modules/forest/components/forest-view";
import { ForestMeadow } from "@/modules/forest/components/forest-meadow";
import { getMyForest, getMyForestSpots } from "@/modules/forest/server/queries";

export const metadata: Metadata = { title: "Ma forêt" };

export default async function ForestPage() {
  const { supabase, user } = await requireUser();
  const [trees, spots, settings, streakDays] = await Promise.all([
    getMyForest(),
    getMyForestSpots(),
    loadSettings(supabase, user.id),
    // The next rare tree is a help: without the streak, the garden counts from 0.
    getMyGamification()
      .then((g) => g.streak.currentDays)
      .catch(() => 0),
  ]);
  const today = todayIso(settings.timezone);
  // A tab of its own (D-73, D-90): no « back » link.
  return (
    <>
      <PageHeader
        title="Ma forêt"
        description={
          trees.length > 0
            ? `${trees.length} arbre${trees.length > 1 ? "s" : ""} planté${trees.length > 1 ? "s" : ""}. Toi seul peux les voir.`
            : "Chaque séance de révision plante un arbre."
        }
      />
      {trees.length > 0 ? (
        <div className="space-y-6">
          {/* The phone mockup (D-94): the forest card, then the lime button to plant the next tree. */}
          <ForestMeadow
            trees={trees}
            today={today}
            streakDays={streakDays}
            dailyGoalMinutes={settings.dailyGoalMinutes}
          />
          <Link
            href="/focus"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-revio-lime font-heading font-bold text-revio-midnight outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
          >
            <Play className="size-4" aria-hidden /> Planter un nouvel arbre
          </Link>
          <GardenWeek trees={trees} today={today} streakDays={streakDays} />
          <ForestScene trees={trees} spots={spots} editable />
          <details className="[border-radius:26px_22px_28px_24px/22px_28px_24px_26px] border-[1.5px] border-revio-lilac-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 font-heading text-sm font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              Voir la liste de mes arbres
            </summary>
            <div className="px-3 pb-4">
              <ForestView trees={trees} />
            </div>
          </details>
        </div>
      ) : (
        <EmptyState
          icon={Sprout}
          title="Ta forêt attend son premier arbre"
          description="Révise 10 minutes avec Focus : ta première pousse apparaîtra ici."
        >
          <Button asChild className="min-h-11">
            <Link href="/focus">Plante ton premier arbre</Link>
          </Button>
        </EmptyState>
      )}
    </>
  );
}
