import { describe, expect, it } from "vitest";
import {
  clampSpot,
  depthScale,
  HORIZON,
  placeTrees,
  sceneHeight,
  SCENE_WIDTH,
  seeded,
  spotAt,
  spotFor,
  TOP_SPOT,
} from "./scene";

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

describe("a forest arranged by its owner (D-116)", () => {
  const h = sceneHeight(6);

  it("keeps a dragged tree in the meadow: not in the sky, not cut on a side, not under the scene", () => {
    expect(clampSpot(-40, 10, h)).toEqual({ x: 22, y: TOP_SPOT });
    expect(clampSpot(900, 9999, h)).toEqual({ x: SCENE_WIDTH - 22, y: h - 8 });
    expect(clampSpot(120.04, 200.06, h)).toEqual({ x: 120, y: 200.1 });
  });

  it("makes a tree dragged to the front a little bigger than one at the back", () => {
    expect(spotAt(100, h - 10, "t", h).scale).toBeGreaterThan(spotAt(100, TOP_SPOT, "t", h).scale);
  });

  it("uses the owner's place when there is one, the automatic one otherwise, and draws the back first", () => {
    const trees = [{ sessionId: "a" }, { sessionId: "b" }, { sessionId: "c" }];
    const placed = placeTrees(trees, { c: { x: 40, y: TOP_SPOT } }, h);
    const c = placed.find((p) => p.tree.sessionId === "c")!;
    expect(c.spot.x).toBe(40);
    expect(c.spot.y).toBe(TOP_SPOT);
    expect(placed.find((p) => p.tree.sessionId === "a")!.spot).toEqual(spotFor(0, "a"));
    expect(placed[0]!.tree.sessionId).toBe("c");
    const ys = placed.map((p) => p.spot.y);
    expect([...ys].sort((x, y) => x - y)).toEqual(ys);
  });

  it("gives depth of field: tiny on the hills at the back, the usual size on the first row, bigger in front (D-117)", () => {
    const first = HORIZON + 58;
    const at = (y: number) => depthScale(y, "same");
    expect(at(TOP_SPOT) / at(first)).toBeCloseTo(0.4, 5);
    expect(TOP_SPOT).toBeLessThan(HORIZON);
    expect(at(first + 34 * 4) / at(first)).toBeCloseTo(1.2, 5);
    expect(at(first + 34 * 40) / at(first)).toBeCloseTo(1.3, 5);
    // Smooth: no jump when a dragged tree crosses the first row.
    expect(Math.abs(at(first - 0.5) - at(first + 0.5))).toBeLessThan(0.01);
    for (let y = TOP_SPOT; y < first + 200; y += 5) expect(at(y + 5)).toBeGreaterThanOrEqual(at(y));
  });
});
