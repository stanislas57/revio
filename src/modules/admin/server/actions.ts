"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { XP_OUTCOMES, xpAdjustSchema, xpOutcomeMessage } from "../domain/xp-adjust";
import { requireAdmin } from "./queries";

const answerSchema = z.object({ outcome: z.enum(XP_OUTCOMES), total: z.number().int() });

/**
 * Corrects a member's XP. Only a founder gets this far (`requireAdmin`), and `admin_adjust_xp()` checks again in
 * the database, writes the ledger line and logs who did it. `requestId` makes a repeated request count once.
 */
export async function adjustUserXp(input: unknown): Promise<ActionResult<{ message: string }>> {
  const parsed = xpAdjustSchema.safeParse(input);
  if (!parsed.success) {
    return fail({ code: "validation", message: parsed.error.issues[0]?.message ?? "Données invalides." });
  }
  const { userId, mode, value, note, requestId } = parsed.data;
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc("admin_adjust_xp", {
    p_user: userId,
    p_mode: mode,
    p_value: value,
    p_note: note,
    p_key: `admin:${requestId}`,
  });
  if (error) return fail(toActionError(error));
  const answer = answerSchema.parse(data);
  const result = xpOutcomeMessage(answer.outcome, answer.total);
  if (!result.ok) return fail({ code: "validation", message: result.message });
  revalidatePath("/admin", "layout");
  return succeed({ message: result.message });
}
