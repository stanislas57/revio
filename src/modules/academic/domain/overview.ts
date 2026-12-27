/**
 * Read-only figures for « Mes notes », all derived from the grades the person typed: the last grades of a subject, the
 * trend of the overall average, and the distance to the next mention. Revio convention, never an official rule.
 */

import { daysBetween } from "./dates";
import type { Grade, Subject } from "./types";
import { overallAverage, weightedAverage } from "./weighted-average";

const byDate = (a: Grade, b: Grade) => (a.gradedOn ?? "").localeCompare(b.gradedOn ?? "");

/** The last `count` grades of a subject, oldest first (grades with no date come first: we do not know when). */
export function lastGrades(subject: Pick<Subject, "grades">, count = 3): Grade[] {
  return [...subject.grades].sort(byDate).slice(-count);
}

/** A grade as the list shows it: « 15 » on /20, « 7/10 » on another scale. */
export function gradeChip(grade: Pick<Grade, "value" | "maxValue">): string {
  const n = (v: number) => String(Math.round(v * 100) / 100).replace(".", ",");
  return grade.maxValue === 20 ? n(grade.value) : `${n(grade.value)}/${n(grade.maxValue)}`;
}

/** The overall average counting only the grades given on `date` or before (all of them for null). */
export function averageAsOf(subjects: readonly Subject[], date: string | null): number | null {
  const counted = subjects.map((s) => ({
    id: s.id,
    coefficient: s.coefficient,
    // A grade with no date is always counted: we cannot place it in time.
    grades: s.grades.filter((g) => date === null || g.gradedOn === null || g.gradedOn <= date),
  }));
  return overallAverage(counted);
}

export type Trend = {
  /** The overall average after each of the last dates with a grade (oldest first), at most `maxPoints`. */
  points: number[];
  /** Overall average now minus overall average before the first day of the current month; null when unknown. */
  delta: number | null;
  /** The first day of the current month (the reference of `delta`). */
  since: string;
};

/** How the overall average moved: needs at least two dated grades to draw a line. */
export function overallTrend(subjects: readonly Subject[], today: string, maxPoints = 8): Trend {
  const dates = [
    ...new Set(
      subjects.flatMap((s) => s.grades.map((g) => g.gradedOn).filter((d): d is string => d !== null)),
    ),
  ].sort();
  const points = dates
    .slice(-maxPoints)
    .map((d) => averageAsOf(subjects, d))
    .filter((v): v is number => v !== null);
  const since = `${today.slice(0, 7)}-01`;
  const before = dates.filter((d) => d < since);
  const now = averageAsOf(subjects, null);
  const reference = before.length > 0 ? averageAsOf(subjects, before[before.length - 1]!) : null;
  return {
    points,
    delta: now !== null && reference !== null ? now - reference : null,
    since,
  };
}

/** The bac mentions (10, 12, 14, 16): a landmark, not the rule of any school. */
export const MENTIONS: readonly { min: number; label: string }[] = [
  { min: 12, label: "Assez bien" },
  { min: 14, label: "Bien" },
  { min: 16, label: "Très bien" },
];

/** The next mention above the average and the points still missing; null when there is none above or no average. */
export function nextMention(average: number | null): { label: string; missing: number } | null {
  if (average === null) return null;
  const next = MENTIONS.find((m) => m.min > average);
  return next ? { label: next.label, missing: next.min - average } : null;
}

/** Days since the most recent dated grade, null when no grade has a date. */
export function daysSinceLastGrade(subjects: readonly Subject[], today: string): number | null {
  const last = subjects
    .flatMap((s) => s.grades.map((g) => g.gradedOn))
    .filter((d): d is string => d !== null)
    .sort()
    .pop();
  return last ? daysBetween(last, today) : null;
}

export { weightedAverage };
