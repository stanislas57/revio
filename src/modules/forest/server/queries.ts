import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { SPECIES_IDS, type SpeciesId } from "../domain/catalog";

const treeSchema = z.object({
  id: z.string(),
  species: z.enum(SPECIES_IDS),
  cost: z.number().int(),
  created_at: z.string(),
});

/** The forest bonus of the signed-in person, in percent (0 to 25), decided by the database. */
export async function getMyForestBonusPct(): Promise<number> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("forest_my_bonus_pct");
  if (error) return 0; // the bonus is an extra: the screen still works without it
  const parsed = z.number().int().min(0).max(25).safeParse(data);
  return parsed.success ? parsed.data : 0;
}

export type MyForest = {
  /** XP that can be spent (earned minus planted). */
  balance: number;
  /** Trees planted, oldest first. */
  trees: { id: string; species: SpeciesId; cost: number; plantedAt: string }[];
};

/** The forest of the signed-in person: the balance and the trees. Owner only (RLS and the function). */
export async function getMyForest(): Promise<MyForest> {
  const { supabase, user } = await requireUser();
  const [balance, trees] = await Promise.all([
    supabase.rpc("forest_balance"),
    supabase
      .from("forest_trees")
      .select("id, species, cost, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
  ]);
  if (balance.error) throw new Error("forest: balance unavailable");
  if (trees.error) throw new Error("forest: trees unavailable");
  return {
    balance: z.number().int().parse(balance.data),
    trees: z
      .array(treeSchema)
      .parse(trees.data)
      .map((t) => ({ id: t.id, species: t.species, cost: t.cost, plantedAt: t.created_at })),
  };
}

/**
 * The forest, or null when it cannot be read (for instance the database is not up to date): the profile and the forest
 * page then say so kindly instead of failing as a whole.
 */
export async function getMyForestOrNull(): Promise<MyForest | null> {
  try {
    return await getMyForest();
  } catch {
    return null;
  }
}
