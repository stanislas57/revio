import { describe, expect, it } from "vitest";
import { bigDuration } from "./big-duration";

describe("bigDuration", () => {
  it("writes minutes with a prime, hours with h", () => {
    expect(bigDuration(30)).toBe("30′");
    expect(bigDuration(60)).toBe("1 h");
    expect(bigDuration(70)).toBe("1 h 10");
    expect(bigDuration(125)).toBe("2 h 05");
  });
});
