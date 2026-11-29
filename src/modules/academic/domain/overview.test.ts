import { describe, expect, it } from "vitest";
import { daysSinceLastGrade, gradeChip, lastGrades, nextMention, overallTrend } from "./overview";
import type { Grade, Subject } from "./types";

const grade = (value: number, gradedOn: string | null, extra: Partial<Grade> = {}): Grade => ({
  id: `${value}-${gradedOn}`,
  subjectId: "s",
  label: null,
  value,
  maxValue: 20,
  coefficient: 1,
  gradedOn,
  kind: "other",
  ...extra,
});
const subject = (id: string, grades: Grade[], coefficient = 1): Subject => ({
  id,
  name: id,
  coefficient,
  color: null,
  kind: null,
  teachingUnit: null,
  semester: null,
  targetAverage: null,
  archived: false,
  isTemplate: false,
  grades,
});

describe("lastGrades / gradeChip", () => {
  it("keeps the last grades in date order", () => {
    const s = subject("a", [
      grade(10, "2026-11-20"),
      grade(12, "2026-09-01"),
      grade(15, "2026-11-25"),
      grade(9, "2026-10-10"),
    ]);
    expect(lastGrades(s, 3).map((g) => g.value)).toEqual([9, 10, 15]);
  });
  it("writes /20 grades bare and other scales with their scale", () => {
    expect(gradeChip({ value: 16.5, maxValue: 20 })).toBe("16,5");
    expect(gradeChip({ value: 7, maxValue: 10 })).toBe("7/10");
  });
});

describe("overallTrend", () => {
  const subjects = [
    subject("a", [grade(10, "2026-10-05"), grade(16, "2026-11-10")]),
    subject("b", [grade(12, "2026-10-20")]),
  ];
  it("draws the average after each dated grade and the move since the start of the month", () => {
    const t = overallTrend(subjects, "2026-11-28");
    expect(t.points).toHaveLength(3);
    expect(t.points[0]).toBeCloseTo(10);
    expect(t.points[1]).toBeCloseTo(11); // a = 10, b = 12
    expect(t.points[2]).toBeCloseTo(12.5); // a = (10 + 16) / 2 = 13, b = 12
    expect(t.since).toBe("2026-11-01");
    expect(t.delta).toBeCloseTo(1.5); // 12.5 now, 11 before November
  });
  it("has no move when nothing is older than this month", () => {
    expect(overallTrend([subject("a", [grade(10, "2026-11-10")])], "2026-11-28").delta).toBeNull();
  });
  it("counts an undated grade everywhere", () => {
    const t = overallTrend([subject("a", [grade(10, null), grade(14, "2026-10-01")])], "2026-11-28");
    expect(t.points[0]).toBeCloseTo(12);
  });
});

describe("nextMention", () => {
  it("points to the next landmark", () => {
    expect(nextMention(13.8)).toEqual({ label: "Bien", missing: expect.closeTo(0.2) });
    expect(nextMention(11)?.label).toBe("Assez bien");
  });
  it("has none above Très bien or without an average", () => {
    expect(nextMention(16.5)).toBeNull();
    expect(nextMention(null)).toBeNull();
  });
});

describe("daysSinceLastGrade", () => {
  it("counts from the latest dated grade", () => {
    expect(daysSinceLastGrade([subject("a", [grade(10, "2026-11-20"), grade(11, null)])], "2026-11-26")).toBe(
      6,
    );
    expect(daysSinceLastGrade([subject("a", [grade(10, null)])], "2026-11-26")).toBeNull();
  });
});
