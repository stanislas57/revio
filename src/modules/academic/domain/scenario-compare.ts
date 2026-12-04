/**
 * A/B comparison of two scenarios (D-81) — indicative only, Revio convention (weighted averages, see
 * weighted-average.ts). Each side is a list of hypothetical grades added to the real ones; an empty list is « today ».
 * Pure: the page only displays what this returns.
 */

import { projectScenario, type Hypothesis } from "./scenario";
import { weightedAverage, type SubjectInput } from "./weighted-average";

export type CompareRow = {
  subjectId: string;
  a: number | null;
  b: number | null;
  /** b − a, null when one side has no average. */
  diff: number | null;
};

export type ScenarioComparison = {
  overallA: number | null;
  overallB: number | null;
  /** b − a, null when one side has no average. */
  overallDiff: number | null;
  /** "a" or "b" when one gives a higher overall average (by at least 0.005), "tie" otherwise. */
  better: "a" | "b" | "tie" | null;
  /** Subjects touched by at least one side, the biggest difference first. */
  rows: CompareRow[];
};

const diffOf = (a: number | null, b: number | null) => (a === null || b === null ? null : b - a);

function subjectAverage(
  subjects: readonly SubjectInput[],
  hypotheses: readonly Hypothesis[],
  id: string,
): number | null {
  const subject = subjects.find((s) => s.id === id);
  if (!subject) return null;
  const extra = hypotheses
    .filter((h) => h.subjectId === id)
    .map((h) => ({ value: h.value, maxValue: h.maxValue, coefficient: h.coefficient }));
  return weightedAverage([...subject.grades, ...extra]);
}

export function compareScenarios(
  subjects: readonly SubjectInput[],
  a: readonly Hypothesis[],
  b: readonly Hypothesis[],
): ScenarioComparison {
  const overallA = projectScenario(subjects, a).overallAfter;
  const overallB = projectScenario(subjects, b).overallAfter;
  const overallDiff = diffOf(overallA, overallB);
  const known = new Set(subjects.map((s) => s.id));
  const touched = [...new Set([...a, ...b].map((h) => h.subjectId))].filter((id) => known.has(id));
  const rows = touched
    .map((subjectId) => {
      const avgA = subjectAverage(subjects, a, subjectId);
      const avgB = subjectAverage(subjects, b, subjectId);
      return { subjectId, a: avgA, b: avgB, diff: diffOf(avgA, avgB) };
    })
    .sort((x, y) => Math.abs(y.diff ?? 0) - Math.abs(x.diff ?? 0) || x.subjectId.localeCompare(y.subjectId));
  const better =
    overallDiff === null ? null : overallDiff >= 0.005 ? "b" : overallDiff <= -0.005 ? "a" : "tie";
  return { overallA, overallB, overallDiff, better, rows };
}
