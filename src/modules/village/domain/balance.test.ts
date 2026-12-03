import { describe, expect, it } from "vitest";
import { canAfford, missingXp, spendableXp } from "./balance";

describe("spendableXp", () => {
  it("is what was earned minus what was spent", () => {
    expect(spendableXp(500, 90)).toBe(410);
    expect(spendableXp(95, 0)).toBe(95);
  });
  it("never goes below zero", () => {
    expect(spendableXp(50, 90)).toBe(0);
  });
});

describe("canAfford / missingXp", () => {
  it("accepts an exact balance", () => {
    expect(canAfford(90, 90)).toBe(true);
    expect(missingXp(90, 90)).toBe(0);
  });
  it("refuses a short balance and says how much is missing", () => {
    expect(canAfford(89, 90)).toBe(false);
    expect(missingXp(89, 90)).toBe(1);
  });
  it("refuses nonsense", () => {
    expect(canAfford(Number.NaN, 90)).toBe(false);
    expect(canAfford(100, 0)).toBe(false);
    expect(canAfford(100, -5)).toBe(false);
  });
});
