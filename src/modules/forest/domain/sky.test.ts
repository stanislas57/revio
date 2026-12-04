import { describe, expect, it } from "vitest";
import { skyFeatures, skyPhase } from "./sky";

describe("skyPhase", () => {
  it("follows the local hour through the day", () => {
    expect(skyPhase(0)).toBe("night");
    expect(skyPhase(5)).toBe("night");
    expect(skyPhase(6)).toBe("dawn");
    expect(skyPhase(7)).toBe("dawn");
    expect(skyPhase(8)).toBe("day");
    expect(skyPhase(13)).toBe("day");
    expect(skyPhase(18)).toBe("day");
    expect(skyPhase(19)).toBe("dusk");
    expect(skyPhase(20)).toBe("dusk");
    expect(skyPhase(21)).toBe("night");
    expect(skyPhase(23)).toBe("night");
  });

  it("ignores minutes and wraps out-of-range hours", () => {
    expect(skyPhase(7.99)).toBe("dawn");
    expect(skyPhase(24)).toBe("night");
    expect(skyPhase(-1)).toBe("night");
  });
});

describe("skyFeatures", () => {
  it("shows stars at dusk and night, fireflies and the moon only at night", () => {
    expect(skyFeatures("day")).toEqual({ stars: false, fireflies: false, moon: false });
    expect(skyFeatures("dawn")).toEqual({ stars: false, fireflies: false, moon: false });
    expect(skyFeatures("dusk")).toEqual({ stars: true, fireflies: false, moon: false });
    expect(skyFeatures("night")).toEqual({ stars: true, fireflies: true, moon: true });
  });
});
