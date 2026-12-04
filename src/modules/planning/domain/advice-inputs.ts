import { subjectAverage, type Dashboard } from "@/modules/academic/domain/dashboard";
import type { AdviceSubject } from "./advice";

/**
 * The subjects `adviseNextDays` weighs, from the dashboard of Notes: every active subject that counts (coefficient above 0),
 * with its priority score, its average, its goal (its own, else the overall one, else 10) and the day of its next exam.
 */
export function adviceSubjects(dashboard: Dashboard): AdviceSubject[] {
  const scores = new Map(dashboard.priorities.map((p) => [p.id, p.score]));
  const nextExam = new Map<string, string>();
  for (const exam of dashboard.upcomingExams) {
    if (exam.subjectId && !nextExam.has(exam.subjectId)) nextExam.set(exam.subjectId, exam.examOn);
  }
  return dashboard.activeSubjects
    .filter((s) => s.coefficient > 0)
    .map((s) => ({
      id: s.id,
      name: s.name,
      score: scores.get(s.id) ?? 0,
      average: subjectAverage(s),
      target: s.targetAverage ?? dashboard.target ?? 10,
      examOn: nextExam.get(s.id) ?? null,
    }));
}
