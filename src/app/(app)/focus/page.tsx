import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, Timer } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { ActiveSessionPanel } from "@/modules/focus/components/active-session";
import { RecentSessions } from "@/modules/focus/components/recent-sessions";
import { StartSessionForm } from "@/modules/focus/components/start-session-form";
import { getMySettings } from "@/modules/profile/server/queries";
import { getActiveSession, getRecentSessions, listMySubjects } from "@/modules/focus/server/queries";
import { MyForestSection } from "@/modules/forest/components/my-forest-section";
import { getMyForest, getMyForestSpots } from "@/modules/forest/server/queries";
import { AdviceCard } from "@/modules/planning/components/advice-card";
import { EveningPlan } from "@/modules/planning/components/evening-plan";
import { PrioritiesCard } from "@/modules/planning/components/priorities-card";
import { JoinNowRow } from "@/modules/social/components/join-now-row";
import { getLiveFriends } from "@/modules/social/server/queries";
import { getMyAdvice } from "@/modules/planning/server/queries";
import { getMyGamification } from "@/modules/gamification/server/queries";
import { subjectToWork } from "@/modules/academic/domain/focus-subject";
import { getAcademicSnapshot } from "@/modules/academic/server/queries";

export const metadata: Metadata = { title: "Réviser" };

export default async function FocusPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const wanted = Array.isArray(raw.matiere) ? raw.matiere[0] : raw.matiere;
  const [active, recent, subjects, settings, trees, progress, advice, snapshot, spots, live] =
    await Promise.all([
      getActiveSession(),
      getRecentSessions(),
      listMySubjects(),
      getMySettings(),
      // The forest is below the fold: if it cannot be read, a session can still be started.
      getMyForest().catch(() => null),
      getMyGamification()
        .then((g) => ({
          level: g.level,
          streakDays: g.streak.currentDays,
          totalMinutes: g.totalMinutes,
          sessionsCount: g.sessionsCount,
        }))
        .catch(() => null),
      // The advice is a help: if it cannot be computed, a session can still be started.
      getMyAdvice().catch(() => null),
      // The suggested subject is a help too (D-92).
      getAcademicSnapshot().catch(() => null),
      // Where the owner arranged the trees (D-116); the automatic places otherwise.
      getMyForestSpots().catch(() => ({})),
      // Friends revising now (D-118): a help as well.
      getLiveFriends().catch(() => []),
    ]);
  const suggestedId = snapshot
    ? subjectToWork(
        snapshot.subjects.filter((s) => !s.archived),
        snapshot.targetAverage,
      )
    : null;
  return (
    <>
      <PageHeader
        title="Réviser"
        description="Lance une séance chronométrée, gagne de l'XP et fais pousser ta forêt."
      />
      <div className="space-y-6">
        {!active && <JoinNowRow friends={live} />}
        {active ? (
          <ActiveSessionPanel session={active} />
        ) : (
          <StartSessionForm
            defaultShare={settings.shareSessionsByDefault}
            subject={subjects.find((x) => x.id === wanted) ?? null}
            subjects={subjects}
            suggestedId={suggestedId}
          />
        )}
        {advice && (
          <>
            {/* « Ma soirée organisée » and the priorities (D-118), both a Revio convention. */}
            <EveningPlan
              priorities={advice.priorities}
              canLaunch={!active}
              share={settings.shareSessionsByDefault}
            />
            <PrioritiesCard priorities={advice.priorities} />
            {/* The advice of the next three days stays one tap away (D-84, D-104). */}
            <details className="group [border-radius:26px_22px_28px_24px/22px_28px_24px_26px] border-[1.5px] border-revio-lilac-line">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 font-heading text-sm font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                Conseils des 3 prochains jours
                <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="p-2 pt-0">
                <AdviceCard
                  days={advice.days}
                  hasSubjects={advice.hasSubjects}
                  canLaunch={!active}
                  share={settings.shareSessionsByDefault}
                  exams={advice.examsByDay}
                />
              </div>
            </details>
          </>
        )}
        <MyForestSection trees={trees} progress={progress} spots={spots} />
        {/* The past sessions are one tap away (D-63): the screen is for starting. */}
        <details className="group space-y-3 [border-radius:26px_22px_28px_24px/22px_28px_24px_26px] border-[1.5px] border-revio-lilac-line">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 font-heading text-sm font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            <span id="recent-title">Séances récentes</span>
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="px-4 pb-4">
            {recent.length > 0 ? (
              <RecentSessions sessions={recent} />
            ) : (
              <EmptyState
                icon={Timer}
                title="Aucune séance pour l'instant"
                description="Chaque minute de révision rapporte 1 XP, dès 5 minutes de séance. Tes séances terminées apparaîtront ici."
              >
                {!active && (
                  <Button asChild className="min-h-11">
                    <Link href="#nouvelle-seance">Lance ta première séance</Link>
                  </Button>
                )}
              </EmptyState>
            )}
          </div>
        </details>
      </div>
    </>
  );
}
