/**
 * « Aujourd'hui » (D-127, Revio convention): the one thing to do now, picked from the priorities. Pure, tested.
 * The most urgent subject that is not on target, 25 minutes when urgent, 20 when it is coming; when every subject is
 * on target, a free 15-minute session that keeps the streak and grows the forest.
 */
import type { Priority } from "./tonight";

export type NextAction = {
  subjectId: string | null;
  subjectName: string | null;
  minutes: number;
  /** Why this one, in a few words: the exam and the gap to the target. */
  reason: string;
  level: Priority["level"] | "free";
};

const fr = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

export function examLabel(days: number | null): string | null {
  if (days === null) return null;
  if (days <= 0) return "Examen aujourd'hui";
  if (days === 1) return "Examen demain";
  return `Examen dans ${days} jours`;
}

export function nextAction(priorities: readonly Priority[]): NextAction {
  const pick = priorities.find((p) => p.level === "urgent") ?? priorities.find((p) => p.level === "soon");
  if (!pick) {
    return {
      subjectId: null,
      subjectName: null,
      minutes: 15,
      reason:
        priorities.length > 0
          ? "Toutes tes matières sont à leur objectif : 15 min pour garder ta série."
          : "15 min suffisent pour planter un arbre et lancer ta série.",
      level: "free",
    };
  }
  const parts = [examLabel(pick.examInDays)];
  parts.push(
    pick.average === null
      ? "pas encore de note"
      : `tu es à ${fr.format(pick.average)}, ton objectif ${fr.format(pick.target)}`,
  );
  return {
    subjectId: pick.id,
    subjectName: pick.name,
    minutes: pick.level === "urgent" ? 25 : 20,
    reason: parts.filter(Boolean).join(" · "),
    level: pick.level,
  };
}

/** The first name to greet: the first word of the display name, else the username, else nothing. */
export function greetingName(displayName: string, username: string | null): string | null {
  const first = displayName.trim().split(/\s+/)[0];
  if (first) return first;
  return username ?? null;
}

/** Where the day stands against the daily goal, in one line. */
export function dailyGoalLine(todayMinutes: number, goalMinutes: number, streakDays: number): string {
  const left = Math.max(0, goalMinutes - todayMinutes);
  if (left === 0) return "Objectif du jour atteint 🎉";
  if (streakDays > 0) return `Encore ${left} min pour garder ta série 🔥`;
  return `Encore ${left} min pour ton objectif du jour`;
}
