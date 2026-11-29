import "server-only";
import { requireUser } from "@/lib/auth";
import { loadSettings } from "@/modules/profile/server/queries";
import { loadMyEducation } from "@/modules/profile/server/school";
import { allocateStudyTime } from "../domain/time-allocation";
import { buildDashboard } from "../domain/dashboard";
import { subjectToWork } from "../domain/focus-subject";
import { overallTrend } from "../domain/overview";
import { getAcademicSnapshot } from "./queries";
import { listScenarios } from "./scenarios";

/** Everything the « Mes notes » screens (the page and its mobile sub-pages) share: one parallel load. */
export async function loadNotesOverview() {
  const { supabase, user } = await requireUser();
  const [snapshot, scenarios, education, settings] = await Promise.all([
    getAcademicSnapshot(),
    listScenarios(),
    loadMyEducation(supabase, user.id),
    loadSettings(supabase, user.id),
  ]);
  const dashboard = buildDashboard(snapshot);
  const trend = overallTrend(dashboard.activeSubjects, snapshot.today);
  const toWork = subjectToWork(dashboard.activeSubjects, snapshot.targetAverage);
  // Suggested minutes for today: the daily goal shared between the (up to four) priorities.
  const top = dashboard.priorities.filter((p) => p.needsAttention).slice(0, 4);
  const coefficients = new Map(snapshot.subjects.map((s) => [s.id, s.coefficient]));
  const shares = allocateStudyTime(
    top.map((p) => ({
      id: p.id,
      name: p.name,
      coefficient: coefficients.get(p.id) ?? 1,
      score: p.score,
      pointValue: p.pointValue,
      needsAttention: p.needsAttention,
    })),
    settings.dailyGoalMinutes,
    "priorities",
  );
  return {
    snapshot,
    dashboard,
    scenarios,
    education,
    settings,
    trend,
    toWork,
    minutes: new Map(shares.map((a) => [a.id, a.minutes])),
    weeklyGoalMinutes: settings.dailyGoalMinutes * 7,
  };
}
export type NotesOverview = Awaited<ReturnType<typeof loadNotesOverview>>;
