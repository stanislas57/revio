import { describe, expect, it } from "vitest";
import { pruneScenario, summarizeImports } from "./deletion";

describe("pruneScenario", () => {
  const removed = new Set(["maths"]);
  it("drops the hypotheses of a deleted subject", () => {
    expect(
      pruneScenario(
        {
          id: "s",
          hypotheses: [
            { subjectId: "maths", value: 12 },
            { subjectId: "svt", value: 14 },
          ],
        },
        removed,
      ),
    ).toEqual({ id: "s", action: "update", hypotheses: [{ subjectId: "svt", value: 14 }] });
  });
  it("deletes a scenario left with no hypothesis, keeps an untouched one", () => {
    expect(pruneScenario({ id: "s", hypotheses: [{ subjectId: "maths" }] }, removed).action).toBe("delete");
    expect(pruneScenario({ id: "s", hypotheses: [{ subjectId: "svt" }] }, removed).action).toBe("keep");
    expect(pruneScenario({ id: "s", hypotheses: "broken" }, removed).action).toBe("keep");
  });
});

describe("summarizeImports", () => {
  it("separates the subjects an import created from the grades it added to older ones", () => {
    const r = summarizeImports(
      [
        { id: "i1", createdAt: "2026-12-01T10:00:00Z" },
        { id: "i2", createdAt: "2026-12-20T10:00:00Z" },
      ],
      [
        { id: "a", name: "Maths", importId: null },
        { id: "b", name: "SVT", importId: "i1" },
      ],
      [
        { subjectId: "a", importId: null },
        { subjectId: "a", importId: "i1" },
        { subjectId: "a", importId: "i1" },
        { subjectId: "b", importId: "i1" },
        // Added by hand to the imported subject: it goes with it.
        { subjectId: "b", importId: null },
      ],
    );
    expect(r.map((x) => x.id)).toEqual(["i2", "i1"]);
    expect(r[1]).toEqual({
      id: "i1",
      createdAt: "2026-12-01T10:00:00Z",
      createdSubjects: [{ id: "b", name: "SVT", grades: 2 }],
      addedGrades: [{ subjectName: "Maths", grades: 2 }],
    });
    expect(r[0]!.createdSubjects).toEqual([]);
  });
});
