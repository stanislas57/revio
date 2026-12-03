import { MAX_TREES, SPECIES, type Species } from "./catalog";
import { BONUS_CAP_PCT, forestBonusPct, xpToNextBonusPoint } from "./bonus";

/**
 * How far the forest has come (D-69): trees planted out of the 25 places, the bonus they pay, and the next step. Pure, so
 * the profile card and the forest page say the same thing.
 */
export type ForestProgress = {
  trees: number;
  total: number;
  /** 0 to 100. */
  percent: number;
  full: boolean;
  plantedXp: number;
  bonusPct: number;
  /** XP still to plant for one more point of bonus, null at the cap. */
  toNextBonus: number | null;
  /** The cheapest tree, the next one to aim for when nothing is affordable yet. */
  cheapest: Species;
  missingXp: number;
  canPlant: boolean;
};

export function forestProgress(trees: readonly { cost: number }[], balance: number): ForestProgress {
  const plantedXp = trees.reduce((n, t) => n + t.cost, 0);
  const cheapest = SPECIES[0]!;
  const missing = Math.max(0, cheapest.price - Math.max(0, balance));
  const full = trees.length >= MAX_TREES;
  return {
    trees: trees.length,
    total: MAX_TREES,
    percent: Math.round((Math.min(trees.length, MAX_TREES) / MAX_TREES) * 100),
    full,
    plantedXp,
    bonusPct: forestBonusPct(plantedXp),
    toNextBonus: xpToNextBonusPoint(plantedXp),
    cheapest,
    missingXp: missing,
    canPlant: !full && missing === 0,
  };
}

/** A short sentence for the next step, in French (tutoiement). */
export function nextStepText(p: ForestProgress): string {
  if (p.full) return "Ta clairière est pleine : quelle forêt !";
  if (p.canPlant) return "Tu as de quoi planter un arbre. Choisis-le !";
  return `Il te manque ${p.missingXp} XP pour planter un ${p.cheapest.name.toLowerCase()}.`;
}

/** The bonus in words: « Ta forêt te rapporte +3 % d'XP… » */
export function bonusText(p: ForestProgress): string {
  if (p.bonusPct === 0)
    return "Plante des arbres : chaque tranche de 100 XP plantés ajoute +1 % d'XP à tes séances.";
  if (p.bonusPct >= BONUS_CAP_PCT)
    return `Ta forêt te rapporte +${BONUS_CAP_PCT} % d'XP à chaque séance : le maximum !`;
  return `Ta forêt te rapporte +${p.bonusPct} % d'XP à chaque séance terminée (maximum ${BONUS_CAP_PCT} %).`;
}
