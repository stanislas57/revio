/**
 * The figures of the « Mes notes » screen of variant B (D-90): the grade to aim for in each subject, « Et si j'avais… »
 * and the progression since the start of the school year. Pure, and all of it Revio convention (weighted average on
 * /20, see weighted-average.ts), never the rule of a school.
 */

import { formatAverage1 } from "./format";
import { averageAsOf, nextMention } from "./overview";
import { projectAverage, requiredGrade } from "./simulator";
import type { Subject } from "./types";
import { overallAverage, weightedAverage } from "./weighted-average";

export type Aim =
  /** The subject average already reaches its goal. */
  | { kind: "reached" }
  /** The next grade (on /20) that brings the subject average to its goal. */
  | { kind: "aim"; value: number }
  /** Even a 20 is not enough with one grade. */
  | { kind: "far" }
  /** No goal, or no grade yet: nothing to aim for. */
  | { kind: "none" };

/** The coefficient the next grade most likely has: the most common one of the subject (1 with no grade). */
export function usualCoefficient(subject: Pick<Subject, "grades">): number {
  const counts = new Map<number, number>();
  for (const g of subject.grades) counts.set(g.coefficient, (counts.get(g.coefficient) ?? 0) + 1);
  let best = 1;
  let most = 0;
  for (const [c, n] of counts) {
    if (c > 0 && (n > most || (n === most && c < best))) [best, most] = [c, n];
  }
  return best;
}

/** The grade to aim for at the next test so that the subject average reaches its goal (own goal, or the overall one). */
/**
 * Above this grade, a tile says « pas à pas » rather than the grade to aim for: a 19 asked to a student at 9 discourages
 * more than it helps (D-138). Convention Revio.
 */
export const STEP_BY_STEP_ABOVE = 17;

/**
 * The line under the overall average of « Mes notes »: the gap to the goal and the next mention, said once when both
 * fall on the same number (D-138). Null when there is nothing to say.
 */
export function goalLine(overall: number, target: number | null): string | null {
  const mention = nextMention(overall);
  const mentionText = mention ? `Mention ${mention.label} à ${formatAverage1(mention.missing)} pt` : null;
  if (target === null) return mentionText;
  if (overall >= target)
    return [`Objectif ${formatAverage1(target)} atteint`, mentionText].filter(Boolean).join(" · ");
  const missing = formatAverage1(target - overall);
  if (mention && formatAverage1(mention.missing) === missing) {
    return `Encore ${missing} pt pour ton objectif ${formatAverage1(target)} et la mention ${mention.label}`;
  }
  return [`Il te manque ${missing} pt pour ton objectif ${formatAverage1(target)}`, mentionText]
    .filter(Boolean)
    .join(" · ");
}

export function gradeToAim(subject: Subject, overallTarget: number | null): Aim {
  const goal = subject.targetAverage ?? overallTarget;
  const average = weightedAverage(subject.grades);
  if (goal === null || average === null) return { kind: "none" };
  if (average >= goal) return { kind: "reached" };
  const r = requiredGrade(
    [{ id: subject.id, coefficient: 1, grades: subject.grades }],
    { subjectId: subject.id, coefficient: usualCoefficient(subject), maxValue: 20 },
    goal,
    "subject",
  );
  if (r.status === "reachable") return { kind: "aim", value: Math.ceil(r.requiredValue * 2) / 2 };
  if (r.status === "guaranteed") return { kind: "reached" };
  if (r.status === "impossible") return { kind: "far" };
  return { kind: "none" };
}

export type WhatIf = {
  before: number | null;
  after: number | null;
  subjectBefore: number | null;
  subjectAfter: number | null;
};

/** « Et si j'avais `value`/20 en … ? »: the overall and subject averages before and after that one grade. */
export function whatIf(subjects: readonly Subject[], subjectId: string, value: number): WhatIf {
  const subject = subjects.find((s) => s.id === subjectId);
  if (!subject) throw new RangeError("Matière inconnue.");
  const hypothesis = { subjectId, coefficient: usualCoefficient(subject), maxValue: 20 };
  return {
    before: overallAverage(subjects),
    after: projectAverage(subjects, hypothesis, value, "overall"),
    subjectBefore: weightedAverage(subject.grades),
    subjectAfter: projectAverage(subjects, hypothesis, value, "subject"),
  };
}

/** The first day of the school year that holds `today` (1 September, a landmark of the French calendar). */
export function schoolYearStart(today: string): string {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  return `${month >= 9 ? year : year - 1}-09-01`;
}

export type Progress = {
  since: string;
  /** The overall average after each day with a grade since `since` (oldest first). */
  points: { date: string; average: number }[];
  /** Now minus the first average of the school year; null with fewer than two points. */
  delta: number | null;
};

/** How the overall average moved since the start of the school year. */
export function progressSinceSeptember(subjects: readonly Subject[], today: string): Progress {
  const since = schoolYearStart(today);
  const dates = [
    ...new Set(
      subjects.flatMap((s) =>
        s.grades.flatMap((g) => (g.gradedOn && g.gradedOn >= since ? [g.gradedOn] : [])),
      ),
    ),
  ].sort();
  const points = dates.flatMap((date) => {
    const average = averageAsOf(subjects, date);
    return average === null ? [] : [{ date, average }];
  });
  const delta = points.length >= 2 ? points[points.length - 1]!.average - points[0]!.average : null;
  return { since, points, delta };
}

/** One short, kind sentence under the average: never a judgement of the person. */
export function encouragement(average: number | null, target: number | null): string {
  if (average === null) return "Ajoute une note pour voir ta moyenne.";
  if (target === null) return "Fixe-toi un objectif : Revio te dit quelle note viser.";
  const gap = target - average;
  if (gap <= 0) return "Objectif atteint. Garde le rythme !";
  if (gap <= 1) return "Tout près de ton objectif.";
  return "Chaque note compte : regarde ce que tu vises.";
}
