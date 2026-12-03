import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BONUS_CAP_PCT, XP_PER_BONUS_POINT, bonusXp, forestBonusPct, xpToNextBonusPoint } from "./bonus";

describe("forestBonusPct", () => {
  it("is 0 with nothing planted, and below 100 XP", () => {
    expect(forestBonusPct(0)).toBe(0);
    expect(forestBonusPct(99)).toBe(0);
    expect(forestBonusPct(-5)).toBe(0);
  });
  it("is one point per 100 XP planted", () => {
    expect(forestBonusPct(100)).toBe(1);
    expect(forestBonusPct(300)).toBe(3);
    expect(forestBonusPct(1000)).toBe(10);
    expect(forestBonusPct(1099)).toBe(10);
  });
  it("never goes above the cap", () => {
    expect(forestBonusPct(2500)).toBe(BONUS_CAP_PCT);
    expect(forestBonusPct(1_000_000)).toBe(25);
  });
  it("does not care which trees were planted, only what they cost", () => {
    expect(forestBonusPct(40 * 5)).toBe(forestBonusPct(200));
  });
});

describe("xpToNextBonusPoint", () => {
  it("counts down to the next point, and ends at the cap", () => {
    expect(xpToNextBonusPoint(0)).toBe(100);
    expect(xpToNextBonusPoint(90)).toBe(10);
    expect(xpToNextBonusPoint(100)).toBe(100);
    expect(xpToNextBonusPoint(2500)).toBeNull();
  });
});

describe("bonusXp", () => {
  it("rounds half up to the whole XP", () => {
    expect(bonusXp(45, 3)).toBe(1); // 1.35
    expect(bonusXp(45, 8)).toBe(4); // 3.6
    expect(bonusXp(45, 25)).toBe(11); // 11.25
    expect(bonusXp(10, 5)).toBe(1); // 0.5 rounds up
  });
  it("is 0 for a very short session with a small bonus, and for nothing", () => {
    expect(bonusXp(45, 1)).toBe(0);
    expect(bonusXp(0, 25)).toBe(0);
    expect(bonusXp(45, 0)).toBe(0);
    expect(bonusXp(-5, 10)).toBe(0);
  });
  it("is at most a quarter of the duration XP", () => {
    for (const d of [5, 17, 45, 90, 180]) expect(bonusXp(d, 25)).toBeLessThanOrEqual(Math.ceil(d / 4));
  });
});

describe("same rules as the database", () => {
  const sql = readFileSync("supabase/migrations/20261204100000_forest.sql", "utf8");
  it("has the same cap, the same step and the same rounding", () => {
    expect(sql).toContain(`least(${BONUS_CAP_PCT}, coalesce(sum(t.cost), 0) / ${XP_PER_BONUS_POINT})`);
    expect(sql).toContain("floor(dur * pct / 100.0 + 0.5)");
  });
});
