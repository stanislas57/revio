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
              <details className="group rounded-[28px] border-2 border-revio-lilac-line bg-card px-5 py-3 shadow-sm transition-shadow open:shadow-[0_18px_40px_-26px_rgb(123_47_247/0.6)] dark:border-white/10">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 font-heading text-sm font-bold [&::-webkit-details-marker]:hidden">
                  <span
                    aria-hidden
                    className="grid size-9 place-items-center rounded-xl bg-[#e3eeff] text-lg"
                  >
                    🧮
                  </span>
                  <span className="flex-1">Quelle note me faut-il pour atteindre un objectif ?</span>
                  <span
                    aria-hidden
                    className="grid size-8 place-items-center rounded-full bg-revio-primary-light text-xl leading-none text-revio-primary-hover transition-transform duration-300 group-open:rotate-45 group-open:bg-revio-lime group-open:text-revio-midnight motion-reduce:transition-none"
                  >
                    +
                  </span>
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
