import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { loadSettings } from "@/modules/profile/server/queries";
import { buildForest, type ForestSession, type Tree } from "../domain/forest";

/** Below the row limit of Supabase, so a long history is never silently cut. */
const PAGE = 500;

const rowSchema = z.object({
  id: z.string(),
  started_at: z.string(),
  ended_at: z.string(),
  paused_seconds: z.number().int().nonnegative(),
  planned_minutes: z.number().int().nullable(),
  subject_id: z.string().nullable(),
});

/** The caller's forest: one tree per finished session long enough, the most recent first. */
export async function getMyForest(): Promise<Tree[]> {
  const { supabase, user } = await requireUser();
  const rows: z.infer<typeof rowSchema>[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("study_sessions")
      .select("id, started_at, ended_at, paused_seconds, planned_minutes, subject_id")
      .eq("user_id", user.id)
      .eq("status", "completed")
      .order("ended_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw new Error("Impossible de charger ta forêt.");
    const page = z.array(rowSchema).parse(data ?? []);
    rows.push(...page);
    if (page.length < PAGE) break;
  }
  const [settings, subjects] = await Promise.all([
    loadSettings(supabase, user.id),
    supabase.from("subjects").select("id, name"),
  ]);
  // The subject name is a detail of a tree: without it the forest still opens.
  const names = new Map(
    z
      .array(z.object({ id: z.string(), name: z.string() }))
      .catch([])
      .parse(subjects.data ?? [])
      .map((s) => [s.id, s.name]),
  );
  const sessions: ForestSession[] = rows.map((r) => ({
    id: r.id,
    endedAt: r.ended_at,
    // Same formula as study_session_seconds(): wall time minus pauses.
    seconds: Math.max(0, (Date.parse(r.ended_at) - Date.parse(r.started_at)) / 1000 - r.paused_seconds),
    plannedMinutes: r.planned_minutes,
    subjectName: r.subject_id ? (names.get(r.subject_id) ?? null) : null,
  }));
  return buildForest(sessions, settings.timezone);
}
