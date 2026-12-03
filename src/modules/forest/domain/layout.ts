import { MAX_TREES } from "./catalog";

/**
 * Where the trees stand on the 5 × 5 clearing (D-69). A tree takes the next free place, from the middle outwards, so a
 * young forest is a compact grove and not scattered dots. Fixed and pure: the scene and its tests share it.
 */
export const GRID_SIZE = 5;

export type Plot = { row: number; col: number };

const CENTER = (GRID_SIZE - 1) / 2;

/** All 25 places in the order they are planted: nearest to the middle first, then row by row. */
export const PLOT_ORDER: readonly Plot[] = (() => {
  const plots: Plot[] = [];
  for (let row = 0; row < GRID_SIZE; row++)
    for (let col = 0; col < GRID_SIZE; col++) plots.push({ row, col });
  const d = (p: Plot) => Math.hypot(p.row - CENTER, p.col - CENTER);
  return plots.sort((a, b) => d(a) - d(b) || a.row - b.row || a.col - b.col);
})();

/** The place of the n-th tree planted (0 = the first one). */
export function plotOf(index: number): Plot {
  return PLOT_ORDER[Math.min(Math.max(0, index), MAX_TREES - 1)]!;
}

const HALF_W = 44;
const HALF_H = 22;
const ORIGIN = { x: 220, y: 70 };

/** Screen position of the centre of a place (isometric projection, 2:1). */
export function plotCenter(row: number, col: number): { x: number; y: number } {
  return { x: ORIGIN.x + (col - row) * HALF_W, y: ORIGIN.y + (col + row) * HALF_H };
}

export const TILE = { halfW: HALF_W, halfH: HALF_H };

/** All places, the farthest from the viewer first, so a tree in front hides what is behind it. */
export function paintOrder(): Plot[] {
  return [...PLOT_ORDER].sort((a, b) => a.row + a.col - (b.row + b.col) || a.row - b.row);
}
