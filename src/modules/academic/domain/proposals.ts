/**
 * The proposals shown on « Scénarios »: what the grades and goals the person already typed let Revio compute. No
 * forecast: Revio does not know how many points an hour of revision earns. Two kinds:
 *  - « reach »: the grade to get at the next test to reach a goal (the simulator's `requiredGrade`);
 *  - « whatif »: the averages if the next test gives a given grade (a hypothesis, the simulator's `projectAverage`).
 * Subjects come in the order of the priorities (gap to the goal × weight, domain/priority.ts).
 */

import { computePriorities } from "./priority";
import { projectAverage, requiredGrade, type RequiredGradeResult } from "./simulator";
import type { Subject } from "./types";
import { overallAverage, weightedAverage } from "./weighted-average";

export type ReachProposal = {
  kind: "reach";
  subjectId: string;
  subjectName: string;
  /** What the goal is about: the whole average or this subject's. */
  scope: "overall" | "subject";
  target: number;
  result: RequiredGradeResult;
};

export type WhatIfProposal = {
  kind: "whatif";
  subjectId: string;
  subjectName: string;
  value: number;
  subjectAfter: number | null;
  overallAfter: number | null;
};

export type Proposals = {
  reach: ReachProposal[];
  whatIf: WhatIfProposal[];
  /** Why there is no « reach » card, when there is none (no goal set, nothing under the goal). */
  reachHint: "no_goal" | "all_reached" | "no_subject" | null;
};

const clamp = (n: number) => Math.min(20, Math.max(0, n));

/** The grades proposed for « what if »: around the subject's average, a few points under and over. */
export function whatIfValues(average: number | null): number[] {
  const base = average === null ? 10 : Math.round(average);
  return [...new Set([clamp(base - 3), clamp(base), clamp(base + 3)])];
}

export function buildProposals(subjects: readonly Subject[], overallTarget: number | null): Proposals {
  const counted = subjects.filter((s) => !s.archived && s.coefficient > 0);
  if (counted.length === 0) return { reach: [], whatIf: [], reachHint: "no_subject" };

  const inputs = counted.map((s) => ({ id: s.id, coefficient: s.coefficient, grades: s.grades }));
  const priorities = computePriorities(
    counted.map((s) => ({
      id: s.id,
      name: s.name,
      coefficient: s.coefficient,
      average: weightedAverage(s.grades),
      target: s.targetAverage,
      nextExamInDays: null,
    })),
    overallTarget,
  );
  const byId = new Map(counted.map((s) => [s.id, s]));

  const reach: ReachProposal[] = [];
  let anyGoal = false;
  for (const p of priorities) {
    const s = byId.get(p.id);
    if (!s) continue;
    // The subject's own goal first, then the overall goal.
    const scope = s.targetAverage !== null ? "subject" : overallTarget !== null ? "overall" : null;
    const target = s.targetAverage ?? overallTarget;
    if (scope === null || target === null) continue;
    anyGoal = true;
    if (!p.needsAttention) continue;
    reach.push({
      kind: "reach",
      subjectId: s.id,
      subjectName: s.name,
      scope,
      target,
      result: requiredGrade(inputs, { subjectId: s.id, coefficient: 1, maxValue: 20 }, target, scope),
    });
    if (reach.length === 3) break;
  }

  const focus = byId.get(priorities[0]?.id ?? "");
  const whatIf: WhatIfProposal[] = focus
    ? whatIfValues(weightedAverage(focus.grades)).map((value) => {
        const h = { subjectId: focus.id, coefficient: 1, maxValue: 20 };
        return {
          kind: "whatif" as const,
          subjectId: focus.id,
          subjectName: focus.name,
          value,
          subjectAfter: projectAverage(inputs, h, value, "subject"),
          overallAfter: projectAverage(inputs, h, value, "overall"),
        };
      })
    : [];

  return {
    reach,
    whatIf,
    reachHint: reach.length > 0 ? null : anyGoal ? "all_reached" : "no_goal",
  };
}

/** Today's overall average, for the cards that compare with it. */
export function overallNow(subjects: readonly Subject[]): number | null {
  return overallAverage(
    subjects
      .filter((s) => !s.archived)
      .map((s) => ({ id: s.id, coefficient: s.coefficient, grades: s.grades })),
  );
}
