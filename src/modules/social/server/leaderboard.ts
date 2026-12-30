import "server-only";
import { requireUser } from "@/lib/auth";
import type { LeaderboardEntry } from "@/modules/gamification/contracts";
import { z } from "zod";
import type { PublicUser } from "@/lib/contracts";
import { userLabel } from "../domain/names";
import { rankByTime, timeRankingSince, type TimeRankingEntry } from "../domain/time-ranking";
import { leaderboardRowSchema } from "../schemas";

const timePostRowSchema = z.object({ user_id: z.string(), duration_minutes: z.number().nullable() });
import { toLeaderboardEntry } from "./mappers";

export type WeeklyLeaderboard = { participation: "in" | "out"; entries: LeaderboardEntry[] };

/**
 * Weekly XP of the caller and their accepted friends. Ranks come from the database function
 * `weekly_leaderboard()` (security definer, XP only). Someone who left the board gets no entries.
 */
export async function getWeeklyLeaderboard(): Promise<WeeklyLeaderboard> {
  const { supabase, user } = await requireUser();
  const { data: settings } = await supabase
    .from("user_settings")
    .select("show_in_leaderboard")
    .eq("user_id", user.id)
    .maybeSingle();
  if (settings?.show_in_leaderboard === false) return { participation: "out", entries: [] };

  const { data, error } = await supabase.rpc("weekly_leaderboard");
  if (error) throw new Error("Impossible de charger le classement.");
  return {
    participation: "in",
    entries: leaderboardRowSchema
      .array()
      .parse(data ?? [])
      .map(toLeaderboardEntry),
  };
}

export type WeeklyTimeRanking = TimeRankingEntry<PublicUser & { name: string }>[];

/**
 * « Classement de la semaine au temps » (D-129): the minutes of the sessions shared over the last 7 days, by the
 * caller and their friends (RLS on `posts`: only the caller's and their friends' posts can be read). Only the people
 * of the weekly ranking take part (`weekly_leaderboard()` already leaves out those who opted out). Null when the
 * caller left the ranking.
 */
export async function getWeeklyTimeRanking(): Promise<WeeklyTimeRanking | null> {
  const { supabase, user } = await requireUser();
  const board = await getWeeklyLeaderboard();
  if (board.participation === "out") return null;
  const { data, error } = await supabase
    .from("posts")
    .select("user_id, duration_minutes")
    .eq("type", "study_session_completed")
    .gt("created_at", timeRankingSince(new Date()));
  if (error) throw new Error("Impossible de charger le classement au temps.");
  const rows = timePostRowSchema
    .array()
    .parse(data ?? [])
    .map((r) => ({ userId: r.user_id, minutes: r.duration_minutes ?? 0 }));
  const participants = board.entries.map((e) => ({ ...e.user, name: userLabel(e.user) }));
  return rankByTime(rows, participants, user.id);
}
