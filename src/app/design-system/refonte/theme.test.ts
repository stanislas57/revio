import { describe, expect, it } from "vitest";
import { contrast, contrastPairs, THEMES } from "./theme";

describe("refonte theme", () => {
  it("measures the WCAG reference values", () => {
    expect(contrast("#000000", "#ffffff")).toBe(21);
    expect(contrast("#ffffff", "#ffffff")).toBe(1);
    expect(contrast("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });

  it.each(["light", "dark"] as const)("every pair of the %s theme reaches WCAG AA", (name) => {
    for (const p of contrastPairs(THEMES[name])) {
      expect(p.ratio, `${name}: ${p.label} (${p.fg} on ${p.bg})`).toBeGreaterThanOrEqual(p.min);
    }
  });

  it("keeps the background drift barely perceptible", () => {
    expect(contrast(THEMES.light.bgTop, THEMES.light.bgBottom)).toBeLessThan(1.1);
  });
});
