import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import type { NotesOverview } from "../server/overview";
import { SubjectCardList } from "./subjects-grid";
import { SubjectsTable } from "./subjects-table";
import { TemplateImport } from "./template-import";

/** « Matières et notes »: the table, the way to add the first subject, and the archived subjects. */
export function SubjectsSection({ data, framed = true }: { data: NotesOverview; framed?: boolean }) {
  const { snapshot, dashboard, toWork } = data;
  const archived = snapshot.subjects.filter((s) => s.archived);
  const content =
    dashboard.activeSubjects.length === 0 ? (
      <div className="space-y-4">
        <EmptyState
          icon={GraduationCap}
          title="Aucune matière pour l'instant"
          description="Ajoute ta première matière, ou pars d'un exemple. Tes notes restent privées."
        >
          <Button asChild className="min-h-11">
            <Link href="/notes/importer#ajouter-matiere">Ajouter ma première matière</Link>
          </Button>
        </EmptyState>
        {snapshot.subjects.length === 0 && <TemplateImport />}
      </div>
    ) : (
      <SubjectCardList
        subjects={dashboard.activeSubjects}
        overallTarget={snapshot.targetAverage}
        toWork={toWork}
      />
    );
  return (
    <section
      aria-labelledby="matieres"
      className={
        framed
          ? "flex min-w-0 flex-col gap-3 [border-radius:40px_32px_44px_36px/36px_44px_32px_40px] border bg-card p-5"
          : "flex min-w-0 flex-col gap-3"
      }
    >
      <div className="flex items-baseline justify-between">
        <h2 id="matieres" className="font-heading text-[22px] font-bold">
          Matières et notes
        </h2>
        <span className="text-[13px] text-revio-text-readable">
          {dashboard.activeSubjects.length} matière{dashboard.activeSubjects.length > 1 ? "s" : ""}
        </span>
      </div>
      {content}
      {archived.length > 0 && (
        <details className="space-y-3">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-medium">
            Matières archivées ({archived.length})
          </summary>
          <SubjectsTable subjects={archived} overallTarget={snapshot.targetAverage} toWork={null} />
        </details>
      )}
    </section>
  );
}
