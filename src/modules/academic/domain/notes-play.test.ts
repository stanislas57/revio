import { describe, expect, it } from "vitest";
import {
  encouragement,
  goalLine,
  gradeToAim,
  progressSinceSeptember,
  schoolYearStart,
  usualCoefficient,
  whatIf,
} from "./notes-play";
import type { Grade, Subject } from "./types";

let n = 0;
const grade = (value: number, gradedOn: string | null = null, coefficient = 1): Grade => ({
  id: `g${n++}`,
  subjectId: "s",
  label: null,
  value,
  maxValue: 20,
  coefficient,
  gradedOn,
  kind: "exam",
});
const subject = (
  id: string,
  grades: Grade[],
  coefficient = 1,
  targetAverage: number | null = null,
): Subject => ({
  id,
  name: id,
  coefficient,
  color: null,
  kind: null,
  teachingUnit: null,
  semester: null,
  targetAverage,
  archived: false,
  isTemplate: false,
  grades,
});

describe("gradeToAim", () => {
  it("gives the next grade that reaches the goal, rounded up to the half point", () => {
    // 11 and 13: average 12; a third grade x gives (24 + x) / 3 = 14 → x = 18.
    expect(gradeToAim(subject("m", [grade(11), grade(13)]), 14)).toEqual({ kind: "aim", value: 18 });
    // (24 + x) / 3 = 13.5 → x = 16.5.
    expect(gradeToAim(subject("m", [grade(11), grade(13)]), 13.5)).toEqual({ kind: "aim", value: 16.5 });
  });

  it("uses the subject's own goal before the overall one", () => {
    expect(gradeToAim(subject("m", [grade(11), grade(13)], 1, 13), 18)).toEqual({ kind: "aim", value: 15 });
  });

  it("says when the goal is reached, too far, or when there is nothing to aim for", () => {
    expect(gradeToAim(subject("m", [grade(15)]), 14)).toEqual({ kind: "reached" });
    expect(gradeToAim(subject("m", [grade(2), grade(2), grade(2)]), 14)).toEqual({ kind: "far" });
    expect(gradeToAim(subject("m", []), 14)).toEqual({ kind: "none" });
    expect(gradeToAim(subject("m", [grade(10)]), null)).toEqual({ kind: "none" });
  });

  it("weights the next grade with the usual coefficient of the subject", () => {
    const s = subject("m", [grade(10, null, 2), grade(10, null, 2), grade(16, null, 1)]);
    expect(usualCoefficient(s)).toBe(2);
    // (20 + 20 + 16 + 2x) / 7 = 12 → x = 14.
    expect(gradeToAim(s, 12)).toEqual({ kind: "aim", value: 14 });
  });
});

describe("whatIf", () => {
  it("shows the averages before and after one more grade", () => {
    const subjects = [subject("m", [grade(10)], 2), subject("f", [grade(16)], 1)];
    const r = whatIf(subjects, "m", 16);
    expect(r.before).toBe(12);
    expect(r.subjectBefore).toBe(10);
    expect(r.subjectAfter).toBe(13);
    // (13 × 2 + 16) / 3 = 14.
    expect(r.after).toBe(14);
  });

  it("refuses an unknown subject", () => {
    expect(() => whatIf([], "x", 10)).toThrow(RangeError);
  });
});

describe("progressSinceSeptember", () => {
  it("starts on 1 September of the current school year", () => {
    expect(schoolYearStart("2026-12-27")).toBe("2026-09-01");
    expect(schoolYearStart("2027-03-02")).toBe("2026-09-01");
    expect(schoolYearStart("2026-09-01")).toBe("2026-09-01");
  });

  it("follows the overall average day after day, from this school year only", () => {
    const subjects = [
      subject("m", [grade(8, "2026-06-10"), grade(10, "2026-09-20"), grade(14, "2026-11-05")]),
    ];
    const p = progressSinceSeptember(subjects, "2026-12-27");
    expect(p.points.map((x) => x.date)).toEqual(["2026-09-20", "2026-11-05"]);
    expect(p.points[0]!.average).toBe(9);
    expect(p.points[1]!.average).toBeCloseTo(32 / 3);
    expect(p.delta).toBeCloseTo(32 / 3 - 9);
  });

  it("has no delta with fewer than two days", () => {
    expect(progressSinceSeptember([subject("m", [grade(12, "2026-10-01")])], "2026-12-27").delta).toBeNull();
  });
});

describe("encouragement", () => {
  it("never judges, and points to the next step", () => {
    expect(encouragement(null, 14)).toMatch(/Ajoute une note/);
    expect(encouragement(12, null)).toMatch(/objectif/);
    expect(encouragement(14, 14)).toMatch(/atteint/);
    expect(encouragement(13.5, 14)).toMatch(/Tout près/);
    expect(encouragement(9, 14)).toMatch(/note compte/);
  });
});

describe("goalLine", () => {
  it("says the gap and the mention once when they fall on the same number", () => {
    expect(goalLine(12.2, 14)).toBe("Encore 1,8 pt pour ton objectif 14,0 et la mention Bien");
  });
  it("keeps both when they differ", () => {
    expect(goalLine(12.8, 15)).toBe("Il te manque 2,2 pt pour ton objectif 15,0 · Mention Bien à 1,2 pt");
  });
  it("says the goal is reached, and the mention alone without a goal", () => {
    expect(goalLine(15, 14)).toBe("Objectif 14,0 atteint · Mention Très bien à 1,0 pt");
    expect(goalLine(11, null)).toBe("Mention Assez bien à 1,0 pt");
  });
});
