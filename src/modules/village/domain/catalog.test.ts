import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUILDING_IDS, BUILDINGS, buildingById } from "./catalog";

describe("catalogue", () => {
  it("lists every building id once, with a positive whole price", () => {
    expect(BUILDINGS.map((b) => b.id)).toEqual([...BUILDING_IDS]);
    for (const b of BUILDINGS) {
      expect(Number.isInteger(b.price) && b.price > 0).toBe(true);
      expect(b.name.length).toBeGreaterThan(0);
    }
  });
  it("gets dearer in the order it is offered", () => {
    const prices = BUILDINGS.map((b) => b.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
  it("first building costs about one session (a 45 min session with the daily goal earns 95 XP)", () => {
    expect(BUILDINGS[0]!.price).toBeLessThanOrEqual(95);
  });
  it("finds a building by id", () => {
    expect(buildingById("library")?.price).toBe(250);
    expect(buildingById("castle")).toBeUndefined();
  });

  it("has the same prices as the database function village_price (the database decides)", () => {
    const sql = readFileSync("supabase/migrations/20261203100000_village_purchases.sql", "utf8");
    for (const b of BUILDINGS) {
      expect(sql).toContain(`when '${b.id}' then ${b.price}`);
    }
    // And the same ids as the check constraint of the table.
    for (const id of BUILDING_IDS) expect(sql).toContain(`'${id}'`);
  });
});
