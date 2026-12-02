import type { Metadata } from "next";
import { AutoStrip } from "@/components/revio/auto-strip";
import { HomeActionCard } from "@/modules/academic/components/home-action-card";
import { HomeNotesCard } from "@/modules/academic/components/home-notes-card";
import { nextAction } from "@/modules/academic/domain/next-action";
import { buildDashboard } from "@/modules/academic/domain/dashboard";
import { HomeUpcomingCard } from "@/modules/agenda/components/home-upcoming-card";
import { expandRange } from "@/modules/agenda/domain/occurrences";
import { upcomingItems, upcomingWindowEnd } from "@/modules/agenda/domain/upcoming";
import { getAgendaData } from "@/modules/agenda/server/queries";
import { todayIso } from "@/modules/academic/domain/dates";
import { HomeSessionsCard } from "@/modules/focus/components/home-sessions-card";
import { HomeLevelCard, HomeStreakCard } from "@/modules/gamification/components/home-cards";
import { getMyGamification } from "@/modules/gamification/server/queries";
import { getMyProfile, loadSettings } from "@/modules/profile/server/queries";
import { HomeFriendsCard } from "@/modules/social/components/home-friends-card";
import { getLiveFriends, listFriends } from "@/modules/social/server/queries";
import { requireUser } from "@/lib/auth";
import { getAcademicSnapshot } from "@/modules/academic/server/queries";

export const metadata: Metadata = { title: "Accueil" };

/** Current wall-clock time "HH:MM" in the user's time zone (to skip today's agenda items that are over). */
function nowTime(timeZone: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

export default async function AccueilPage() {
  const { supabase, user } = await requireUser();
  const settings = await loadSettings(supabase, user.id);
  const today = todayIso(settings.timezone);
  const [snapshot, profile, stats, friends, live, agenda] = await Promise.all([
    getAcademicSnapshot(),
    getMyProfile(),
    getMyGamification(),
    listFriends(),
    getLiveFriends(),
    getAgendaData(today, upcomingWindowEnd(today)),
  ]);
  const upcoming = upcomingItems(
    expandRange(agenda.events, agenda.exams, today, upcomingWindowEnd(today)),
    today,
    nowTime(settings.timezone),
  );
  // An empty display name falls back to the username.
  const name = profile.displayName || profile.username;
  const dashboard = buildDashboard(snapshot);
  const names = new Map(snapshot.subjects.map((s) => [s.id, s.name]));
  const nextExam = dashboard.upcomingExams[0] ?? null;
  const action = nextAction({
    activeSubjects: dashboard.activeSubjects.length,
    nextExam: nextExam && {
      title: nextExam.title,
      examOn: nextExam.examOn,
      inDays: nextExam.inDays,
      subjectId: nextExam.subjectId,
      subjectName: nextExam.subjectName,
    },
    streak: stats.streak,
  });

  return (
    <div data-page-background="landing" className="space-y-8">
      {/* ONE thing to do (D-63): the data of the person turned into the next action, with one big button. */}
      <div className="pt-4 sm:pt-8">
        <HomeActionCard action={action} name={name ?? ""} />
      </div>

      <section aria-label="Ton tableau de bord" className="space-y-6">
        <HomeNotesCard dashboard={dashboard} subjectNames={names} />
        {/* Level, streak, sessions and friends: small squares that slide slowly by themselves and can be taken by hand (D-56). */}
        <AutoStrip
          label="Tes chiffres : niveau, série, séances et amis"
          items={[
            { key: "level", node: <HomeLevelCard level={stats.level} /> },
            { key: "streak", node: <HomeStreakCard streak={stats.streak} /> },
            {
              key: "sessions",
              node: <HomeSessionsCard sessions={stats.sessionsCount} totalMinutes={stats.totalMinutes} />,
            },
            { key: "friends", node: <HomeFriendsCard friends={friends.length} studyingNow={live.length} /> },
          ]}
        />
        <HomeUpcomingCard items={upcoming} today={today} />
      </section>
    </div>
  );
}
