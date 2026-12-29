import "server-only";
import { buildDashboard } from "@/modules/academic/domain/dashboard";
import { getAcademicSnapshot } from "@/modules/academic/server/queries";
import { getMySettings } from "@/modules/profile/server/queries";
import { adviseNextDays, type DayAdvice } from "../domain/advice";
import { adviceSubjects } from "../domain/advice-inputs";
import { rankPriorities, type Priority } from "../domain/tonight";

/** An exam of « Examens à venir » on one of the three days (D-104). */
export type AdviceExam = { id: string; title: string; subjectName: string | null };

export type AdviceData = {
  days: DayAdvice[];
  hasSubjects: boolean;
  /** The exams of each advised day (YYYY-MM-DD → exams), from the same read as the advice. */
  examsByDay: Record<string, AdviceExam[]>;
  /** Every subject, the most urgent first (D-118), from the same inputs. */
  priorities: Priority[];
};

/**
 * The Revio advice of the next three days for the signed-in person (both reads check the user, RLS owner only). It is
 * computed at each display from « Examens à venir » (D-104): an exam added, moved or deleted there changes it.
 */
export async function getMyAdvice(): Promise<AdviceData> {
  const [snapshot, settings] = await Promise.all([getAcademicSnapshot(), getMySettings()]);
  const dashboard = buildDashboard(snapshot);
  const subjects = adviceSubjects(dashboard);
  const days = adviseNextDays({
    today: snapshot.today,
    subjects,
    dailyGoalMinutes: settings.dailyGoalMinutes,
  });
  const examsByDay: Record<string, AdviceExam[]> = {};
  for (const day of days) {
    examsByDay[day.date] = dashboard.upcomingExams
      .filter((e) => e.examOn === day.date)
      .map((e) => ({ id: e.id, title: e.title, subjectName: e.subjectName }));
  }
  return {
    days,
    hasSubjects: subjects.length > 0,
    examsByDay,
    priorities: rankPriorities(subjects, snapshot.today),
  };
}
