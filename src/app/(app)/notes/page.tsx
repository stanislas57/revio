import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ChunkyButton } from "@/components/revio/chunky-button";
import { Button } from "@/components/ui/button";
import { FirstVisit } from "@/modules/academic/components/first-visit";
import { NotesHub } from "@/modules/academic/components/notes-hub";
import { NotesBanner } from "@/modules/academic/components/notes-banner";
import { NotesActions } from "@/modules/academic/components/notes-actions";
import { ConventionNote } from "@/modules/academic/components/convention-note";
import { SubjectTiles } from "@/modules/academic/components/subject-tiles";
import { TargetForm } from "@/modules/academic/components/target-form";
import { WhatIfCard } from "@/modules/academic/components/what-if-card";
import { formatShortDate } from "@/modules/academic/domain/dates";
import { progressSinceSeptember } from "@/modules/academic/domain/notes-play";
import { loadNotesOverview } from "@/modules/academic/server/overview";
import { STUDY_LEVEL_LABELS } from "@/modules/profile/domain/education";

export const metadata: Metadata = { title: "Mes notes" };

export default async function NotesPage() {
  const data = await loadNotesOverview();
  const { snapshot, dashboard, education, toWork } = data;
  const subjects = dashboard.activeSubjects;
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

  // Variant B (D-90), one layout on every screen: the average and its goal, the subjects with the grade to aim for,
  // « Et si j'avais… », then the other tools. With no subject yet: the first visit, in three steps.
  return (
    <div className="space-y-6">
      <PageHeader title="Mes notes" description={eyebrow} />

      {subjects.length === 0 ? (
        <FirstVisit target={snapshot.targetAverage} />
      ) : (
        <>
          <NotesBanner dashboard={dashboard} progress={progressSinceSeptember(subjects, snapshot.today)} />
          <SubjectTiles subjects={subjects} target={snapshot.targetAverage} />
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <WhatIfCard subjects={subjects} initialId={toWork} />
            <div className="space-y-4">
              <NotesHub data={data} />
              <NotesActions />
            </div>
          </div>
        </>
      )}

      {/* The phone mockup keeps the header to the title (D-94): adding a report or a subject comes after. */}
      <nav aria-label="Ajouter des notes" className="flex flex-wrap gap-2.5">
        <ChunkyButton asChild size="lg" className="min-h-12 [border-radius:18px_26px_20px_24px] px-5">
          <Link href="/notes/importer#importer">
            <Upload aria-hidden /> Importer un relevé
          </Link>
        </ChunkyButton>
        <Button
          asChild
          variant="outline"
          className="min-h-12 [border-radius:26px_18px_24px_20px] border-2 border-primary px-[18px] text-brand-text"
        >
          <Link href="/notes/importer#ajouter-matiere">
            <Plus aria-hidden /> Ajouter une matière
          </Link>
        </Button>
      </nav>
      {subjects.length > 0 && (
        <details className="group [border-radius:26px_22px_28px_24px/22px_28px_24px_26px] border-[1.5px] border-revio-lilac-line">
          <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 font-heading text-sm font-bold">
            Mon objectif de moyenne
          </summary>
          <div className="px-4 pb-4">
            <TargetForm target={snapshot.targetAverage} />
          </div>
        </details>
      )}
      <ConventionNote />
    </div>
  );
}
