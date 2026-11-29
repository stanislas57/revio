"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import type { ReportReason } from "../contracts";
import { createSheetSchema, type CreateSheetInput, type ReviewOutcome } from "../domain/sheets";
import { reportReasonSchema, uuidSchema } from "../schemas";
import { USERNAME_REQUIRED, hasUsername } from "./guards";

const ERRORS = {
  P0002: "Cette fiche n'est plus disponible.",
  RV002: "Les liens ne sont pas autorisés dans une fiche.",
  RV003: "Tu as créé beaucoup de fiches aujourd'hui. Réessaie demain.",
  RV011: "C'est allé très vite : prends le temps de lire les cartes, puis termine.",
  "55000": "Recommence la révision depuis le début.",
};

const invalid = <T>() => fail<T>({ code: "validation", message: "Demande invalide." });

/** Creates the sheet, shares it with friends and publishes it in the feed, then opens it. */
export async function createSheet(input: CreateSheetInput): Promise<ActionResult<null>> {
  const parsed = createSheetSchema.safeParse(input);
  if (!parsed.success)
    return fail({ code: "validation", message: parsed.error.issues[0]?.message ?? "Fiche invalide." });
  const { supabase, user } = await requireUser();
  if (!(await hasUsername(supabase, user.id))) return fail({ code: "forbidden", message: USERNAME_REQUIRED });
  const { data, error } = await supabase.rpc("create_study_sheet", {
    p_title: parsed.data.title,
    p_subject_label: parsed.data.subjectLabel,
    p_cards: parsed.data.cards,
  });
  if (error) return fail(toActionError(error, ERRORS));
  redirect(`/social/fiches/${z.uuid().parse(data)}`);
}

export async function deleteSheet(id: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(id).success) return invalid();
  const { supabase, user } = await requireUser();
  // RLS: only the author. Its cards, feed post, reactions and comments go with it.
  const { data, error } = await supabase
    .from("study_sheets")
    .delete()
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("id");
  if (error) return fail(toActionError(error));
  if (!data?.length) return fail({ code: "not_found", message: ERRORS.P0002 });
  redirect("/social/fiches");
}

export async function reportSheet(id: string, reason: ReportReason): Promise<ActionResult<null>> {
  const why = reportReasonSchema.safeParse(reason);
  if (!uuidSchema.safeParse(id).success || !why.success) return invalid();
  const { supabase } = await requireUser();
  const { error } = await supabase.from("sheet_reports").insert({ sheet_id: id, reason: why.data });
  if (error && error.code !== "23505")
    return fail(toActionError(error, { "42501": "Cette fiche ne peut pas être signalée." }));
  redirect("/social/fiches");
}

export async function startSheetReview(id: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(id).success) return invalid();
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("start_sheet_review", { p_sheet: id });
  if (error) return fail(toActionError(error, ERRORS));
  return succeed(null);
}

const resultSchema = z.object({
  xp: z.number().int(),
  outcome: z.enum(["rewarded", "own", "short_sheet", "already", "daily_cap"]),
});

/** The database decides the XP: the app sends only which sheet was gone through. */
export async function completeSheetReview(
  id: string,
): Promise<ActionResult<{ xp: number; outcome: ReviewOutcome }>> {
  if (!uuidSchema.safeParse(id).success) return invalid();
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("complete_sheet_review", { p_sheet: id });
  if (error) return fail(toActionError(error, ERRORS));
  const result = resultSchema.safeParse(data);
  if (!result.success) return fail({ code: "internal", message: "Réponse inattendue." });
  refresh();
  return succeed(result.data);
}
