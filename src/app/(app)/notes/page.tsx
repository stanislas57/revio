import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ChunkyButton } from "@/components/revio/chunky-button";
import { Button } from "@/components/ui/button";
import { PeriodToggleMock } from "@/modules/academic/components/soon";
import { ExamsTimeline } from "@/modules/academic/components/exams-timeline";
import { NotesHub } from "@/modules/academic/components/notes-hub";
import { AverageCard, NextExamCard, NotesLinks } from "@/modules/academic/components/notes-hero";
import { ConventionNote, Priorities } from "@/modules/academic/components/priorities";
import { SubjectsGridSection } from "@/modules/academic/components/subjects-grid";
import { SubjectsSection } from "@/modules/academic/components/subjects-section";
import { TargetForm } from "@/modules/academic/components/target-form";
import { formatShortDate } from "@/modules/academic/domain/dates";
import { loadNotesOverview } from "@/modules/academic/server/overview";
import { STUDY_LEVEL_LABELS } from "@/modules/profile/domain/education";

export const metadata: Metadata = { title: "Mes notes" };

export default async function NotesPage() {
  const data = await loadNotesOverview();
  const {
    snapshot,
    dashboard,
    scenarios,
    education,
    settings,
    trend,
    minutes,
    weeklyGoalMinutes,
    readiness,
  } = data;
  const lastGrade = dashboard.activeSubjects
    .flatMap((s) => s.grades.map((g) => g.gradedOn))
    .filter((d): d is string => d !== null)
    .sort()
    .pop();
  // The study level only when the person gave one (Mes informations): never guessed.
  const eyebrow = [
    education.studyLevel ? STUDY_LEVEL_LABELS[education.studyLevel].label : null,
    lastGrade
      ? `dernière note le ${formatShortDate(lastGrade)}`
      : "tes matières, tes moyennes, tes priorités",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mes notes"
        description={eyebrow}
        actions={
          <>
            <PeriodToggleMock />
            <Button
              asChild
              variant="outline"
              className="min-h-12 [border-radius:26px_18px_24px_20px] border-2 border-dashed border-primary px-[18px] text-brand-text"
            >
              <Link href="/notes/importer#importer">
                <Upload aria-hidden /> Importer un relevé
              </Link>
            </Button>
            <ChunkyButton
              asChild
              size="lg"
              className="min-h-12 [border-radius:18px_26px_20px_24px] px-5 lg:hidden"
            >
              <Link href="/notes/ajouter">
                <Plus aria-hidden /> Ajouter une matière
              </Link>
            </ChunkyButton>
            <ChunkyButton
              asChild
              size="lg"
              className="min-h-12 [border-radius:18px_26px_20px_24px] px-5 max-lg:hidden"
            >
              <Link href="/notes/importer#ajouter-matiere">
                <Plus aria-hidden /> Ajouter une matière
              </Link>
            </ChunkyButton>
          </>
        }
      />

      {/* The average first (everywhere); the next exam and the shortcuts join it from 1024 px. */}
      <section aria-label="Résumé de tes notes" className="grid gap-4 lg:grid-cols-3">
        <AverageCard dashboard={dashboard} trend={trend} />
        <div className="hidden lg:contents">
          <NextExamCard dashboard={dashboard} readiness={readiness} />
          <NotesLinks
            scenarioCount={scenarios.length}
            weeklyGoalMinutes={weeklyGoalMinutes}
            hasSubjects={dashboard.activeSubjects.length > 0}
          />
        </div>
      </section>

      {dashboard.activeSubjects.length === 0 ? (
        <SubjectsSection data={data} />
      ) : (
        <>
          {/* Phone: one tile per screen. */}
          <div className="lg:hidden">
            <NotesHub data={data} />
          </div>

          {/* Web (D-50): big subject cards side by side, « À réviser en priorité » right under them, then the exams. */}
          <div className="hidden space-y-10 lg:block">
            <SubjectsGridSection data={data} />
            <Priorities
              dashboard={dashboard}
              subjects={snapshot.subjects}
              minutes={minutes}
              dailyGoalMinutes={settings.dailyGoalMinutes}
              spread
            />
            <ExamsTimeline
              exams={dashboard.upcomingExams}
              subjects={dashboard.activeSubjects}
              today={snapshot.today}
              readiness={readiness}
            />
          </div>
        </>
      )}

      <TargetForm target={snapshot.targetAverage} />
      <ConventionNote />
    </div>
  );
}
