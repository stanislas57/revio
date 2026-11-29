import { describe, expect, it } from "vitest";
import { createSheetSchema, estimatedMinutes, reviewMessage, sheetSummary } from "./sheets";

const card = { front: "Dérivée de x² ?", back: "2x" };

describe("createSheetSchema", () => {
  it("accepts a title, an optional subject and cards", () => {
    expect(
      createSheetSchema.safeParse({ title: "Les dérivées", subjectLabel: "", cards: [card] }).success,
    ).toBe(true);
  });

  it("rejects a short title, no card, an empty side, too many cards and links", () => {
    const base = { title: "Les dérivées", subjectLabel: "", cards: [card] };
    for (const bad of [
      { ...base, title: "ab" },
      { ...base, cards: [] },
      { ...base, cards: [{ front: "q", back: "  " }] },
      { ...base, cards: Array.from({ length: 51 }, () => card) },
      { ...base, cards: [{ front: "q", back: "voir www.x.test" }] },
      { ...base, subjectLabel: "discord.gg/x" },
    ]) {
      expect(createSheetSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("display", () => {
  it("estimates the time and words the summary", () => {
    expect(estimatedMinutes(18)).toBe(9);
    expect(estimatedMinutes(1)).toBe(1);
    expect(sheetSummary({ subjectLabel: "Maths", cardCount: 18, reviews: 7 })).toBe(
      "Maths · 18 cartes · environ 9 min · révisée par 7 amis",
    );
    expect(sheetSummary({ subjectLabel: null, cardCount: 1, reviews: 0 })).toBe("1 carte · environ 1 min");
  });

  it("has a sentence for every outcome", () => {
    for (const o of ["rewarded", "own", "short_sheet", "already", "daily_cap"] as const) {
      expect(reviewMessage(o)).toContain("Fiche révisée");
    }
  });
});
