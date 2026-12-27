"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import { requireUser } from "@/lib/auth";
import type { ActionResult } from "@/lib/contracts";
import {
  MAX_GRADES_PER_SUBJECT,
  MAX_SUBJECTS,
  parseAcademicText,
  type ParsedDocument,
} from "../domain/document-parser";
import { MAX_TEXT_CHARS } from "../domain/document-text";
import { pruneScenarios } from "./imports";

const textSchema = z
  .string()
  .trim()
  .min(1, { error: "Choisis un fichier ou colle du texte." })
  .max(MAX_TEXT_CHARS, { error: "Ce texte est trop long." });

/**
 * Reads the text of a document (extracted in the browser, or pasted) and returns a PROPOSAL of subjects,
 * coefficients and grades. Nothing is saved and the file itself never reaches the server.
 */
export async function analyzeDocument(text: string): Promise<ActionResult<ParsedDocument>> {
  await requireUser();
  const parsed = textSchema.safeParse(text);
  if (!parsed.success) {
    return fail({ code: "validation", message: parsed.error.issues[0]?.message ?? "Texte invalide." });
  }
  return succeed(parseAcademicText(parsed.data));
}

const importSchema = z.object({
  subjects: z
    .array(
      z.object({
        name: z.string().trim().min(1, { error: "Nom obligatoire." }).max(80),
        coefficient: z.number().min(0).max(100),
        semester: z
          .string()
          .trim()
          .max(40)
          .nullish()
          .transform((v) => v || null),
        grades: z
          .array(
            z
              .object({
                value: z.number().min(0),
                maxValue: z.number().positive().max(1000),
              })
              .refine((g) => g.value <= g.maxValue, { error: "La note dépasse le barème." }),
          )
          .max(MAX_GRADES_PER_SUBJECT),
      }),
    )
    .min(1, { error: "Rien à importer." })
    .max(MAX_SUBJECTS),
});
export type ImportInput = z.input<typeof importSchema>;

/**
 * Saves what the user confirmed. A subject whose name the user already has is not duplicated: its grades
 * are added to the existing one (its coefficient is left as it is).
 */
export async function importSubjects(
  input: ImportInput,
): Promise<ActionResult<{ subjects: number; grades: number }>> {
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "validation", message: parsed.error.issues[0]?.message ?? "Données invalides." });
  }
  const { supabase } = await requireUser();
  const existing = await supabase.from("subjects").select("id, name");
  if (existing.error) return fail(toActionError(existing.error));
  // The batch (D-91): everything this import creates points to it, so the whole report can be deleted in one go.
  const batch = await supabase.from("grade_imports").insert({}).select("id").single();
  if (batch.error) return fail(toActionError(batch.error));
  const importId = String(batch.data.id);
  const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const ids = new Map<string, string>(existing.data.map((s) => [fold(String(s.name)), String(s.id)]));

  const toCreate = parsed.data.subjects.filter((s, i, all) => {
    const key = fold(s.name);
    return !ids.has(key) && all.findIndex((o) => fold(o.name) === key) === i;
  });
  if (toCreate.length > 0) {
    const created = await supabase
      .from("subjects")
      .insert(
        toCreate.map((s) => ({
          name: s.name,
          coefficient: s.coefficient,
          semester: s.semester,
          import_id: importId,
        })),
      )
      .select("id, name");
    if (created.error) return fail(toActionError(created.error));
    for (const row of created.data) ids.set(fold(String(row.name)), String(row.id));
  }

  const gradeRows = parsed.data.subjects.flatMap((s) => {
    const subjectId = ids.get(fold(s.name));
    if (!subjectId) return [];
    return s.grades.map((g) => ({
      subject_id: subjectId,
      label: "Importé d'un document",
      value: g.value,
      max_value: g.maxValue,
      coefficient: 1,
      kind: "other",
      import_id: importId,
    }));
  });
  if (gradeRows.length > 0) {
    const { error } = await supabase.from("grades").insert(gradeRows);
    if (error) {
      return fail({
        code: "internal",
        message: "Les matières sont créées mais certaines notes n'ont pas pu l'être. Vérifie ta liste.",
      });
    }
  }
  refresh();
  return succeed({ subjects: toCreate.length, grades: gradeRows.length });
}

/**
 * Deletes an imported report (D-91): the subjects it created with all their grades, and the grades it added to older
 * subjects (database cascade). Older subjects and their other grades stay. The UI confirms and leaves 6 s to undo.
 */
export async function deleteImport(id: string): Promise<ActionResult<{ id: string }>> {
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return fail({ code: "validation", message: "Relevé inconnu." });
  const { supabase } = await requireUser();
  const created = await supabase.from("subjects").select("id").eq("import_id", parsed.data);
  if (created.error) return fail(toActionError(created.error));
  const { data, error } = await supabase.from("grade_imports").delete().eq("id", parsed.data).select("id");
  if (error) return fail(toActionError(error));
  if (!data || data.length === 0) return fail({ code: "not_found", message: "Ce relevé n'existe plus." });
  await pruneScenarios(
    supabase,
    created.data.map((r) => String(r.id)),
  );
  refresh();
  return succeed({ id: parsed.data });
}
