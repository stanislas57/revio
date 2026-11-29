import type { Metadata } from "next";
import Link from "next/link";
import { Clock } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { BackToNotes } from "@/modules/academic/components/back-to-notes";
import { ConventionNote } from "@/modules/academic/components/priorities";
import { TimeSplit } from "@/modules/academic/components/time-split";
import { formatAverage1, formatCoefficient } from "@/modules/academic/domain/format";
import { allocateStudyTime } from "@/modules/academic/domain/time-allocation";
import { weightedAverage } from "@/modules/academic/domain/weighted-average";
import { loadNotesOverview } from "@/modules/academic/server/overview";
import { addDays, eachDay, formatDayMonth, startOfWeek, weekdayIndex } from "@/modules/agenda/domain/dates";
import { expandRange } from "@/modules/agenda/domain/occurrences";
import { localNow } from "@/modules/agenda/domain/timetable";
import { getAgendaData } from "@/modules/agenda/server/queries";

export const metadata: Metadata = { title: "Répartir mon temps" };

export default async function TimePage() {
  const { snapshot, dashboard, settings, weeklyGoalMinutes } = await loadNotesOverview();
  const now = localNow(settings.timezone);
  // The week of today; on Sunday (the day of rest) the next week, the only one with room left.
  const from = startOfWeek(weekdayIndex(now.date) === 6 ? addDays(now.date, 1) : now.date);
  const to = addDays(from, 6);
  const days = eachDay(from, to);
  const agenda = await getAgendaData(from, to);
  const byDay = Object.fromEntries(expandRange(agenda.events, agenda.exams, from, to));

  const byId = new Map(dashboard.priorities.map((p) => [p.id, p]));
  const subjects = dashboard.activeSubjects.filter((s) => s.coefficient > 0);
  const nextExam = new Map<string, number>();
  for (const e of dashboard.upcomingExams)
    if (e.subjectId && !nextExam.has(e.subjectId)) nextExam.set(e.subjectId, e.inDays);
  const allocInputs = subjects.flatMap((s) => {
    const p = byId.get(s.id);
    return p
      ? [
          {
            id: s.id,
            name: s.name,
            coefficient: s.coefficient,
            score: p.score,
            pointValue: p.pointValue,
            needsAttention: p.needsAttention,
          },
        ]
      : [];
  });
  const initial = Object.fromEntries(
    allocateStudyTime(allocInputs, weeklyGoalMinutes, "priorities").map((a) => [a.id, a.minutes]),
  );
  const splitSubjects = subjects.map((s) => {
    const avg = weightedAverage(s.grades);
    const days = nextExam.get(s.id);
    return {
      id: s.id,
      name: s.name,
      sub: [
        days === undefined
          ? null
          : days === 0
            ? "Examen aujourd'hui"
            : days === 1
              ? "Examen demain"
              : `Examen J-${days}`,
        avg === null ? "pas de note" : formatAverage1(avg),
        `coef. ${formatCoefficient(s.coefficient)}`,
      ]
        .filter(Boolean)
        .join(" · "),
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <BackToNotes />
        <PageHeader
          title="Répartir mon temps"
          description={`Semaine du ${formatDayMonth(from)} au ${formatDayMonth(to)}`}
        />
      </div>
      {subjects.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="Il faut au moins une matière"
          description="La répartition suit tes matières, tes notes et tes examens."
        >
          <Button asChild className="min-h-11">
            <Link href="/notes/importer#ajouter-matiere">Ajouter ma première matière</Link>
          </Button>
        </EmptyState>
      ) : (
        <TimeSplit
          subjects={splitSubjects}
          allocInputs={allocInputs}
          initial={initial}
          goalMinutes={weeklyGoalMinutes}
          week={{ days, today: snapshot.today, nowMinutes: now.minutes, byDay }}
        />
      )}
      <ConventionNote />
    </div>
  );
}
