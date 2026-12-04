import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ABANDON_WARNING, EARLY_STOP_GRACE_SECONDS, isEarlyStop } from "./stakes";

describe("isEarlyStop", () => {
  it("is never true for a free session (no planned time)", () => {
    expect(isEarlyStop(null, 100)).toBe(false);
    expect(isEarlyStop(undefined, 100)).toBe(false);
    expect(isEarlyStop(0, 100)).toBe(false);
  });
  it("is true before the planned time minus the grace", () => {
    expect(isEarlyStop(45, 0)).toBe(true);
    expect(isEarlyStop(45, 43 * 60)).toBe(true);
    expect(isEarlyStop(45, 44 * 60 - 1)).toBe(true);
  });
  it("is false from one minute before the end, and after it", () => {
    expect(isEarlyStop(45, 44 * 60)).toBe(false);
    expect(isEarlyStop(45, 45 * 60)).toBe(false);
    expect(isEarlyStop(45, 60 * 60)).toBe(false);
  });
  it("does not guess before the first tick", () => {
    expect(isEarlyStop(45, null)).toBe(false);
  });
  it("tells the person what is lost, and what is not", () => {
    expect(ABANDON_WARNING).toBe(
      "Ton arbre en cours va mourir et tu perds l'XP de cette séance. Ta forêt reste.",
    );
  });
  it("uses the same grace as the database function", () => {
    const sql = readFileSync("supabase/migrations/20261203110000_stop_early_session.sql", "utf8");
    expect(sql).toContain(`planned_minutes * 60 - ${EARLY_STOP_GRACE_SECONDS}`);
  });
});
