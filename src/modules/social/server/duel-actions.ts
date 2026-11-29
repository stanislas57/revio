"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import { uuidSchema } from "../schemas";
import { USERNAME_REQUIRED, hasUsername } from "./guards";

const ERRORS = {
  P0002: "Ce duel ou cette fiche n'est plus disponible.",
  RV003: "Tu as lancé beaucoup de duels aujourd'hui. Réessaie demain.",
  RV007: "Tu ne peux défier qu'un ami.",
  RV012: "Cet ami ne peut pas lire cette fiche. Choisis-en une de toi ou de lui.",
  RV013: "Il faut une fiche d'au moins 5 cartes avec 4 réponses différentes.",
  RV014: "Un duel est déjà en cours entre vous.",
  "55000": "Ce duel est terminé ou a expiré.",
};

const invalid = <T>() => fail<T>({ code: "validation", message: "Demande invalide." });

/** Challenges a friend on a sheet (a rematch is just a new duel), then opens it. */
export async function createDuel(opponentId: string, sheetId: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(opponentId).success || !uuidSchema.safeParse(sheetId).success) return invalid();
  const { supabase, user } = await requireUser();
  if (!(await hasUsername(supabase, user.id))) return fail({ code: "forbidden", message: USERNAME_REQUIRED });
  const { data, error } = await supabase.rpc("create_duel", { p_opponent: opponentId, p_sheet: sheetId });
  if (error) return fail(toActionError(error, ERRORS));
  redirect(`/social/duels/${z.uuid().parse(data)}`);
}

const answerSchema = z.object({
  position: z.number().int().min(1).max(5),
  choice: z.number().int().min(0).max(3),
});

/** Sends one choice; the database answers whether it was right and keeps the score. */
export async function answerDuel(
  duelId: string,
  position: number,
  choice: number,
): Promise<ActionResult<{ correct: boolean }>> {
  const input = answerSchema.safeParse({ position, choice });
  if (!uuidSchema.safeParse(duelId).success || !input.success) return invalid();
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("answer_duel", {
    p_duel: duelId,
    p_position: input.data.position,
    p_choice: input.data.choice,
  });
  if (error) return fail(toActionError(error, ERRORS));
  return succeed({ correct: data === true });
}

/** Re-reads the page: the next question, or the result. */
export async function reloadDuel(): Promise<void> {
  await requireUser();
  refresh();
}

export async function deleteDuel(duelId: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(duelId).success) return invalid();
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("delete_duel", { p_duel: duelId });
  if (error) return fail(toActionError(error, ERRORS));
  redirect("/social/duels");
}
