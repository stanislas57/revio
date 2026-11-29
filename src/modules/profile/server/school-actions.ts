"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import { requireUser } from "@/lib/auth";
import type { ActionResult } from "@/lib/contracts";
import { mySchoolSchema, type MySchoolInput } from "../domain/schools";
import { logEducationError } from "./education-log";

function firstIssue(error: z.ZodError) {
  return fail<never>({ code: "validation", message: error.issues[0]?.message ?? "Données invalides." });
}

/** Saves (or clears, with `null`) the caller's school and marks the first-run card as done. */
export async function saveMySchool(input: MySchoolInput): Promise<ActionResult<null>> {
  const parsed = mySchoolSchema.safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("user_education").upsert(
    {
      user_id: user.id,
      school_id: parsed.data.schoolId,
      custom_school_name: parsed.data.customSchoolName,
      onboarding_done: true,
    },
    { onConflict: "user_id" },
  );
  if (error) {
    logEducationError("save school", error);
    return fail(toActionError(error, { "23503": "École inconnue." }));
  }
  refresh();
  return succeed(null);
}

/** "Plus tard": the first-run card is not shown again. The school stays as it is. */
export async function skipOnboarding(): Promise<ActionResult<null>> {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("user_education")
    .upsert({ user_id: user.id, onboarding_done: true }, { onConflict: "user_id" });
  if (error) {
    logEducationError("skip onboarding", error);
    return fail(toActionError(error));
  }
  refresh();
  return succeed(null);
}
