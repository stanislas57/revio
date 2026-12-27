/**
 * What a deletion takes with it (D-91), pure. Scenarios keep their hypotheses as jsonb without a foreign key: when a
 * subject goes, its hypotheses go too, and a scenario left with none is deleted.
 */

type HypothesisLike = { subjectId?: unknown };

export type ScenarioFix =
  | { id: string; action: "keep" }
  | { id: string; action: "delete" }
  | {
      id: string;
      action: "update";
      hypotheses: unknown[];
    };

export function pruneScenario(
  scenario: { id: string; hypotheses: unknown },
  removedSubjectIds: ReadonlySet<string>,
): ScenarioFix {
  const list = Array.isArray(scenario.hypotheses) ? scenario.hypotheses : [];
  const kept = list.filter((h) => {
    const id = (h as HypothesisLike | null)?.subjectId;
    return !(typeof id === "string" && removedSubjectIds.has(id));
  });
  if (kept.length === list.length) return { id: scenario.id, action: "keep" };
  if (kept.length === 0) return { id: scenario.id, action: "delete" };
  return { id: scenario.id, action: "update", hypotheses: kept };
}

export type ImportRow = { id: string; createdAt: string };
export type ImportSummary = {
  id: string;
  createdAt: string;
  /** Subjects the import created: they go, with ALL their grades (also those added by hand since). */
  createdSubjects: { id: string; name: string; grades: number }[];
  /** Grades it added to subjects that existed before: only these go. */
  addedGrades: { subjectName: string; grades: number }[];
};

/** Groups what each import created or added, newest import first. */
export function summarizeImports(
  imports: readonly ImportRow[],
  subjects: readonly { id: string; name: string; importId: string | null }[],
  grades: readonly { subjectId: string; importId: string | null }[],
): ImportSummary[] {
  const names = new Map(subjects.map((s) => [s.id, s.name]));
  return [...imports]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((imp) => {
      const created = subjects.filter((s) => s.importId === imp.id);
      const createdIds = new Set(created.map((s) => s.id));
      const added = new Map<string, number>();
      for (const g of grades) {
        if (g.importId === imp.id && !createdIds.has(g.subjectId)) {
          added.set(g.subjectId, (added.get(g.subjectId) ?? 0) + 1);
        }
      }
      return {
        id: imp.id,
        createdAt: imp.createdAt,
        createdSubjects: created.map((s) => ({
          id: s.id,
          name: s.name,
          grades: grades.filter((g) => g.subjectId === s.id).length,
        })),
        addedGrades: [...added].map(([subjectId, n]) => ({
          subjectName: names.get(subjectId) ?? "Matière",
          grades: n,
        })),
      };
    });
}
