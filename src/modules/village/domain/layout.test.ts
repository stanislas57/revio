import { describe, expect, it } from "vitest";
import { BUILDING_IDS } from "./catalog";
import { BUILDING_CELLS, cellCenter, DECOR_CELLS, GRID_SIZE, paintOrder } from "./layout";

describe("village layout", () => {
  it("gives every building its own cell inside the ground", () => {
    const seen = new Set<string>();
    for (const id of BUILDING_IDS) {
      const { row, col } = BUILDING_CELLS[id];
      expect(row).toBeGreaterThanOrEqual(0);
      expect(col).toBeGreaterThanOrEqual(0);
      expect(row).toBeLessThan(GRID_SIZE);
      expect(col).toBeLessThan(GRID_SIZE);
      seen.add(`${row},${col}`);
    }
    expect(seen.size).toBe(BUILDING_IDS.length);
  });
  it("projects the ground as a 2:1 diamond", () => {
    const a = cellCenter(0, 0);
    const right = cellCenter(0, 1);
    const down = cellCenter(1, 1);
    expect(right.x - a.x).toBe(52);
    expect(right.y - a.y).toBe(26);
    expect(down.x).toBe(a.x);
    expect(down.y - a.y).toBe(52);
  });
  it("paints the farthest cells first", () => {
    const order = paintOrder();
    expect(order).toHaveLength(GRID_SIZE * GRID_SIZE);
    expect(order[0]).toEqual({ row: 0, col: 0 });
    expect(order[order.length - 1]).toEqual({ row: 2, col: 2 });
    const depths = order.map((c) => c.row + c.col);
    expect(depths).toEqual([...depths].sort((a, b) => a - b));
  });

  it("keeps the decoration off the building cells, inside the ground, one thing per cell", () => {
    const taken = new Set(BUILDING_IDS.map((id) => `${BUILDING_CELLS[id].row},${BUILDING_CELLS[id].col}`));
    const seen = new Set<string>();
    for (const d of DECOR_CELLS) {
      const key = `${d.row},${d.col}`;
      expect(taken.has(key)).toBe(false);
      expect(seen.has(key)).toBe(false);
      expect(d.row).toBeLessThan(GRID_SIZE);
      expect(d.col).toBeLessThan(GRID_SIZE);
      seen.add(key);
    }
    // Every cell is either a building place or decorated: no bare patch.
    expect(taken.size + seen.size).toBe(GRID_SIZE * GRID_SIZE);
  });
});
