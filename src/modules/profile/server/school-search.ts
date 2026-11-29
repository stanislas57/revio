import "server-only";
import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import { requireUser } from "@/lib/auth";
import type { ActionResult } from "@/lib/contracts";
import { schoolSearchSchema, type School } from "../domain/schools";
import { logEducationError } from "./education-log";
import { schoolRowSchema, toSchool } from "./school";

/** Searches the schools of France by words (name, city, postcode, department), 20 at most. */
export async function searchSchools(input: unknown): Promise<ActionResult<School[]>> {
  const { supabase } = await requireUser();
  const parsed = schoolSearchSchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "validation", message: parsed.error.issues[0]?.message ?? "Données invalides." });
  }
  const { data, error } = await supabase.rpc("search_schools", {
    p_query: parsed.data.query,
    p_kind: parsed.data.kind,
    p_limit: 20,
  });
  if (error) {
    logEducationError("search schools", error);
    return fail(toActionError(error));
  }
  const rows = z.array(schoolRowSchema).safeParse(data ?? []);
  if (!rows.success) return fail({ code: "internal", message: "Réponse inattendue. Réessaie." });
  return succeed(rows.data.map(toSchool));
}
