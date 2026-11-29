import { describe, expect, it } from "vitest";
import { subjectToWork } from "./focus-subject";
import type { Subject } from "./types";

const subject = (id: string, value: number | null, extra: Partial<Subject> = {}): Subject => ({
  id,
  name: id,
  coefficient: 1,
  color: null,
  kind: null,
  teachingUnit: null,
  semester: null,
  targetAverage: null,
  archived: false,
  isTemplate: false,
  grades:
    value === null
      ? []
      : [
          {
            id,
            subjectId: id,
            label: null,
            value,
            maxValue: 20,
            coefficient: 1,
            gradedOn: null,
            kind: "other",
          },
        ],
  ...extra,
});

describe("subjectToWork", () => {
  it("picks the lowest average under its goal", () => {
    expect(subjectToWork([subject("a", 15), subject("b", 9), subject("c", 12)], 14)).toBe("b");
  });
  it("needs two subjects with an average", () => {
    expect(subjectToWork([subject("a", 9), subject("b", null)], 14)).toBeNull();
  });
  it("is none when every subject reaches its goal", () => {
    expect(subjectToWork([subject("a", 15), subject("b", 16)], 14)).toBeNull();
  });
  it("uses the goal of the subject before the overall one", () => {
    expect(subjectToWork([subject("a", 15, { targetAverage: 18 }), subject("b", 16)], 14)).toBe("a");
  });
  it("ignores archived and zero-coefficient subjects", () => {
    expect(
      subjectToWork(
        [
          subject("a", 5, { archived: true }),
          subject("b", 6, { coefficient: 0 }),
          subject("c", 12),
          subject("d", 13),
        ],
        14,
      ),
    ).toBe("c");
  });
});
