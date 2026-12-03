import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BONUS_CAP_PCT, bonusXp, villageBonusPct } from "./bonus";
import { BUILDING_IDS, BUILDINGS } from "./catalog";

describe("villageBonusPct", () => {
  it("is 0 with no building", () => {
    expect(villageBonusPct([])).toBe(0);
  });
  it("adds the buildings up", () => {
    expect(villageBonusPct(["cabin"])).toBe(3);
    expect(villageBonusPct(["cabin", "workshop"])).toBe(8);
    expect(villageBonusPct(["cabin", "workshop", "library"])).toBe(15);
  });
  it("is the cap with everything built", () => {
    expect(villageBonusPct([...BUILDING_IDS])).toBe(BONUS_CAP_PCT);
    expect(BONUS_CAP_PCT).toBe(25);
  });
  it("never goes above the cap, whatever is counted", () => {
    expect(villageBonusPct([...BUILDING_IDS, ...BUILDING_IDS])).toBe(25);
  });
  it("gives more to the dearer building", () => {
    const sorted = [...BUILDINGS].sort((a, b) => a.price - b.price).map((b) => b.bonusPct);
    expect(sorted).toEqual([...sorted].sort((a, b) => a - b));
    expect(new Set(sorted).size).toBe(sorted.length);
  });
});

describe("bonusXp", () => {
  it("rounds half up to the whole XP", () => {
    expect(bonusXp(45, 3)).toBe(1); // 1.35
    expect(bonusXp(45, 8)).toBe(4); // 3.6
    expect(bonusXp(45, 15)).toBe(7); // 6.75
    expect(bonusXp(45, 25)).toBe(11); // 11.25
    expect(bonusXp(10, 5)).toBe(1); // 0.5 rounds up
  });
  it("is 0 for a very short session with a small bonus, and for nothing", () => {
    expect(bonusXp(6, 3)).toBe(0);
    expect(bonusXp(0, 25)).toBe(0);
    expect(bonusXp(45, 0)).toBe(0);
    expect(bonusXp(-5, 10)).toBe(0);
  });
  it("is at most a quarter of the duration XP", () => {
    for (const d of [5, 17, 45, 90, 180]) expect(bonusXp(d, 25)).toBeLessThanOrEqual(Math.ceil(d / 4));
  });
});

describe("same rules as the database", () => {
  const sql = readFileSync("supabase/migrations/20261203120000_village_bonus.sql", "utf8");
  it("has the same percentage for every building", () => {
    for (const b of BUILDINGS) expect(sql).toContain(`when '${b.id}' then ${b.bonusPct}`);
  });
  it("has the same cap and the same rounding", () => {
    expect(sql).toContain(
      `least(${BONUS_CAP_PCT}, coalesce(sum(public.village_bonus_pct(v.building_id)), 0))`,
    );
    expect(sql).toContain("floor(dur * pct / 100.0 + 0.5)");
  });
});
