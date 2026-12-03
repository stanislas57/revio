import { describe, expect, it } from "vitest";
import { bonusText, forestProgress, nextStepText } from "./progress";

const trees = (...costs: number[]) => costs.map((cost) => ({ cost }));

describe("forestProgress", () => {
  it("starts empty: aim for the cheapest tree", () => {
    const p = forestProgress([], 0);
    expect(p).toMatchObject({
      trees: 0,
      total: 25,
      percent: 0,
      full: false,
      plantedXp: 0,
      bonusPct: 0,
      missingXp: 40,
      canPlant: false,
    });
    expect(p.cheapest.id).toBe("fir");
    expect(p.toNextBonus).toBe(100);
  });
  it("adds up what was planted for the bonus, and says when a tree can be planted", () => {
    const p = forestProgress(trees(90, 90, 120), 45);
    expect(p).toMatchObject({
      trees: 3,
      percent: 12,
      plantedXp: 300,
      bonusPct: 3,
      canPlant: true,
      missingXp: 0,
    });
    expect(forestProgress(trees(90), 10).missingXp).toBe(30);
  });
  it("is full at 25 trees, and nothing more can be planted", () => {
    const p = forestProgress(trees(...Array(25).fill(40)), 1000);
    expect(p).toMatchObject({ trees: 25, percent: 100, full: true, canPlant: false });
  });
  it("does not count a negative balance as more missing XP", () => {
    expect(forestProgress([], -50).missingXp).toBe(40);
  });
});

describe("texts", () => {
  it("covers the three next steps", () => {
    expect(nextStepText(forestProgress([], 0))).toBe("Il te manque 40 XP pour planter un sapin.");
    expect(nextStepText(forestProgress([], 95))).toContain("Choisis-le");
    expect(nextStepText(forestProgress(trees(...Array(25).fill(40)), 0))).toContain("pleine");
  });
  it("tells how the bonus works, grows and tops out", () => {
    expect(bonusText(forestProgress([], 0))).toContain("100 XP plantés");
    expect(bonusText(forestProgress(trees(300), 0))).toContain("+3 %");
    expect(bonusText(forestProgress(trees(3000), 0))).toContain("le maximum");
  });
});
