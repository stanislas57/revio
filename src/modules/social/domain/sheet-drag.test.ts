import { describe, expect, it } from "vitest";
import { sheetOffset, shouldClose } from "./sheet-drag";

describe("sheetOffset", () => {
  it("follows the finger downwards", () => {
    expect(sheetOffset(0)).toBe(0);
    expect(sheetOffset(120)).toBe(120);
  });
  it("resists upwards, a few pixels at most", () => {
    expect(sheetOffset(-4)).toBeLessThan(0);
    expect(sheetOffset(-400)).toBe(-12);
  });
});

describe("shouldClose", () => {
  it("closes past 30 % of the height", () => {
    expect(shouldClose(250, 800, 0)).toBe(true);
    expect(shouldClose(200, 800, 0)).toBe(false);
  });
  it("closes on a quick flick, even short", () => {
    expect(shouldClose(40, 800, 1)).toBe(true);
  });
  it("never closes when pulled up", () => {
    expect(shouldClose(-10, 800, 2)).toBe(false);
  });
});
