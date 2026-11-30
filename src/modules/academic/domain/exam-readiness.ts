/**
 * « Prêt à X % » (D-60) — a Revio convention about TIME, not about level: the revision done in the subject of an exam
 * since the exam was added, over the revision Revio advises for the same days. It says nothing about what is mastered.
 */

import { daysBetween } from "./dates";

export type ExamReadiness = { percent: number; doneMinutes: number; targetMinutes: number };

/** A finished session of the person: its subject, when it ended and the minutes it was credited. */
export type StudiedSession = { subjectId: string; endedAt: string; minutes: number };

export type ReadinessExam = {
  id: string;
  subjectId: string | null;
  examOn: string;
  /** When the exam was added (ISO instant). */
  createdAt: string;
  /** The day it was added (YYYY-MM-DD), in the person's time zone. */
  createdOn: string;
};

/**
 * Per exam id. Advised = the weekly share of the subject × the days from the day it was added to the exam day (both
 * counted) / 7. No entry when nothing can be said: no subject, or no time advised for it. Rounded down, 100 at most.
 */
export function examReadiness(
  exams: readonly ReadinessExam[],
  weeklyMinutes: ReadonlyMap<string, number>,
  sessions: readonly StudiedSession[],
): Map<string, ExamReadiness> {
  const result = new Map<string, ExamReadiness>();
  for (const exam of exams) {
    if (!exam.subjectId) continue;
    const weekly = weeklyMinutes.get(exam.subjectId) ?? 0;
    const days = Math.max(1, daysBetween(exam.createdOn, exam.examOn) + 1);
    const targetMinutes = Math.round((weekly * days) / 7);
    if (targetMinutes <= 0) continue;
    const since = Date.parse(exam.createdAt);
    const doneMinutes = sessions
      .filter((s) => s.subjectId === exam.subjectId && Date.parse(s.endedAt) >= since)
      .reduce((total, s) => total + s.minutes, 0);
    result.set(exam.id, {
      percent: Math.min(100, Math.floor((doneMinutes / targetMinutes) * 100)),
      doneMinutes,
      targetMinutes,
    });
  }
  return result;
}
