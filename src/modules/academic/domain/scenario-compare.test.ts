import { describe, expect, it } from "vitest";
import { compareScenarios } from "./scenario-compare";

const g = (value: number, coefficient = 1) => ({ value, maxValue: 20, coefficient });
const subjects = [
  { id: "maths", coefficient: 2, grades: [g(10)] },
  { id: "anglais", coefficient: 1, grades: [g(14)] },
  { id: "svt", coefficient: 1, grades: [] },
];
const h = (subjectId: string, value: number) => ({ subjectId, value, maxValue: 20, coefficient: 1 });

describe("compareScenarios", () => {
  it("compares today (empty side) with a scenario", () => {
    const c = compareScenarios(subjects, [], [h("maths", 16)]);
    // today: (10×2 + 14) / 3 = 11.33 ; with 16 in maths, maths = 13 → (13×2 + 14) / 3 = 13.33
    expect(c.overallA).toBeCloseTo(34 / 3);
    expect(c.overallB).toBeCloseTo(40 / 3);
    expect(c.overallDiff).toBeCloseTo(2);
    expect(c.better).toBe("b");
    expect(c.rows).toEqual([{ subjectId: "maths", a: 10, b: 13, diff: 3 }]);
  });

  it("lists every subject touched by either side, the biggest difference first", () => {
    const c = compareScenarios(subjects, [h("anglais", 20)], [h("maths", 12), h("anglais", 10)]);
    expect(c.rows.map((r) => r.subjectId)).toEqual(["anglais", "maths"]);
    expect(c.rows[0]).toEqual({ subjectId: "anglais", a: 17, b: 12, diff: -5 });
    expect(c.rows[1]).toEqual({ subjectId: "maths", a: 10, b: 11, diff: 1 });
  });

  it("says which side is better, or a tie", () => {
    expect(compareScenarios(subjects, [h("maths", 18)], [h("maths", 12)]).better).toBe("a");
    expect(compareScenarios(subjects, [h("maths", 14)], [h("maths", 14)]).better).toBe("tie");
  });

  it("keeps a subject with no grade on one side as « no average »", () => {
    const c = compareScenarios(subjects, [], [h("svt", 15)]);
    expect(c.rows).toEqual([{ subjectId: "svt", a: null, b: 15, diff: null }]);
    expect(c.overallB).toBeCloseTo((10 * 2 + 14 + 15) / 4);
  });

  it("ignores hypotheses on subjects that no longer exist", () => {
    const c = compareScenarios(subjects, [h("gone", 20)], []);
    expect(c.rows).toEqual([]);
    expect(c.better).toBe("tie");
  });

  it("has no winner without any average", () => {
    const c = compareScenarios([{ id: "x", coefficient: 1, grades: [] }], [], []);
    expect(c.overallA).toBeNull();
    expect(c.better).toBeNull();
  });
});
