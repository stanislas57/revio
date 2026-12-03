import { BUILDINGS, type Building, type BuildingId } from "./catalog";

/**
 * How far the island has come (D-65): buildings built out of the catalogue, and the next one to aim for. Pure, so the
 * profile card and the island page say the same thing.
 */
export type IslandProgress = {
  built: number;
  total: number;
  /** 0 to 100. */
  percent: number;
  complete: boolean;
  /** The next building in the order they are offered, null when everything is built. */
  next: Building | null;
  /** XP still missing for `next` (0 when it can be built now). */
  missingXp: number;
  canBuildNext: boolean;
};

export function islandProgress(built: readonly BuildingId[], balance: number): IslandProgress {
  const total = BUILDINGS.length;
  const count = BUILDINGS.filter((b) => built.includes(b.id)).length;
  const next = BUILDINGS.find((b) => !built.includes(b.id)) ?? null;
  const missing = next ? Math.max(0, next.price - Math.max(0, balance)) : 0;
  return {
    built: count,
    total,
    percent: Math.round((count / total) * 100),
    complete: next === null,
    next,
    missingXp: missing,
    canBuildNext: next !== null && missing === 0,
  };
}

/** A short sentence for the next step, in French (tutoiement). */
export function nextStepText(p: IslandProgress): string {
  if (!p.next) return "Ton île est complète pour l'instant. Bravo !";
  if (p.canBuildNext) return `Tu peux construire : ${p.next.name} (${p.next.price} XP).`;
  return `Prochain : ${p.next.name}. Il te manque ${p.missingXp} XP.`;
}
