import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { requireUser } from "@/lib/auth";
import { todayIso } from "@/modules/academic/domain/dates";
import { subjectEmoji } from "@/modules/academic/domain/subject-look";
import { getActiveSession } from "@/modules/focus/server/queries";
import { FirstVisit } from "@/modules/academic/components/first-visit";
import { getAcademicSnapshot } from "@/modules/academic/server/queries";
import { getPronoteStatus } from "@/modules/academic/server/pronote-queries";
import { getMyForest } from "@/modules/forest/server/queries";
import { getMyGamification } from "@/modules/gamification/server/queries";
import { InstallApp } from "@/modules/profile/components/install-app";
import { getMyProfile, loadSettings } from "@/modules/profile/server/queries";
import { getMyReminder, vapidPublicKey } from "@/modules/profile/server/reminders";
import { dailyGoalLine, greetingName, nextAction } from "@/modules/planning/domain/today";
import { TodayLaunch } from "@/modules/planning/components/today-launch";
import { getMyAdvice } from "@/modules/planning/server/queries";
import { JoinNowRow } from "@/modules/social/components/join-now-row";
import { getLiveFriends } from "@/modules/social/server/queries";

export const metadata: Metadata = { title: "Aujourd'hui" };

const day = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/**
 * « Aujourd'hui » (D-127), the home tab: one thing to do now (picked from the priorities, Revio convention), the daily
 * goal and the streak, a friend revising now, and the forest. Every block but the first is a help: if it cannot be
 * read, the page still opens.
 */
