"use server";

import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import { SPECIES_IDS } from "../domain/catalog";
import { parseBuyOutcome, type BuyOutcome } from "../domain/buy-outcome";

// The XP is never written by the client: this action only calls `forest_buy`, which decides the price, checks the
// balance and the room, and writes the tree in one atomic step (D-69).

const plantSchema = z.object({
  species: z.enum(SPECIES_IDS),
  // One key per click intent, made by the page: the same key can never be paid twice.
  key: z.string().regex(/^purchase:[0-9a-fA-F-]{36}$/),
});

export async function plantTree(input: unknown): Promise<ActionResult<BuyOutcome>> {
  const parsed = plantSchema.safeParse(input);
  if (!parsed.success) return fail({ code: "validation", message: "Achat invalide." });
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("forest_buy", {
    p_species: parsed.data.species,
    p_key: parsed.data.key,
  });
  if (error) return fail(toActionError(error, {}));
  const outcome = parseBuyOutcome(data);
  if (!outcome) return fail({ code: "internal", message: "Réponse inattendue du serveur." });
  return succeed(outcome);
}
