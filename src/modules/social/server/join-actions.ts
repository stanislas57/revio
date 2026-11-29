"use server";

import { redirect } from "next/navigation";
import { fail, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import { uuidSchema } from "../schemas";

/**
 * Starts the caller's own session next to a friend's one, then opens Focus. The database decides whether it can be
 * joined; the answer is the same whether the session ended, is private or its owner refuses.
 */
export async function joinSession(sessionId: string): Promise<ActionResult<null>> {
  const id = uuidSchema.safeParse(sessionId);
  if (!id.success) return fail({ code: "validation", message: "Séance invalide." });
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("join_study_session", { p_session_id: id.data });
  if (error)
    return fail(
      toActionError(error, {
        P0002: "Cette séance ne peut plus être rejointe.",
        "23505": "Tu as déjà une séance en cours.",
      }),
    );
  redirect("/focus");
}
