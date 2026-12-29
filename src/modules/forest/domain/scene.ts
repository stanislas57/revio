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

/** The farthest a tree can stand (its foot on the hills behind the meadow) and the side margins, in scene units. */
export const TOP_SPOT = HORIZON - 8;
/** The depth of field (D-117): the size of a tree at the far back, and how much it grows per row towards the front. */
const FAR_SCALE = 0.4;
const NEAR_STEP = 0.05;
const NEAR_MAX = 1.3;
const SIDE = 22;

/**
 * Keeps a place chosen by the owner (D-116) inside a scene of `height`: from the hills at the back to the front, not in
 * the sky, not cut on a side.
 * Rounded to a tenth, so a stored place does not carry noise from the pointer.
 */
export function clampSpot(x: number, y: number, height: number): { x: number; y: number } {
  const round = (n: number) => Math.round(n * 10) / 10;
  return {
    x: round(Math.min(SCENE_WIDTH - SIDE, Math.max(SIDE, x))),
    y: round(Math.min(height - 8, Math.max(TOP_SPOT, y))),
  };
}

/**
 * How big a tree is at the depth `y` (D-117): tiny on the hills at the back, the usual size on the first row of the
 * meadow (where the automatic forest starts), bigger towards the front. Continuous, so a dragged tree grows or shrinks
 * smoothly; the same tree keeps its own small variation (`seeded`).
 */
export function depthScale(y: number, key: string): number {
  const firstRow = HORIZON + FIRST_ROW;
  const depth =
    y <= firstRow
      ? FAR_SCALE + (1 - FAR_SCALE) * Math.max(0, (y - TOP_SPOT) / (firstRow - TOP_SPOT))
      : Math.min(NEAR_MAX, 1 + ((y - firstRow) / ROW_HEIGHT) * NEAR_STEP);
  return depth * (0.92 + seeded(key, 3) * 0.16);
}

/** The spot of a tree the owner moved: the place they chose (kept in the scene), at the size of its depth. */
export function spotAt(x: number, y: number, key: string, height: number): Spot {
  const c = clampSpot(x, y, height);
  return { x: c.x, y: c.y, scale: depthScale(c.y, key) };
}

/** Where each tree stands: the owner's place when there is one (D-116), otherwise the automatic one. */
export function placeTrees<T extends { sessionId: string }>(
  oldestFirst: readonly T[],
  spots: Readonly<Record<string, { x: number; y: number }>>,
  height: number,
): { tree: T; spot: Spot }[] {
  return oldestFirst
    .map((tree, i) => {
      const own = spots[tree.sessionId];
      return { tree, spot: own ? spotAt(own.x, own.y, tree.sessionId, height) : spotFor(i, tree.sessionId) };
    })
    .sort((a, b) => a.spot.y - b.spot.y);
}
