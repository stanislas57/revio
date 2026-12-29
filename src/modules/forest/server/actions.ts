"use server";

import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import { SCENE_WIDTH } from "../domain/scene";

// Where the owner dragged a tree (D-116). The row is the owner's own (RLS): the session must be theirs. Nothing here
// touches XP.

const moveSchema = z.object({
  sessionId: z.uuid(),
  x: z.number().finite().min(0).max(SCENE_WIDTH),
  y: z.number().finite().min(0).max(100_000),
});

const MESSAGES = { "42501": "Cet arbre n'est pas dans ta forêt.", "23503": "Cet arbre n'existe plus." };

/** Keeps the place chosen for one tree. */
export async function moveTree(input: unknown): Promise<ActionResult<null>> {
  const parsed = moveSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "validation", message: "Place invalide." });
  const { supabase, user } = await requireUser();
  const { sessionId, x, y } = parsed.data;
  const { error } = await supabase
    .from("forest_spots")
    .upsert(
      { session_id: sessionId, user_id: user.id, x, y, updated_at: new Date().toISOString() },
      { onConflict: "session_id" },
    );
  if (error) return fail(toActionError(error, MESSAGES));
  return succeed(null);
}

/** Puts one tree back at its automatic place. */
export async function resetTree(sessionId: unknown): Promise<ActionResult<null>> {
  const id = z.uuid().safeParse(sessionId);
  if (!id.success) return fail({ code: "validation", message: "Arbre invalide." });
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("forest_spots")
    .delete()
    .eq("session_id", id.data)
    .eq("user_id", user.id);
  if (error) return fail(toActionError(error, MESSAGES));
  return succeed(null);
}
