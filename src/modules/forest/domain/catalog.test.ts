import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MAX_TREES, SPECIES, SPECIES_IDS, speciesById } from "./catalog";

describe("catalogue", () => {
  it("lists every species id once, with a positive whole price", () => {
    expect(SPECIES.map((s) => s.id)).toEqual([...SPECIES_IDS]);
    for (const s of SPECIES) {
      expect(Number.isInteger(s.price) && s.price > 0).toBe(true);
      expect(s.name.length).toBeGreaterThan(0);
      expect(s.blurb.length).toBeGreaterThan(0);
    }
  });
  it("is offered from the cheapest to the dearest", () => {
    const prices = SPECIES.map((s) => s.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
  it("lets a first session plant something: the cheapest tree costs less than the 95 XP of a first 45 min session", () => {
    expect(SPECIES[0]!.price).toBeLessThanOrEqual(95);
  });
  it("finds a species by id", () => {
    expect(speciesById("cherry")?.price).toBe(150);
    expect(speciesById("baobab")).toBeUndefined();
  });
  it("has the same prices, ids and size as the database", () => {
    const sql = readFileSync("supabase/migrations/20261204100000_forest.sql", "utf8");
    for (const s of SPECIES) expect(sql).toContain(`when '${s.id}' then ${s.price}`);
    for (const id of SPECIES_IDS) expect(sql).toContain(`'${id}'`);
    expect(sql).toContain(`>= ${MAX_TREES} then`);
  });
});
