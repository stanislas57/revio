import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { BUILDING_IDS, type BuildingId } from "../domain/catalog";

const purchaseSchema = z.object({
  building_id: z.enum(BUILDING_IDS),
  cost: z.number().int(),
  created_at: z.string(),
});

/** The village bonus of the signed-in person, in percent (0 to 25), decided by the database. */
export async function getMyVillageBonusPct(): Promise<number> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("village_my_bonus_pct");
  if (error) return 0; // the bonus is an extra: the screen still works without it
  const parsed = z.number().int().min(0).max(25).safeParse(data);
  return parsed.success ? parsed.data : 0;
}

export type MyVillage = {
  /** XP that can be spent (earned minus spent). */
  balance: number;
  /** Buildings already built, oldest first. */
  built: { id: BuildingId; cost: number; builtAt: string }[];
};

/** The village of the signed-in person: the balance and what is built. Owner only (RLS and the function). */
export async function getMyVillage(): Promise<MyVillage> {
  const { supabase, user } = await requireUser();
  const [balance, purchases] = await Promise.all([
    supabase.rpc("village_balance"),
    supabase
      .from("village_purchases")
      .select("building_id, cost, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
  ]);
  if (balance.error) throw new Error("village: balance unavailable");
  if (purchases.error) throw new Error("village: purchases unavailable");
  return {
    balance: z.number().int().parse(balance.data),
    built: z
      .array(purchaseSchema)
      .parse(purchases.data)
      .map((p) => ({ id: p.building_id, cost: p.cost, builtAt: p.created_at })),
  };
}

/**
 * The island, or null when it cannot be read (for instance the database is not up to date): the profile and the island
 * page then say so kindly instead of failing as a whole.
 */
export async function getMyVillageOrNull(): Promise<MyVillage | null> {
  try {
    return await getMyVillage();
  } catch {
    return null;
  }
}
