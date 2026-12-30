import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { BackToNotes } from "@/modules/academic/components/back-to-notes";
import { ExamsTimeline } from "@/modules/academic/components/exams-timeline";
import { loadNotesOverview } from "@/modules/academic/server/overview";

export const metadata: Metadata = { title: "Examens à venir" };

export default async function ExamsPage() {
  const { dashboard, snapshot, readiness } = await loadNotesOverview();
  const n = dashboard.upcomingExams.length;
  return (
    <div className="space-y-6 [&_section_h2]:sr-only">
      <div>
        <BackToNotes />
        <PageHeader
          title="Examens à venir"
          description={
            n === 0
              ? "Tes contrôles et examens, avec le temps qu’il reste"
              : `${n} examen${n > 1 ? "s" : ""} à venir`
          }
        />
      </div>
      <ExamsTimeline
        exams={dashboard.upcomingExams}
        subjects={dashboard.activeSubjects}
        today={snapshot.today}
        readiness={readiness}
      />
    </div>
  );
}
