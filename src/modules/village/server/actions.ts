"use server";

import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import { BUILDING_IDS } from "../domain/catalog";
import { parseBuyOutcome, type BuyOutcome } from "../domain/buy-outcome";

// The XP is never written by the client: this action only calls `village_buy`, which decides the price, checks the
// balance and writes the purchase in one atomic step (D-65).

const buySchema = z.object({
  buildingId: z.enum(BUILDING_IDS),
  // One key per click intent, made by the page: the same key can never be paid twice.
  key: z.string().regex(/^purchase:[0-9a-fA-F-]{36}$/),
});

export async function buyBuilding(input: unknown): Promise<ActionResult<BuyOutcome>> {
  const parsed = buySchema.safeParse(input);
  if (!parsed.success) return fail({ code: "validation", message: "Achat invalide." });
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("village_buy", {
    p_building: parsed.data.buildingId,
    p_key: parsed.data.key,
  });
  if (error) return fail(toActionError(error, {}));
  const outcome = parseBuyOutcome(data);
  if (!outcome) return fail({ code: "internal", message: "Réponse inattendue du serveur." });
  return succeed(outcome);
}
