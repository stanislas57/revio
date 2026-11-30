import { describe, expect, it } from "vitest";
import { copiesFor, FLICK_HALF_LIFE_MS, flickSpeed, inertia, wrapScroll } from "./auto-strip-math";

describe("copiesFor", () => {
  it("is at least three, and fills a wide screen with one more on each side", () => {
    expect(copiesFor(375, 700)).toBe(3);
    expect(copiesFor(1440, 700)).toBe(5); // 1440 / 700 = 2.06 → 3 + 2
    expect(copiesFor(1440, 0)).toBe(3);
  });
});

describe("wrapScroll", () => {
  it("keeps the position in the second set by whole sets", () => {
    expect(wrapScroll(700, 700)).toBe(700);
    expect(wrapScroll(1399, 700)).toBe(1399);
    expect(wrapScroll(1400, 700)).toBe(700);
    expect(wrapScroll(2100, 700)).toBe(700);
    expect(wrapScroll(650, 700)).toBe(1350);
    expect(wrapScroll(-20, 700)).toBe(1380);
  });
  it("does nothing without a measured width", () => {
    expect(wrapScroll(123, 0)).toBe(123);
  });
});

describe("flick", () => {
  it("scrolls the other way than the pointer", () => {
    expect(
      flickSpeed([
        [0, 100],
        [100, 50],
      ]),
    ).toBe(500);
    expect(
      flickSpeed([
        [0, 50],
        [100, 100],
      ]),
    ).toBe(-500);
    expect(flickSpeed([[0, 50]])).toBe(0);
    expect(
      flickSpeed([
        [10, 50],
        [10, 80],
      ]),
    ).toBe(0);
  });
  it("slows down and stops", () => {
    expect(inertia(1000, FLICK_HALF_LIFE_MS)).toBeCloseTo(500, 5);
    let v = 1000;
    for (let i = 0; i < 400 && v !== 0; i++) v = inertia(v, 16);
    expect(v).toBe(0);
    expect(inertia(-1000, FLICK_HALF_LIFE_MS)).toBeCloseTo(-500, 5);
  });
});
