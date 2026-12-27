import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio, PAGE_BACKGROUND } from "./page-background";

describe("the page background (D-90)", () => {
  it("measures like the WCAG reference", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBe(21);
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });

  it.each(["light", "dark"] as const)(
    "keeps every text readable (AA) from the top to the bottom, %s theme",
    (name) => {
      const t = PAGE_BACKGROUND[name];
      for (const bg of [t.top, t.bottom]) {
        for (const fg of [t.text, t.muted, t.brandText]) {
          expect(contrastRatio(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    },
  );

  it("drifts only slightly, and globals.css uses the same values", () => {
    expect(contrastRatio(PAGE_BACKGROUND.light.top, PAGE_BACKGROUND.light.bottom)).toBeLessThan(1.1);
    const css = readFileSync("src/app/globals.css", "utf8");
    for (const t of Object.values(PAGE_BACKGROUND)) {
      expect(css).toContain(`${t.top} 0%`);
      expect(css).toContain(`${t.bottom} 100%`);
    }
  });
});
