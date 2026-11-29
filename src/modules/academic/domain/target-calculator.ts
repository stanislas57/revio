/**
 * Public "note à viser" calculator — indicative only (Revio convention, see weighted-average.ts).
 *
 * Works on a single list of grades typed by a visitor (no account, nothing saved). It reuses the
 * signed-in simulator (`requiredGrade`) on one synthetic subject, so both give the same answer.
 */

import { requiredGrade, type RequiredGradeResult } from "./simulator";
import { weightedAverage, type GradeInput } from "./weighted-average";

export const MAX_CALCULATOR_GRADES = 30;

export type CalculatorGrade = { value: number; maxValue: number; coefficient: number };
export type NextGrade = { maxValue: number; coefficient: number };

export type TargetCalculation = {
  /** Current average on /20, null when there is no grade yet (or every coefficient is 0). */
  current: number | null;
  result: RequiredGradeResult;
};

const SUBJECT_ID = "calculator";

export function calculateTargetGrade(
  grades: readonly CalculatorGrade[],
  next: NextGrade,
  target: number,
): TargetCalculation {
  if (grades.length > MAX_CALCULATOR_GRADES) throw new RangeError("Trop de notes.");
  const inputs: GradeInput[] = grades.map((g) => ({ ...g }));
  const current = weightedAverage(inputs);
  const result = requiredGrade(
    [{ id: SUBJECT_ID, coefficient: 1, grades: inputs }],
    { subjectId: SUBJECT_ID, ...next },
    target,
    "subject",
  );
  return { current, result };
}
