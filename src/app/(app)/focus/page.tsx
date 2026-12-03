import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ChevronDown, Timer, Trees } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { ActiveSessionPanel } from "@/modules/focus/components/active-session";
import { RecentSessions } from "@/modules/focus/components/recent-sessions";
import { StartSessionForm } from "@/modules/focus/components/start-session-form";
import { buildDashboard } from "@/modules/academic/domain/dashboard";
import { getAcademicSnapshot } from "@/modules/academic/server/queries";
import { getMySettings } from "@/modules/profile/server/queries";
import { getMyVillageBonusPct } from "@/modules/village/server/queries";
import { getActiveSession, getRecentSessions, listMySubjects } from "@/modules/focus/server/queries";

export const metadata: Metadata = { title: "Focus" };

export default async function FocusPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const wanted = Array.isArray(raw.matiere) ? raw.matiere[0] : raw.matiere;
  const [active, recent, subjects, settings, snapshot, villageBonusPct] = await Promise.all([
    getActiveSession(),
    getRecentSessions(),
    listMySubjects(),
    getMySettings(),
    getAcademicSnapshot(),
    getMyVillageBonusPct(),
  ]);
  // The subject of the next exam is suggested (the person still chooses): « contrôle dans 2 jours ».
  const next = buildDashboard(snapshot).upcomingExams.find(
    (e) => e.subjectId !== null && subjects.some((s) => s.id === e.subjectId),
  );
  const suggestion = next
    ? {
        subjectId: next.subjectId!,
        text: `${next.title}, ${next.inDays === 0 ? "aujourd'hui" : next.inDays === 1 ? "demain" : `dans ${next.inDays} jours`}`,
      }
    : null;
  return (
    <>
      <PageHeader title="Focus" description="Lance une séance de révision chronométrée et gagne de l'XP." />
      <div className="space-y-6">
        {active ? (
          <ActiveSessionPanel session={active} villageBonusPct={villageBonusPct} />
        ) : (
          <StartSessionForm
            subjects={subjects}
            defaultShare={settings.shareSessionsByDefault}
            suggestion={suggestion}
            initialSubjectId={subjects.some((x) => x.id === wanted) ? (wanted ?? "") : ""}
          />
        )}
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
        <Link
          href="/profil/foret"
          className="mx-auto flex min-h-11 w-fit items-center gap-2 rounded-full px-5 text-sm font-bold text-brand-text underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Trees className="size-4" aria-hidden /> Ma forêt
        </Link>
        <Link
          href="/agenda"
          className="mx-auto flex min-h-11 w-fit items-center gap-2 rounded-full px-5 text-sm font-bold text-brand-text underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <CalendarDays className="size-4" aria-hidden /> Planifier mes révisions
        </Link>
      </div>
    </>
  );
}
