/**
 * The forest bonus (D-69): +1 % of the duration XP of every finished session for every 100 XP planted, at most 25 %,
 * rounded half up to the whole XP. The species are cosmetic: 1,000 XP planted give +10 % whatever the trees are. The
 * database decides (`forest_bonus_pct_for`, `finish_study_session`); this pure copy only serves the display, and a test
 * keeps it in step. Nothing is produced while away: the bonus exists only on a finished session.
 */
export const BONUS_CAP_PCT = 25;
export const XP_PER_BONUS_POINT = 100;

/** The bonus in percent for `plantedXp` XP spent on trees (the price paid, not the number of trees). */
export function forestBonusPct(plantedXp: number): number {
  if (!Number.isFinite(plantedXp) || plantedXp <= 0) return 0;
  return Math.min(BONUS_CAP_PCT, Math.floor(plantedXp / XP_PER_BONUS_POINT));
}

/** XP of bonus for `durationXp` of duration XP: half up, never negative. */
export function bonusXp(durationXp: number, pct: number): number {
  if (!Number.isFinite(durationXp) || !Number.isFinite(pct) || durationXp <= 0 || pct <= 0) return 0;
  return Math.floor((durationXp * pct) / 100 + 0.5);
}

/** XP still to plant for the bonus to go up by one point; null at the cap. */
export function xpToNextBonusPoint(plantedXp: number): number | null {
  if (forestBonusPct(plantedXp) >= BONUS_CAP_PCT) return null;
  return XP_PER_BONUS_POINT - (Math.max(0, Math.floor(plantedXp)) % XP_PER_BONUS_POINT);
}
