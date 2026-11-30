import "server-only";
import { z } from "zod";
import type { requireUser } from "@/lib/auth";
import type { UpcomingExam } from "../domain/dashboard";
import { todayIso } from "../domain/dates";
import { examReadiness, type ExamReadiness } from "../domain/exam-readiness";

type Client = Awaited<ReturnType<typeof requireUser>>["supabase"];

const sessionRow = z.object({
  subject_id: z.string(),
  ended_at: z.string(),
  result: z.object({ duration_minutes: z.number() }).nullable(),
});

/**
 * « Prêt à X % » of the coming exams, computed on the server from the person's OWN finished sessions. The filter on
 * `user_id` is required: row level security also lets one read the sessions friends share. A failed read gives no
 * percentage rather than a wrong one (and never breaks the page).
 */
export async function loadExamReadiness(
  supabase: Client,
  userId: string,
  exams: readonly UpcomingExam[],
  weeklyMinutes: ReadonlyMap<string, number>,
  timeZone: string,
): Promise<Map<string, ExamReadiness>> {
  const linked = exams.filter((e) => e.subjectId !== null);
  if (linked.length === 0) return new Map();
  const since = linked.map((e) => e.createdAt).sort((a, b) => Date.parse(a) - Date.parse(b))[0]!;
  const { data, error } = await supabase
    .from("study_sessions")
    .select("subject_id, ended_at, result")
    .eq("user_id", userId)
    .eq("status", "completed")
    .in("subject_id", [...new Set(linked.map((e) => e.subjectId!))])
    .gte("ended_at", since)
    .order("ended_at", { ascending: false })
    .limit(1000);
  if (error) return new Map();
  const rows = z.array(sessionRow).safeParse(data ?? []);
  if (!rows.success) return new Map();
  return examReadiness(
    linked.map((e) => ({ ...e, createdOn: todayIso(timeZone, new Date(e.createdAt)) })),
    weeklyMinutes,
    rows.data.map((r) => ({
      subjectId: r.subject_id,
      endedAt: r.ended_at,
      minutes: r.result?.duration_minutes ?? 0,
    })),
  );
}
