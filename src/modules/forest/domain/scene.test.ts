import { describe, expect, it } from "vitest";
import { HORIZON, sceneHeight, SCENE_WIDTH, seeded, spotFor } from "./scene";

const many = Array.from({ length: 200 }, (_, i) => spotFor(i, `s${i}`));

describe("the forest scene", () => {
  it("gives the same spot to the same tree, whatever is planted after it", () => {
    expect(spotFor(3, "abc")).toEqual(spotFor(3, "abc"));
    expect(seeded("abc")).toBe(seeded("abc"));
  });

  it("keeps every tree inside the scene, on the ground", () => {
    for (const [i, spot] of many.entries()) {
      expect(spot.x).toBeGreaterThanOrEqual(22);
      expect(spot.x).toBeLessThanOrEqual(SCENE_WIDTH - 22);
      expect(spot.y).toBeGreaterThan(HORIZON);
      expect(spot.y).toBeLessThan(sceneHeight(i + 1));
    }
  });

  it("scatters the first trees over different places", () => {
    const first = many.slice(0, 6).map((s) => Math.floor(s.x / 60));
    expect(new Set(first).size).toBeGreaterThanOrEqual(4);
  });

  it("grows with the forest", () => {
    expect(sceneHeight(0)).toBe(sceneHeight(11));
    expect(sceneHeight(120)).toBeGreaterThan(sceneHeight(30));
  });
});
