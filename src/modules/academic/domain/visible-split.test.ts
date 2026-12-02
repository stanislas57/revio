import { describe, expect, it } from "vitest";
import { splitVisible } from "./visible-split";

describe("splitVisible", () => {
  it("has no rest for three items or fewer", () => {
    expect(splitVisible([], 3)).toEqual({ shown: [], rest: [] });
    expect(splitVisible([1, 2, 3], 3)).toEqual({ shown: [1, 2, 3], rest: [] });
  });
  it("puts the others in the rest, in order", () => {
    expect(splitVisible([1, 2, 3, 4, 5], 3)).toEqual({ shown: [1, 2, 3], rest: [4, 5] });
  });
  it("keeps the input untouched", () => {
    const list = [1, 2, 3, 4];
    splitVisible(list, 3);
    expect(list).toEqual([1, 2, 3, 4]);
  });
});
