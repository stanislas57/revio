import type { Metadata } from "next";
import Link from "next/link";
import { CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AgendaDay } from "@/modules/agenda/components/agenda-day";
import { AgendaHeader } from "@/modules/agenda/components/agenda-header";
import { AgendaSoonRow, DayCardsMock } from "@/modules/agenda/components/soon";
import { DayStrip } from "@/modules/agenda/components/day-strip";
import { EventForm } from "@/modules/agenda/components/event-form";
import { QuickAdd } from "@/modules/agenda/components/quick-add";
import { Legend } from "@/modules/agenda/components/legend";
import { MonthGrid, StreakChip } from "@/modules/agenda/components/month-grid";
import { SummaryCards } from "@/modules/agenda/components/summary-cards";
import { UpcomingExams } from "@/modules/agenda/components/upcoming-exams";
import { WeekGrid } from "@/modules/agenda/components/week-grid";
import { startOfMonth } from "@/modules/agenda/domain/dates";
import { eachDay } from "@/modules/agenda/domain/dates";
import { findFreeSlots, localNow, revisedInWeek, summarize } from "@/modules/agenda/domain/timetable";
import { expandRange, findConflicts } from "@/modules/agenda/domain/occurrences";
import { viewRange } from "@/modules/agenda/domain/range";
import { PlanCard } from "@/modules/planning/components/plan-card";
import { getAgendaData, getEventChecks, getUpcomingExams } from "@/modules/agenda/server/queries";
import { viewParamsSchema } from "@/modules/agenda/schemas";
import { requireUser } from "@/lib/auth";
import { getStudyStats } from "@/modules/focus/server/stats";
import { getMyGamification } from "@/modules/gamification/server/queries";
import { loadSettings } from "@/modules/profile/server/queries";

export const metadata: Metadata = { title: "Agenda" };

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params = viewParamsSchema.parse({
    vue: Array.isArray(raw.vue) ? raw.vue[0] : raw.vue,
    date: Array.isArray(raw.date) ? raw.date[0] : raw.date,
  });
  const { supabase, user } = await requireUser();
  const settings = await loadSettings(supabase, user.id);
  // The page is a snapshot: "today" and "now" are read once, in the user's time zone.
  const now = localNow(settings.timezone);
  const today = now.date;
  const date = params.date ?? today;
  const { from, to } = viewRange(params.vue, date);
  // The day view also shows the seven days of its week (the strip above the timeline).
  const week = viewRange("semaine", date);
  const fetched = params.vue === "jour" ? week : { from, to };

  // The statistics and the streak are extras: when they fail the page still shows the agenda.
  const [data, upcoming, stats, gamification, checks] = await Promise.all([
    getAgendaData(fetched.from, fetched.to),
    params.vue === "jour" ? Promise.resolve([]) : getUpcomingExams(today, 3),
    params.vue === "jour" ? Promise.resolve(null) : getStudyStats().catch(() => null),
    params.vue === "mois" ? getMyGamification().catch(() => null) : Promise.resolve(null),
    params.vue === "mois" ? Promise.resolve(new Set<string>()) : getEventChecks(fetched.from, fetched.to),
  ]);
  const byDay = expandRange(data.events, data.exams, fetched.from, fetched.to);
  const events = new Map(data.events.map((e) => [e.id, e]));
  const weekSummary = summarize(byDay, from, to);
  const slots = params.vue === "semaine" ? findFreeSlots(byDay, eachDay(from, to), today, now.minutes) : [];
  const revised = stats ? revisedInWeek(stats.daily, from, to, today) : null;
  const seriesDays = new Set((stats?.daily ?? []).filter((d) => d.minutes >= 10).map((d) => d.date));
  let classes = 0;
  let studies = 0;
  for (const day of eachDay(from, to))
    for (const item of byDay.get(day) ?? []) {
      if (item.kind === "class") classes++;
      if (item.kind === "study") studies++;
    }

  return (
    <>
      <div className="space-y-6">
        <AgendaHeader
          view={params.vue}
          date={date}
          today={today}
          from={from}
          to={to}
          counts={{ classes, studies, slots: slots.length }}
        />

        {params.vue === "semaine" && (
          // On a phone the week comes first, right under the controls (an overview of the whole week on the screen);
          // the summary cards, then what is still to come, follow. From 640 px the order of the design.
          <div className="flex flex-col gap-6">
            <div className="max-sm:order-3">
              <SummaryCards
                nextExam={upcoming[0] ?? null}
                today={today}
                week={{
                  done: revised?.complete ? revised.minutes : null,
                  planned: weekSummary.studyMinutes,
                  goal: settings.dailyGoalMinutes * 7,
                }}
                slots={slots}
              />
            </div>
            <div className="max-sm:order-2">
              <Legend />
            </div>
            <div className="max-sm:order-1">
              <WeekGrid
                from={from}
                today={today}
                nowMinutes={now.minutes}
                byDay={byDay}
                subjects={data.subjects}
                slots={slots}
                checks={checks}
              />
            </div>
            <div className="space-y-3 max-sm:order-4">
              <Button asChild variant="outline" className="min-h-11 rounded-full px-4 text-[13px]">
                <Link href={`?vue=jour&date=${today}`}>
                  <CheckCheck aria-hidden /> Valider mes cours
                </Link>
              </Button>
              {/* The « Bientôt » rows (samples, nothing saved) are left out on a phone: less to read (D-63). */}
              <div className="max-sm:hidden">
                <AgendaSoonRow />
              </div>
            </div>
          </div>
        )}

        {params.vue === "mois" && (
          <>
            {gamification && (
              <StreakChip current={gamification.streak.currentDays} record={gamification.streak.recordDays} />
            )}
            <MonthGrid
              from={from}
              to={to}
              month={startOfMonth(date).slice(0, 7)}
              today={today}
              byDay={byDay}
              seriesDays={seriesDays}
            />
            <Legend variant="month" />
            <UpcomingExams exams={upcoming} today={today} />
          </>
        )}

        {params.vue === "jour" && (
          <div className="mx-auto max-w-2xl space-y-5">
            <DayStrip date={date} today={today} weekFrom={week.from} byDay={byDay} />
            <AgendaDay
              date={date}
              today={today}
              nowMinutes={now.minutes}
              items={byDay.get(date) ?? []}
              conflicts={findConflicts(byDay.get(date) ?? [])}
              events={events}
              subjects={data.subjects}
              checks={checks}
            />
            {date >= today && (
              <div className="max-sm:hidden">
                <DayCardsMock />
              </div>
            )}
          </div>
        )}

        <Card id="ajouter" className="scroll-mt-20">
          <CardHeader>
            <CardTitle>Ajouter à l&apos;agenda</CardTitle>
            <CardDescription>Sans rien taper : choisis, étape par étape.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <QuickAdd subjects={data.subjects} today={today} />
            <details className="rounded-2xl border p-4">
              <summary className="min-h-11 cursor-pointer text-sm font-bold">
                Saisie détaillée (heure précise, répétition, date libre)
              </summary>
              <div className="mt-4 space-y-3">
                <p className="text-sm text-muted-foreground">
                  Heures de ton fuseau ({settings.timezone}). Un événement ne peut pas passer minuit.
                </p>
                <EventForm subjects={data.subjects} defaultDate={date} today={today} />
              </div>
            </details>
          </CardContent>
        </Card>

        <PlanCard hasRecommended={data.events.some((e) => e.planStatus === "recommended")} />
      </div>
    </>
  );
}
