import "server-only";
import { buildDashboard } from "@/modules/academic/domain/dashboard";
import { getAcademicSnapshot } from "@/modules/academic/server/queries";
import { getMySettings } from "@/modules/profile/server/queries";
import { adviseNextDays, type DayAdvice } from "../domain/advice";
import { adviceSubjects } from "../domain/advice-inputs";

export type AdviceData = { days: DayAdvice[]; hasSubjects: boolean };

/** The Revio advice of the next three days for the signed-in person (both reads check the user, RLS owner only). */
export async function getMyAdvice(): Promise<AdviceData> {
  const [snapshot, settings] = await Promise.all([getAcademicSnapshot(), getMySettings()]);
  const subjects = adviceSubjects(buildDashboard(snapshot));
  return {
    days: adviseNextDays({ today: snapshot.today, subjects, dailyGoalMinutes: settings.dailyGoalMinutes }),
    hasSubjects: subjects.length > 0,
  };
}
