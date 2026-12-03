import { describe, expect, it } from "vitest";
import { islandProgress, nextStepText } from "./progress";

describe("islandProgress", () => {
  it("starts empty: aim for the cabin", () => {
    const p = islandProgress([], 0);
    expect(p).toMatchObject({
      built: 0,
      total: 4,
      percent: 0,
      complete: false,
      missingXp: 90,
      canBuildNext: false,
    });
    expect(p.next?.id).toBe("cabin");
  });
  it("says what is missing for the next building, and when it can be built", () => {
    expect(islandProgress(["cabin"], 5).missingXp).toBe(145);
    const ready = islandProgress(["cabin"], 150);
    expect(ready.canBuildNext).toBe(true);
    expect(ready.missingXp).toBe(0);
    expect(ready.next?.id).toBe("workshop");
  });
  it("follows the order the buildings are offered in, whatever was built", () => {
    expect(islandProgress(["workshop"], 0).next?.id).toBe("cabin");
    expect(islandProgress(["cabin", "workshop"], 0).percent).toBe(50);
  });
  it("is complete with every building", () => {
    const p = islandProgress(["cabin", "workshop", "library", "fountain"], 12);
    expect(p).toMatchObject({
      built: 4,
      percent: 100,
      complete: true,
      next: null,
      missingXp: 0,
      canBuildNext: false,
    });
  });
  it("does not count a negative balance as more missing XP", () => {
    expect(islandProgress([], -50).missingXp).toBe(90);
  });
});

describe("nextStepText", () => {
  it("covers the three cases", () => {
    expect(nextStepText(islandProgress([], 0))).toBe("Prochain : Cabane. Il te manque 90 XP.");
    expect(nextStepText(islandProgress([], 95))).toBe("Tu peux construire : Cabane (90 XP).");
    expect(nextStepText(islandProgress(["cabin", "workshop", "library", "fountain"], 0))).toContain(
      "complète",
    );
  });
});
