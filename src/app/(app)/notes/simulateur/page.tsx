import type { Metadata } from "next";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { BackToNotes } from "@/modules/academic/components/back-to-notes";
import { ConventionNote } from "@/modules/academic/components/convention-note";
import { RequiredGrade } from "@/modules/academic/components/required-grade";
import { ScenarioCompare } from "@/modules/academic/components/scenario-compare";
import { ScenariosWorkspace } from "@/modules/academic/components/scenarios-workspace";
import { Simulator } from "@/modules/academic/components/simulator";
import { formatAverage1 } from "@/modules/academic/domain/format";
import { loadNotesOverview } from "@/modules/academic/server/overview";
import { deleteScenario, saveScenario } from "@/modules/academic/server/scenario-actions";

export const metadata: Metadata = { title: "Simulateur et scénarios" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function SimulatorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const note = Number(first(raw.note));
  const { snapshot, dashboard, scenarios } = await loadNotesOverview();
  const subjects = dashboard.activeSubjects;
  return (
    <div className="space-y-6">
      <div>
        <BackToNotes />
        <PageHeader
          title="Simulateur & scénarios"
          description={
            dashboard.overall === null
              ? "Mes notes"
              : `Mes notes · moyenne actuelle ${formatAverage1(dashboard.overall)}`
          }
        />
      </div>
      {subjects.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="Il faut au moins une matière"
          description="Le simulateur calcule avec tes matières et tes notes."
        >
          <Button asChild className="min-h-11">
            <Link href="/notes/importer#ajouter-matiere">Ajouter ma première matière</Link>
          </Button>
        </EmptyState>
      ) : (
        <>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="space-y-4">
              <Simulator
                subjects={subjects}
                onSave={saveScenario}
                initialSubjectId={first(raw.matiere)}
                initialValue={Number.isFinite(note) && first(raw.note) !== undefined ? note : undefined}
              />
              <details className="[border-radius:28px_22px_30px_24px/24px_30px_22px_28px] border bg-card px-5 py-3">
                <summary className="min-h-11 cursor-pointer content-center text-sm font-bold">
                  Quelle note me faut-il pour atteindre un objectif ?
                </summary>
                <div className="pt-3">
                  <RequiredGrade subjects={subjects} defaultTarget={snapshot.targetAverage} />
                </div>
              </details>
            </div>
            <ScenariosWorkspace
              subjects={subjects}
              saved={scenarios}
              onSave={saveScenario}
              onDelete={deleteScenario}
              overallTarget={snapshot.targetAverage}
            />
          </div>
          <ScenarioCompare subjects={subjects} saved={scenarios} />
        </>
      )}
      <ConventionNote />
    </div>
  );
}
