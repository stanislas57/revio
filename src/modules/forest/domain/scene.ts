/**
 * Where each tree stands in the scene. Pure and deterministic: the oldest tree is planted first, from the back of the
 * clearing to the front, and a new tree never moves the ones already there.
 */

export const SCENE_WIDTH = 360;
export const HORIZON = 118;
const ROW_HEIGHT = 34;
const FIRST_ROW = 58;
const PER_ROW = 6;
const MIN_ROWS = 3;
/** Order in which the places of a row are taken, so that a young forest looks scattered, not lined up. */
const PLACES = [2, 4, 0, 3, 5, 1] as const;

/** A stable number in [0, 1[ from a text (FNV-1a): the same tree always looks the same. */
export function seeded(key: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export type Spot = { x: number; y: number; scale: number };

/** The spot of the tree number `index` (0 = the oldest). */
export function spotFor(index: number, key: string): Spot {
  const row = Math.floor(index / PER_ROW);
  const place = PLACES[(index + row * 2) % PER_ROW]!;
  const cell = SCENE_WIDTH / PER_ROW;
  const shift = row % 2 === 0 ? -9 : 9;
  const x = cell * (place + 0.5) + shift + (seeded(key, 1) - 0.5) * 18;
  const y = HORIZON + FIRST_ROW + row * ROW_HEIGHT + (seeded(key, 2) - 0.5) * 12;
  // Nearer trees are a little bigger; the effect stops growing after a few rows.
  const scale = Math.min(1.18, 1 + row * 0.03) * (0.92 + seeded(key, 3) * 0.16);
  return { x: Math.min(SCENE_WIDTH - 22, Math.max(22, x)), y, scale };
}

export function sceneHeight(count: number): number {
  const rows = Math.max(MIN_ROWS, Math.ceil(count / PER_ROW) + 1);
  return HORIZON + FIRST_ROW + rows * ROW_HEIGHT;
}
