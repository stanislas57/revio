import { describe, expect, it } from "vitest";
import { leagueTier, placesGained, weekEndLabel } from "./league";

describe("leagueTier", () => {
  it("follows the XP of the previous week", () => {
    expect(leagueTier(0)).toBe("Bronze");
    expect(leagueTier(299)).toBe("Bronze");
    expect(leagueTier(300)).toBe("Argent");
    expect(leagueTier(999)).toBe("Argent");
    expect(leagueTier(1000)).toBe("Or");
  });
});

describe("placesGained", () => {
  it("shows only a real improvement over a week with XP", () => {
    expect(placesGained({ rank: 3, previousRank: 5, previousXp: 40 })).toBe(2);
    expect(placesGained({ rank: 3, previousRank: 3, previousXp: 40 })).toBeNull();
    expect(placesGained({ rank: 3, previousRank: 1, previousXp: 40 })).toBeNull();
    expect(placesGained({ rank: 1, previousRank: 4, previousXp: 0 })).toBeNull();
  });
});

describe("weekEndLabel", () => {
  const day = 86_400_000;
  it("counts the days left", () => {
    expect(weekEndLabel(2 * day)).toBe("Fin dans 2 j");
    expect(weekEndLabel(day + 1)).toBe("Fin dans 2 j");
    expect(weekEndLabel(6.5 * day)).toBe("Fin dans 7 j");
    expect(weekEndLabel(day)).toBe("Dernier jour");
  });
});