export default async function TodayPage() {
  const { supabase, user } = await requireUser();
  const [settings, profile, advice, game, live, trees, active, snapshot, pronote, reminder] =
    await Promise.all([
      loadSettings(supabase, user.id),
      getMyProfile().catch(() => null),
      getMyAdvice().catch(() => null),
      getMyGamification().catch(() => null),
      getLiveFriends().catch(() => []),
      getMyForest().catch(() => null),
      getActiveSession().catch(() => null),
      getAcademicSnapshot().catch(() => null),
      getPronoteStatus().catch(() => ({ state: "unavailable" }) as const),
      getMyReminder().catch(() => null),
    ]);
  // The daily reminder (D-131) is offered once the first visit is over, only when the notifications work on Revio.
  const offerReminder = vapidPublicKey() !== null && reminder !== null && !reminder.enabled;
  // No subject yet: the first visit in three screens (D-130) takes the place of « Ta prochaine action ».
  const firstVisit = advice !== null && advice.priorities.length === 0 && !active;
  const action = nextAction(advice?.priorities ?? []);
  const name = profile ? greetingName(profile.displayName, profile.username) : null;
  const streak = game?.streak ?? null;
  const goal = streak?.dailyGoalMinutes ?? settings.dailyGoalMinutes;
  const done = streak?.todayMinutes ?? 0;
  const dateLabel = day.format(new Date(`${todayIso(settings.timezone)}T12:00:00Z`));
  const title = action.subjectName
    ? `${action.subjectName}\u00a0· ${action.minutes}\u00a0min`
    : `Séance libre\u00a0· ${action.minutes}\u00a0min`;
  const reason = action.reason.charAt(0).toUpperCase() + action.reason.slice(1);
  const streakDays = streak?.currentDays ?? 0;
  const streakLabel = `${streakDays} jour${streakDays > 1 ? "s" : ""} de série`;

  return (
    <>
      <PageHeader title="Aujourd'hui" description={dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)} />
      <div className="space-y-5">
        <p className="font-heading text-2xl font-black">{name ? `Salut ${name} 👋` : "Salut 👋"}</p>

        {firstVisit && (
          <FirstVisit target={snapshot?.targetAverage ?? null} pronote={pronote.state !== "unavailable"} />
        )}

        {!firstVisit && (
          <section
            aria-labelledby="next-action-title"
            className="relative space-y-4 overflow-hidden rounded-[30px] bg-[radial-gradient(120%_80%_at_50%_0%,#14806b_0%,#0b4c46_55%,#062725_100%)] p-5 text-white shadow-[0_20px_40px_-20px_rgba(6,39,37,0.9)]"
          >
            <span
              aria-hidden
              className="absolute -top-16 -right-12 size-48 rounded-full bg-[#aef368]/10 blur-2xl"
            />
            <div className="relative">
              <h2
                id="next-action-title"
                className="text-xs font-bold tracking-wider text-[#bfe3d7] uppercase"
              >
                Ta prochaine action
              </h2>
              <p className="mt-1.5 font-heading text-2xl font-black">
                {!active && action.subjectName && (
                  <span aria-hidden className="mr-2">
                    {subjectEmoji(action.subjectName)}
                  </span>
                )}
                {active ? "Ta séance est en cours" : title}
              </p>
              <p className="mt-1 text-sm text-[#d9f0e9]">
                {active ? "Reviens-y pour faire pousser ton arbre." : reason}
                {!active && action.level === "urgent" && (
                  <span className="font-extrabold text-[#ffb59c]"> · 🔥 urgent</span>
                )}
              </p>
            </div>
            <div className="relative">
              {active ? (
                <Link
                  href="/focus"
                  className="flex min-h-13 w-full items-center justify-center rounded-full bg-[#aef368] font-heading text-base font-black text-[#0a3734] outline-none focus-visible:ring-4 focus-visible:ring-white/60"
                >
                  Reprendre ma séance
                </Link>
              ) : (
                <TodayLaunch
                  subjectId={action.subjectId}
                  minutes={action.minutes}
                  share={settings.shareSessionsByDefault}
                  label={`Lancer ${title}`}
                />
              )}
            </div>
            {!active && (
              <Link
                href="/focus"
                className="relative mx-auto flex min-h-11 w-fit items-center gap-1 px-3 text-sm font-semibold text-[#d9f0e9] outline-none focus-visible:ring-4 focus-visible:ring-white/60"
              >
                Autre chose
                <ChevronRight aria-hidden className="size-4" />
              </Link>
            )}
          </section>
        )}

        <section
          aria-labelledby="daily-goal-title"
          className="rounded-[24px] border-[1.5px] border-[#c9e8dc] bg-card p-4 dark:border-[#1d4a42]"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="daily-goal-title" className="font-heading text-base font-extrabold">
              Objectif du jour
            </h2>
            <span className="text-sm text-revio-text-readable tabular-nums">
              {done} / {goal} min
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Temps révisé aujourd'hui, sur ton objectif du jour"
            aria-valuemin={0}
            aria-valuemax={goal}
            aria-valuenow={Math.min(done, goal)}
            className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#e3f2ed] dark:bg-white/12"
          >
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#1b9f7a,#aef368)]"
              style={{ width: `${Math.min(100, goal > 0 ? (done / goal) * 100 : 0)}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-revio-text-readable">
            <span className="font-extrabold text-[#c2410c] dark:text-[#ffb59c]">🔥 {streakLabel}</span>
            {" · "}
            {streakDays === 0 && done === 0
              ? "une séance de 10 min lance ta série"
              : dailyGoalLine(done, goal, streakDays)}
          </p>
        </section>

        {!active && <JoinNowRow friends={live} />}

        <nav
          aria-label="Raccourcis"
          className="divide-y divide-[#c9e8dc] rounded-[24px] border-[1.5px] border-[#c9e8dc] bg-card px-4 dark:divide-[#1d4a42] dark:border-[#1d4a42]"
        >
          <Link
            href="/profil/foret"
            aria-label={
              trees && trees.length === 0 ? "Ta première séance plante ton premier arbre" : "Voir ma forêt"
            }
            className="flex min-h-14 items-center gap-3 outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
          >
            <span aria-hidden className="text-2xl">
              🌳
            </span>
            <span className="min-w-0 flex-1 font-heading text-sm font-extrabold">
              Ma forêt
              <span className="font-sans font-medium text-revio-text-readable">
                {trees ? ` · ${trees.length} arbre${trees.length > 1 ? "s" : ""}` : ""}
              </span>
            </span>
            <ChevronRight aria-hidden className="size-5 text-revio-text-readable" />
          </Link>
          {offerReminder && !firstVisit && (
            <Link
              href="/profil#rappel"
              aria-label="Un rappel par jour ? Une notification à l'heure que tu choisis, seulement si tu n'as pas révisé."
              className="flex min-h-14 items-center gap-3 outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
            >
              <span aria-hidden className="text-2xl">
                🔔
              </span>
              <span className="min-w-0 flex-1 font-heading text-sm font-extrabold">Un rappel par jour ?</span>
              <ChevronRight aria-hidden className="size-5 text-revio-text-readable" />
            </Link>
          )}
          {(game?.sessionsCount ?? 0) > 0 && <InstallApp variant="row" />}
        </nav>

        {!firstVisit && (
          <p className="text-center text-xs text-revio-text-readable">
            Choix de la prochaine action : convention Revio, pas une règle de ton établissement.
          </p>
        )}
      </div>
    </>
  );
}
