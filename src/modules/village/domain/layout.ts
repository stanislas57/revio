import type { BuildingId } from "./catalog";

/**
 * Where each building stands on the 3×3 isometric ground (row, column). Fixed: phase 1 has no free placement.
 * The fountain is in the middle; the others stand around it. Pure, so the scene and its tests share it.
 */
export const GRID_SIZE = 3;

export const BUILDING_CELLS: Readonly<Record<BuildingId, { row: number; col: number }>> = {
  cabin: { row: 0, col: 0 },
  workshop: { row: 0, col: 2 },
  library: { row: 2, col: 0 },
  fountain: { row: 1, col: 1 },
};

const HALF_W = 52;
const HALF_H = 26;
const ORIGIN = { x: 200, y: 70 };

/** Screen position of the centre of a ground cell (isometric projection, 2:1). */
export function cellCenter(row: number, col: number): { x: number; y: number } {
  return { x: ORIGIN.x + (col - row) * HALF_W, y: ORIGIN.y + (col + row) * HALF_H };
}

export const TILE = { halfW: HALF_W, halfH: HALF_H };

/** Cells in painting order: the farthest first, so a building in front hides what is behind it. */
export function paintOrder(): { row: number; col: number }[] {
  const cells: { row: number; col: number }[] = [];
  for (let row = 0; row < GRID_SIZE; row++)
    for (let col = 0; col < GRID_SIZE; col++) cells.push({ row, col });
  return cells.sort((a, b) => a.row + a.col - (b.row + b.col) || a.row - b.row);
}

/** What grows on the cells that hold no building: it makes the island look lived in. Fixed, like the buildings. */
export type DecorKind = "palm" | "rocks" | "flowers" | "bush" | "palm-small";

export const DECOR_CELLS: readonly { row: number; col: number; kind: DecorKind }[] = [
  { row: 0, col: 1, kind: "palm" },
  { row: 1, col: 0, kind: "rocks" },
  { row: 1, col: 2, kind: "bush" },
  { row: 2, col: 1, kind: "flowers" },
  { row: 2, col: 2, kind: "palm-small" },
];
