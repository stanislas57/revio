import { describe, expect, it } from "vitest";
import { DEMO_SUBJECTS, generalAverage, gradeToAim, subjectAverage, whatIf } from "./data";

describe("refonte demo data", () => {
  const maths = DEMO_SUBJECTS[0];
  it("computes the Revio-convention averages", () => {
    expect(subjectAverage(maths)).toBe(13.1);
    expect(subjectAverage({ grades: [] })).toBeNull();
    expect(generalAverage(DEMO_SUBJECTS)).toBe(13);
  });
  it("tells which grade to aim for, or that it is out of reach", () => {
    expect(gradeToAim(maths)).toBe(17.5);
    expect(gradeToAim({ ...maths, target: 19 })).toBeNull();
  });
  it("simulates one more grade without changing the real ones", () => {
    const r = whatIf(DEMO_SUBJECTS, "maths", 20);
    expect(r.subject).toBe(14.5);
    expect(maths.grades).toHaveLength(4);
  });
});
