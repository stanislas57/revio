import { BUILDINGS, type BuildingId } from "./catalog";

/**
 * The village bonus (D-67): each building built adds a percentage to the XP of DURATION of every finished session,
 * at most 25 % in all, rounded half up to the whole XP. The database decides (`village_bonus_pct`,
 * `village_bonus_pct_for`, `finish_study_session`); this pure copy only serves the display, and a test keeps it in step.
 * Nothing is produced while away: the bonus exists only on a finished session.
 */
export const BONUS_CAP_PCT = 25;

export function villageBonusPct(built: readonly BuildingId[]): number {
  const sum = BUILDINGS.filter((b) => built.includes(b.id)).reduce((n, b) => n + b.bonusPct, 0);
  return Math.min(BONUS_CAP_PCT, sum);
}

/** XP of bonus for `durationXp` of duration XP: half up, never negative. */
export function bonusXp(durationXp: number, pct: number): number {
  if (!Number.isFinite(durationXp) || !Number.isFinite(pct) || durationXp <= 0 || pct <= 0) return 0;
  return Math.floor((durationXp * pct) / 100 + 0.5);
}
