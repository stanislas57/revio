import type { Metadata } from "next";
import Link from "next/link";
import { GitBranch } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { BackToNotes } from "@/modules/academic/components/back-to-notes";
import { ConventionNote } from "@/modules/academic/components/convention-note";
import { ScenarioCompare } from "@/modules/academic/components/scenario-compare";
import { ScenariosWorkspace } from "@/modules/academic/components/scenarios-workspace";
import { loadNotesOverview } from "@/modules/academic/server/overview";
import { deleteScenario, saveScenario } from "@/modules/academic/server/scenario-actions";

export const metadata: Metadata = { title: "Scénarios" };

export default async function ScenariosPage() {
  const { snapshot, dashboard, scenarios } = await loadNotesOverview();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <BackToNotes />
        <PageHeader title="Scénarios" description="Ta moyenne selon tes hypothèses" />
      </div>
      {dashboard.activeSubjects.length === 0 ? (
        <EmptyState
          icon={GitBranch}
          title="Il faut au moins une matière"
          description="Les scénarios calculent avec tes matières et tes notes."
        >
          <Button asChild className="min-h-11">
            <Link href="/notes/importer#ajouter-matiere">Ajouter ma première matière</Link>
          </Button>
        </EmptyState>
      ) : (
        <>
          <ScenariosWorkspace
            subjects={dashboard.activeSubjects}
            saved={scenarios}
            onSave={saveScenario}
            onDelete={deleteScenario}
            overallTarget={snapshot.targetAverage}
          />
          <ScenarioCompare subjects={dashboard.activeSubjects} saved={scenarios} />
        </>
      )}
      <ConventionNote />
    </div>
  );
}
