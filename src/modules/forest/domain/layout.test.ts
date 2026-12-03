import { describe, expect, it } from "vitest";
import { MAX_TREES } from "./catalog";
import { GRID_SIZE, PLOT_ORDER, paintOrder, plotCenter, plotOf } from "./layout";

describe("forest layout", () => {
  it("has one place per tree the clearing can hold, all different, all inside", () => {
    expect(GRID_SIZE * GRID_SIZE).toBe(MAX_TREES);
    expect(PLOT_ORDER).toHaveLength(MAX_TREES);
    expect(new Set(PLOT_ORDER.map((p) => `${p.row},${p.col}`)).size).toBe(MAX_TREES);
    for (const p of PLOT_ORDER) {
      expect(p.row).toBeGreaterThanOrEqual(0);
      expect(p.row).toBeLessThan(GRID_SIZE);
      expect(p.col).toBeGreaterThanOrEqual(0);
      expect(p.col).toBeLessThan(GRID_SIZE);
    }
  });
  it("plants from the middle outwards", () => {
    expect(plotOf(0)).toEqual({ row: 2, col: 2 });
    const d = (i: number) => Math.hypot(plotOf(i).row - 2, plotOf(i).col - 2);
    for (let i = 1; i < MAX_TREES; i++) expect(d(i)).toBeGreaterThanOrEqual(d(i - 1));
    expect(plotOf(MAX_TREES - 1)).toMatchObject({ row: expect.any(Number) });
  });
  it("keeps the first five trees together around the middle", () => {
    for (let i = 0; i < 5; i++)
      expect(Math.hypot(plotOf(i).row - 2, plotOf(i).col - 2)).toBeLessThanOrEqual(1);
  });
  it("never goes out of range for a strange index", () => {
    expect(plotOf(-3)).toEqual(plotOf(0));
    expect(plotOf(99)).toEqual(plotOf(MAX_TREES - 1));
  });
  it("projects the ground as a 2:1 diamond", () => {
    const a = plotCenter(0, 0);
    expect(plotCenter(0, 1).x - a.x).toBe(44);
    expect(plotCenter(0, 1).y - a.y).toBe(22);
    expect(plotCenter(1, 1).x).toBe(a.x);
    expect(plotCenter(1, 1).y - a.y).toBe(44);
  });
  it("paints the farthest places first", () => {
    const order = paintOrder();
    expect(order).toHaveLength(MAX_TREES);
    expect(order[0]).toEqual({ row: 0, col: 0 });
    expect(order[order.length - 1]).toEqual({ row: 4, col: 4 });
    const depths = order.map((p) => p.row + p.col);
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
  });
});
