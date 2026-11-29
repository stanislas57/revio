import type { Subject } from "./types";
import { weightedAverage } from "./weighted-average";

/**
 * The subject to work on: the lowest average among the subjects that count and are under their goal, when there are
 * at least two subjects with an average (with a single one, « la plus basse » means nothing). Null otherwise.
 */
export function subjectToWork(subjects: readonly Subject[], overallTarget: number | null): string | null {
  const rated = subjects
    .filter((s) => !s.archived && s.coefficient > 0)
    .map((s) => ({ s, avg: weightedAverage(s.grades) }))
    .filter((x): x is { s: Subject; avg: number } => x.avg !== null);
  if (rated.length < 2) return null;
  const below = rated.filter(({ s, avg }) => {
    const goal = s.targetAverage ?? overallTarget;
    return goal === null || avg < goal;
  });
  if (below.length === 0) return null;
  return below.reduce((low, x) => (x.avg < low.avg ? x : low)).s.id;
}
