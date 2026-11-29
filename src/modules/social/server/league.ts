import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import type { League } from "../contracts";
import { timeLeft, weekEnd } from "../domain/leaderboard";
import { leagueTier, placesGained, weekEndLabel } from "../domain/league";
import { leagueRowSchema } from "../schemas";
import { toLeaderboardEntry } from "./mappers";

/** The week's ranking between friends with the caller's tier. Someone who left the board gets no entries. */
export async function getLeague(): Promise<League> {
  const { supabase, user } = await requireUser();
  const { data: settings } = await supabase
    .from("user_settings")
    .select("show_in_leaderboard, timezone")
    .eq("user_id", user.id)
    .maybeSingle();
  const timeZone = z.object({ timezone: z.string() }).safeParse(settings).data?.timezone ?? "Europe/Paris";
  const now = new Date();
  const ends = weekEndLabel(timeLeft(now, weekEnd(now, timeZone)).totalMs);
  if (settings?.show_in_leaderboard === false) {
    return { participation: "out", tier: null, ends, entries: [] };
  }
  const { data, error } = await supabase.rpc("weekly_league");
  if (error) throw new Error("Impossible de charger la ligue.");
  const rows = leagueRowSchema.array().parse(data ?? []);
  const me = rows.find((r) => r.is_me);
  return {
    participation: "in",
    tier: leagueTier(me?.previous_xp ?? 0),
    ends,
    entries: rows.map((r) => ({
      ...toLeaderboardEntry(r),
      gained: placesGained({ rank: r.rank, previousRank: r.previous_rank, previousXp: r.previous_xp }),
    })),
  };
}
