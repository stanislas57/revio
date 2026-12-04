import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ChunkyButton } from "@/components/revio/chunky-button";
import { Button } from "@/components/ui/button";
import { NotesHub } from "@/modules/academic/components/notes-hub";
import { AverageCard } from "@/modules/academic/components/notes-hero";
import { NotesActions } from "@/modules/academic/components/notes-actions";
import { ConventionNote } from "@/modules/academic/components/convention-note";
import { SubjectsSection } from "@/modules/academic/components/subjects-section";
import { TargetForm } from "@/modules/academic/components/target-form";
import { formatShortDate } from "@/modules/academic/domain/dates";
import { loadNotesOverview } from "@/modules/academic/server/overview";
import { STUDY_LEVEL_LABELS } from "@/modules/profile/domain/education";

export const metadata: Metadata = { title: "Mes notes" };

export default async function NotesPage() {
  const data = await loadNotesOverview();
  const { snapshot, dashboard, education, trend } = data;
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

  // One layout on every screen (D-73): the phone's « Mes notes » (the average, the big button, two tiles).
  return (
    <div className="space-y-6">
      <PageHeader
        title="Mes notes"
        description={eyebrow}
        actions={
          <>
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
          </>
        }
      />

      <section aria-label="Résumé de tes notes">
        <AverageCard dashboard={dashboard} trend={trend} />
      </section>
      <NotesActions hasSubjects={dashboard.activeSubjects.length > 0} />

      {dashboard.activeSubjects.length === 0 ? <SubjectsSection data={data} /> : <NotesHub data={data} />}

      <details className="group [border-radius:26px_22px_28px_24px/22px_28px_24px_26px] border-[1.5px] border-revio-lilac-line">
        <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 font-heading text-sm font-bold">
          Mon objectif de moyenne
        </summary>
        <div className="px-4 pb-4">
          <TargetForm target={snapshot.targetAverage} />
        </div>
      </details>
      <ConventionNote />
    </div>
  );
}
