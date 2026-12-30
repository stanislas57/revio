import { describe, expect, it } from "vitest";
import { companionsLine, growthLine } from "./companions";

describe("companionsLine", () => {
  it("says nothing without friends", () => {
    expect(companionsLine([])).toBeNull();
    expect(companionsLine(["  "])).toBeNull();
  });
  it("names one or two friends, then counts", () => {
    expect(companionsLine(["Tom"])).toBe("Tom révise avec toi 👊");
    expect(companionsLine(["Tom", "Léa"])).toBe("Tom et Léa révisent avec toi 👊");
    expect(companionsLine(["Tom", "Léa", "Inès"])).toBe("Tom et 2 amis révisent avec toi 👊");
  });
  it("counts a friend once", () => {
    expect(companionsLine(["Tom", "Tom"])).toBe("Tom révise avec toi 👊");
  });
});

describe("growthLine", () => {
  it("follows the share of the planned time", () => {
    expect(growthLine(null)).toBe("Ton arbre pousse avec toi 🌱");
    expect(growthLine(0.1)).toBe("Ton arbre commence à pousser 🌱");
    expect(growthLine(0.5)).toBe("Ton arbre grandit, continue 💪");
    expect(growthLine(0.85)).toBe("Ton arbre a presque fini de pousser");
    expect(growthLine(1)).toBe("Temps atteint : termine pour planter ton arbre 🌳");
  });
});
