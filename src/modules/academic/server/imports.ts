import "server-only";
import { requireUser } from "@/lib/auth";
import { pruneScenario, summarizeImports, type ImportSummary } from "../domain/deletion";

/** The person's imported reports and what each one created (owner-only RLS). */
export async function listImports(): Promise<ImportSummary[]> {
  const { supabase } = await requireUser();
  const [imports, subjects, grades] = await Promise.all([
    supabase
      .from("grade_imports")
      .select("id, created_at")
      // The Pronote link has its own screen (D-110).
      .eq("source", "document")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.from("subjects").select("id, name, import_id"),
    supabase.from("grades").select("subject_id, import_id"),
  ]);
  if (imports.error || subjects.error || grades.error)
    throw new Error("Impossible de charger tes relevés importés.");
  // An import that created nothing (or whose rows were all deleted by hand) has nothing left to delete.
  return summarizeImports(
    imports.data.map((r) => ({ id: String(r.id), createdAt: String(r.created_at) })),
    subjects.data.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      importId: r.import_id ? String(r.import_id) : null,
    })),
    grades.data.map((r) => ({
      subjectId: String(r.subject_id),
      importId: r.import_id ? String(r.import_id) : null,
    })),
  ).filter((i) => i.createdSubjects.length > 0 || i.addedGrades.length > 0);
}

/**
 * Removes the hypotheses of deleted subjects from the saved scenarios (a scenario left empty is deleted). Best effort:
 * a failure here never undoes the deletion, the scenarios screen already ignores unknown subjects.
 */
type Db = Awaited<ReturnType<typeof requireUser>>["supabase"];

export async function pruneScenarios(supabase: Db, subjectIds: readonly string[]): Promise<void> {
  if (subjectIds.length === 0) return;
  const removed = new Set(subjectIds);
  const { data, error } = await supabase.from("simulation_scenarios").select("id, hypotheses");
  if (error || !data) return;
  for (const row of data) {
    const fix = pruneScenario({ id: String(row.id), hypotheses: row.hypotheses }, removed);
    if (fix.action === "delete") await supabase.from("simulation_scenarios").delete().eq("id", fix.id);
    if (fix.action === "update") {
      await supabase.from("simulation_scenarios").update({ hypotheses: fix.hypotheses }).eq("id", fix.id);
    }
  }
}
