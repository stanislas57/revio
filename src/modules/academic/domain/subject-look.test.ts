import { describe, expect, it } from "vitest";
import { gradeMood, subjectEmoji, TILE_HUES, tileHue } from "./subject-look";

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const c = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * c((n >> 16) & 255) + 0.7152 * c((n >> 8) & 255) + 0.0722 * c(n & 255);
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

describe("subjectEmoji", () => {
  it("guesses common subjects and falls back to books", () => {
    expect(subjectEmoji("Mathématiques")).toBe("📐");
    expect(subjectEmoji("Français")).toBe("📖");
    expect(subjectEmoji("Anglais LV1")).toBe("🌍");
    expect(subjectEmoji("SVT")).toBe("🧪");
    expect(subjectEmoji("Physique-Chimie")).toBe("⚗️");
    expect(subjectEmoji("Histoire-Géographie")).toBe("🏛️");
    expect(subjectEmoji("Atelier du mardi")).toBe("📚");
  });
});

describe("tile hues", () => {
  it("cycle by place", () => {
    expect(tileHue(0)).toBe(tileHue(4));
    expect(tileHue(1)).not.toBe(tileHue(0));
  });
  it("keep the text readable in both themes (4.5:1)", () => {
    for (const h of TILE_HUES) {
      expect(contrast(h.fg, h.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(h.fgDark, h.bgDark)).toBeGreaterThanOrEqual(4.5);
      expect(contrast("#0a3734", h.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast("#f4f1ff", h.bgDark)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("gradeMood", () => {
  it("goes from coral to lime with the grade (D-126)", () => {
    expect(gradeMood(8).fg).toBe("#9b3412");
    expect(gradeMood(10).fg).toBe("#12503d");
    expect(gradeMood(12).fg).toBe("#0d6150");
    expect(gradeMood(16).fg).toBe("#3f5a00");
  });
  it("keeps the text readable in both themes (4.5:1)", () => {
    for (const g of [8, 10, 12, 16].map(gradeMood)) {
      expect(contrast(g.fg, g.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(g.fgDark, g.bgDark)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
