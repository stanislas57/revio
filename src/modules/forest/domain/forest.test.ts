import { describe, expect, it } from "vitest";
import {
  buildForest,
  GROWTH_STAGES,
  groupByMonth,
  growthProgress,
  nextTier,
  treeSize,
  type ForestSession,
} from "./forest";

const TZ = "Europe/Paris";

function session(id: string, endedAt: string, minutes: number, planned: number | null = null): ForestSession {
  return { id, endedAt, seconds: minutes * 60, plannedMinutes: planned, subjectName: null };
}

/** One 30 min session at noon on each given day of June 2026. */
const days = (...list: number[]) =>
  list.map((d) => session(`d${d}`, `2026-06-${String(d).padStart(2, "0")}T10:00:00Z`, 30));

const species = (sessions: ForestSession[], id: string) =>
  buildForest(sessions, TZ).find((t) => t.sessionId === id)?.species;

describe("treeSize", () => {
  it.each([
    [9, null],
    [10, "sprout"],
    [24, "sprout"],
    [25, "tree"],
    [44, "tree"],
    [45, "big"],
    [180, "big"],
  ])("%i minutes gives %s", (minutes, size) => {
    expect(treeSize(minutes * 60)).toBe(size);
  });

  it("counts the planned time within its last minute, and not before", () => {
    expect(treeSize(44 * 60, 45)).toBe("big");
    expect(treeSize(44 * 60 - 1, 45)).toBe("tree");
    expect(treeSize(24 * 60, 25)).toBe("tree");
  });
});

describe("nextTier", () => {
  it("says what comes next and in how many minutes", () => {
    expect(nextTier(0)).toEqual({ size: "sprout", minutesLeft: 10 });
    expect(nextTier(10 * 60)).toEqual({ size: "tree", minutesLeft: 15 });
    expect(nextTier(44 * 60 + 30)).toEqual({ size: "big", minutesLeft: 1 });
    expect(nextTier(45 * 60)).toBeNull();
  });
});

describe("buildForest", () => {
  it("plants one tree per session long enough, the most recent first", () => {
    const trees = buildForest(
      [session("a", "2026-06-01T10:00:00Z", 50), session("b", "2026-06-02T10:00:00Z", 5), ...days(3)],
      TZ,
    );
    expect(trees.map((t) => [t.sessionId, t.size, t.minutes])).toEqual([
      ["d3", "tree", 30],
      ["a", "big", 50],
    ]);
  });

  it("makes the first tree of the 3rd, 7th and 21st day of a streak a rare one", () => {
    const run = days(...Array.from({ length: 22 }, (_, i) => i + 1));
    expect(species(run, "d2")).toBe("oak");
    expect(species(run, "d3")).toBe("cherry");
    expect(species(run, "d4")).toBe("oak");
    expect(species(run, "d7")).toBe("maple");
    expect(species(run, "d21")).toBe("sequoia");
  });

  it("gives only one rare tree that day", () => {
    const trees = [...days(1, 2, 3), session("late", "2026-06-03T18:00:00Z", 30)];
    expect(species(trees, "d3")).toBe("cherry");
    expect(species(trees, "late")).toBe("oak");
  });

  it("starts again after a broken streak and keeps the trees already planted", () => {
    const trees = days(1, 2, 3, 5, 6, 7);
    expect(species(trees, "d3")).toBe("cherry");
    expect(species(trees, "d5")).toBe("oak");
    expect(species(trees, "d7")).toBe("cherry");
  });

  it("counts the day in the time zone of the person", () => {
    // 23:30 UTC on May 31 is already June 1 in Paris.
    const [tree] = buildForest([session("night", "2026-05-31T23:30:00Z", 20)], TZ);
    expect(tree?.day).toBe("2026-06-01");
  });
});

describe("groupByMonth", () => {
  it("groups the trees by month in their order", () => {
    const trees = buildForest([session("may", "2026-05-20T10:00:00Z", 30), ...days(1, 2)], TZ);
    expect(groupByMonth(trees).map((g) => [g.month, g.trees.length])).toEqual([
      ["2026-06", 2],
      ["2026-05", 1],
    ]);
  });
});

describe("growthProgress", () => {
  it("has four stages, from the seed to the tree, on the D-70 thresholds", () => {
    expect(GROWTH_STAGES.map((s) => [s.name, s.minutes])).toEqual([
      ["Graine", 0],
      ["Pousse", 10],
      ["Arbuste", 25],
      ["Arbre", 45],
    ]);
  });

  it("starts as a seed and moves towards the sprout", () => {
    expect(growthProgress(0)).toEqual({ stage: 0, toNext: 0 });
    expect(growthProgress(5 * 60)).toEqual({ stage: 0, toNext: 0.5 });
  });

  it("changes stage on each threshold", () => {
    expect(growthProgress(10 * 60)).toEqual({ stage: 1, toNext: 0 });
    expect(growthProgress(25 * 60).stage).toBe(2);
    expect(growthProgress(35 * 60)).toEqual({ stage: 2, toNext: 0.5 });
  });

  it("is complete at the last stage", () => {
    expect(growthProgress(45 * 60)).toEqual({ stage: 3, toNext: null });
    expect(growthProgress(120 * 60)).toEqual({ stage: 3, toNext: null });
  });

  it("counts the planned time in the last minute, like the planted tree", () => {
    expect(growthProgress(44 * 60 + 30, 45).stage).toBe(3);
    expect(growthProgress(44 * 60 + 30, null).stage).toBe(2);
  });
});
