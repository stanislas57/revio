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

describe("refonte demo forest", () => {
  it("plants the tree of the current Revio rules", async () => {
    const { treeFor } = await import("./data");
    expect(treeFor(5)).toBeNull();
    expect(treeFor(10)).toBe("pousse");
    expect(treeFor(25)).toBe("arbuste");
    expect(treeFor(60)).toBe("arbre");
  });
  it("suggests the subject furthest below its target", async () => {
    const { suggestedSubject } = await import("./data");
    expect(suggestedSubject(DEMO_SUBJECTS)?.id).toBe("svt");
  });
});
