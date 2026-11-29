import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { BackToNotes } from "@/modules/academic/components/back-to-notes";
import { ConventionNote, Priorities } from "@/modules/academic/components/priorities";
import { loadNotesOverview } from "@/modules/academic/server/overview";

export const metadata: Metadata = { title: "À réviser en priorité" };

export default async function PrioritiesPage() {
  const { snapshot, dashboard, minutes, settings } = await loadNotesOverview();
  return (
    <div className="mx-auto max-w-xl space-y-6 [&_section_h2]:sr-only">
      <div>
        <BackToNotes />
        <PageHeader
          title="À réviser en priorité"
          description="Classées selon ta note, le coefficient et la date du prochain examen."
        />
      </div>
      <Priorities
        dashboard={dashboard}
        subjects={snapshot.subjects}
        minutes={minutes}
        dailyGoalMinutes={settings.dailyGoalMinutes}
      />
      <ConventionNote />
    </div>
  );
}
