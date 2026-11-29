import { describe, expect, it } from "vitest";
import { buildProposals, whatIfValues } from "./proposals";
import type { Subject } from "./types";

const subject = (id: string, name: string, values: number[], extra: Partial<Subject> = {}): Subject => ({
  id,
  name,
  coefficient: 1,
  color: null,
  kind: null,
  teachingUnit: null,
  semester: null,
  targetAverage: null,
  archived: false,
  isTemplate: false,
  grades: values.map((value, i) => ({
    id: `${id}${i}`,
    subjectId: id,
    label: null,
    value,
    maxValue: 20,
    coefficient: 1,
    gradedOn: null,
    kind: "other",
  })),
  ...extra,
});

describe("whatIfValues", () => {
  it("proposes three grades around the average, kept between 0 and 20", () => {
    expect(whatIfValues(12.4)).toEqual([9, 12, 15]);
    expect(whatIfValues(19)).toEqual([16, 19, 20]);
    expect(whatIfValues(1)).toEqual([0, 1, 4]);
  });
  it("starts from 10 when there is no grade", () => {
    expect(whatIfValues(null)).toEqual([7, 10, 13]);
  });
});

describe("buildProposals", () => {
  const maths = subject("m", "Maths", [10], { coefficient: 4 });
  const anglais = subject("a", "Anglais", [16]);

  it("computes the grade to get for the overall goal, subjects in priority order", () => {
    const p = buildProposals([maths, anglais], 14);
    expect(p.reachHint).toBeNull();
    // Maths (4/5 of the average) is the one to look at first; (10 + x) / 2 style maths is done by requiredGrade.
    expect(p.reach[0]?.subjectName).toBe("Maths");
    expect(p.reach[0]?.scope).toBe("overall");
    expect(p.reach[0]?.target).toBe(14);
    expect(p.reach[0]?.result.status).toBe("reachable");
  });

  it("uses the subject's own goal before the overall goal", () => {
    const p = buildProposals([subject("m", "Maths", [10], { targetAverage: 12 })], 16);
    expect(p.reach[0]).toMatchObject({ scope: "subject", target: 12 });
    // (10 + x) / 2 = 12 → x = 14
    expect(p.reach[0]?.result).toMatchObject({ status: "reachable", requiredValue: 14 });
  });

  it("says when no goal is set, and when every subject reaches its goal", () => {
    expect(buildProposals([maths, anglais], null).reachHint).toBe("no_goal");
    expect(buildProposals([subject("a", "Anglais", [16])], 12).reachHint).toBe("all_reached");
    expect(buildProposals([], 12).reachHint).toBe("no_subject");
  });

  it("gives the averages if the next test of the first priority gives each proposed grade", () => {
    const p = buildProposals([maths, anglais], 14);
    expect(p.whatIf.map((w) => [w.subjectName, w.value])).toEqual([
      ["Maths", 7],
      ["Maths", 10],
      ["Maths", 13],
    ]);
    // Maths (10, coefficient 4) and Anglais (16): with 13 → Maths (10 + 13) / 2 = 11.5; overall (11.5 × 4 + 16) / 5 = 12.4
    const last = p.whatIf.at(-1);
    expect(last?.subjectAfter).toBeCloseTo(11.5);
    expect(last?.overallAfter).toBeCloseTo(12.4);
  });

  it("ignores archived subjects and subjects of weight 0", () => {
    const p = buildProposals(
      [
        subject("x", "Option", [2], { archived: true }),
        subject("y", "Info", [3], { coefficient: 0 }),
        subject("a", "Anglais", [10]),
      ],
      14,
    );
    expect(p.reach.map((r) => r.subjectName)).toEqual(["Anglais"]);
  });
});
