import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { planPronoteSync, type PronoteGradeInput, type SchoolSource } from "../domain/pronote";
import { readGrades } from "./pronote-client";

/** The person's own session, or the server's secret-key client in the scheduled sync (D-112). */
export type Db = SupabaseClient;

export type SyncResult = {
  created: number;
  updated: number;
  removed: number;
  skipped: number;
  complete: boolean;
};

/**
 * Applies the grades read from Pronote to the person's subjects and grades (D-110). Every request names `userId`: with
 * the person's own session RLS checks it too; with the server's secret key (scheduled sync, D-112) it is the only
 * filter, so it is never left out. The synchronised rows point to the connection's import, so « Déconnecter et
 * effacer » removes them in one go.
 */
export async function applyPronoteGrades(
  supabase: Db,
  userId: string,
  importId: string,
  read: { grades: PronoteGradeInput[]; complete: boolean },
  source: SchoolSource = "pronote",
): Promise<SyncResult> {
  const [subjects, grades] = await Promise.all([
    supabase.from("subjects").select("id, name, external_id, archived_at").eq("user_id", userId),
    supabase
      .from("grades")
      .select("id, external_id")
      .eq("user_id", userId)
      .like("external_id", `${source}:%`),
  ]);
  if (subjects.error || grades.error) throw new Error("read failed");
  const plan = planPronoteSync({
    subjects: subjects.data.map((s) => ({
      id: String(s.id),
      name: String(s.name),
      externalId: s.external_id ? String(s.external_id) : null,
      archived: s.archived_at !== null,
    })),
    grades: grades.data.map((g) => ({ id: String(g.id), externalId: String(g.external_id) })),
    pronote: read.grades,
    complete: read.complete,
    source,
  });

  for (const l of plan.link) {
    const { error } = await supabase
      .from("subjects")
      .update({ external_id: l.externalId })
      .eq("user_id", userId)
      .eq("id", l.subjectId);
    if (error) throw new Error("link failed");
  }
  if (plan.create.length > 0) {
    const { error } = await supabase.from("subjects").insert(
      plan.create.map((s) => ({
        user_id: userId,
        name: s.name,
        external_id: s.externalId,
        import_id: importId,
      })),
    );
    if (error) throw new Error("create failed");
  }
  const linked = await supabase
    .from("subjects")
    .select("id, external_id")
    .eq("user_id", userId)
    .like("external_id", `${source}:%`);
  if (linked.error) throw new Error("read failed");
  const subjectIds = new Map(linked.data.map((s) => [String(s.external_id), String(s.id)]));

  const known = new Set(grades.data.map((g) => String(g.external_id)));
  const rows = plan.upsert.flatMap((g) => {
    const subjectId = subjectIds.get(g.subjectExternalId);
    if (!subjectId) return [];
    return [
      {
        user_id: userId,
        subject_id: subjectId,
        value: g.value,
        max_value: g.maxValue,
        coefficient: g.coefficient,
        graded_on: g.gradedOn,
        label: g.label,
        kind: "other",
        external_id: g.externalId,
        import_id: importId,
      },
    ];
  });
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await supabase
      .from("grades")
      .upsert(rows.slice(i, i + 200), { onConflict: "user_id,external_id" });
    if (error) throw new Error("upsert failed");
  }
  if (plan.remove.length > 0) {
    const { error } = await supabase.from("grades").delete().eq("user_id", userId).in("id", plan.remove);
    if (error) throw new Error("remove failed");
  }
  const created = rows.filter((r) => !known.has(r.external_id)).length;
  return {
    created,
    updated: rows.length - created,
    removed: plan.remove.length,
    skipped: plan.skipped,
    complete: read.complete,
  };
}

export { readGrades };
