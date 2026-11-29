import { describe, expect, it } from "vitest";
import { calculateTargetGrade, MAX_CALCULATOR_GRADES } from "./target-calculator";

const onTwenty = (value: number, coefficient = 1) => ({ value, maxValue: 20, coefficient });

describe("calculateTargetGrade", () => {
  it("finds the grade needed (example shown on the page)", () => {
    // (8 + 11×2) / 3 = 10 ; (30 + 2g) / 5 = 12 → g = 15
    const { current, result } = calculateTargetGrade(
      [onTwenty(8), onTwenty(11, 2)],
      { maxValue: 20, coefficient: 2 },
      12,
    );
    expect(current).toBe(10);
    expect(result).toMatchObject({ status: "reachable", requiredValue: 15 });
  });

  it("works with no grade yet: the next grade is the whole average", () => {
    const { current, result } = calculateTargetGrade([], { maxValue: 20, coefficient: 1 }, 10);
    expect(current).toBeNull();
    expect(result).toMatchObject({ status: "reachable", requiredValue: 10 });
  });

  it("answers on the next grade's own scale", () => {
    // current 10/20 ; (10 + 20·g/10) / 2 = 12 → g = 7 on /10
    const { result } = calculateTargetGrade([onTwenty(10)], { maxValue: 10, coefficient: 1 }, 12);
    expect(result).toMatchObject({ status: "reachable", requiredValue: 7 });
  });

  it("rounds the needed grade up to the hundredth", () => {
    // (10 + 10 + g) / 3 = 11.1 → g = 13.3 (floating point must not round it to 13.31)
    const { result } = calculateTargetGrade(
      [onTwenty(10), onTwenty(10)],
      { maxValue: 20, coefficient: 1 },
      11.1,
    );
    expect(result).toMatchObject({ status: "reachable", requiredValue: 13.3 });
  });

  it("says when the target is already guaranteed", () => {
    const { result } = calculateTargetGrade([onTwenty(18, 5)], { maxValue: 20, coefficient: 1 }, 10);
    expect(result.status).toBe("guaranteed");
  });

  it("says when one grade cannot be enough", () => {
    const { result } = calculateTargetGrade([onTwenty(4, 3)], { maxValue: 20, coefficient: 1 }, 12);
    expect(result).toMatchObject({ status: "impossible", best: 8 });
  });

  it("says when the next grade has no weight", () => {
    const { result } = calculateTargetGrade([onTwenty(9)], { maxValue: 20, coefficient: 0 }, 10);
    expect(result).toEqual({ status: "no_effect", current: 9 });
  });

  it("rejects too many grades and an invalid target", () => {
    const many = Array.from({ length: MAX_CALCULATOR_GRADES + 1 }, () => onTwenty(10));
    expect(() => calculateTargetGrade(many, { maxValue: 20, coefficient: 1 }, 10)).toThrow(RangeError);
    expect(() => calculateTargetGrade([], { maxValue: 20, coefficient: 1 }, 21)).toThrow(RangeError);
  });
});
