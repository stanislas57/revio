import { XP_RULES } from "@/modules/gamification/domain/xp";

/**
 * What is at stake when a session is stopped (D-66). A planned session (a countdown) earns XP only if it goes to its
 * end; stopped earlier it is abandoned: no XP for it, and NOTHING taken from the XP already earned, the purchases or
 * the forest. A free stopwatch session has no planned time, so « Terminer » always credits. The database decides
 * (`finish_study_session`, with its own clock); this pure rule only lets the screen say it before the click.
 */

/** The last minute before the planned time already counts as the end. Same figure as the SQL function. */
export const EARLY_STOP_GRACE_SECONDS = 60;

export function isEarlyStop(
  plannedMinutes: number | null | undefined,
  elapsedSeconds: number | null | undefined,
): boolean {
  if (!plannedMinutes || elapsedSeconds === null || elapsedSeconds === undefined) return false;
  return elapsedSeconds < plannedMinutes * 60 - EARLY_STOP_GRACE_SECONDS;
}

export const ABANDON_WARNING =
  "Ton arbre en cours va mourir et tu perds l'XP de cette séance. Ta forêt reste.";

/**
 * A free stopwatch session stopped before the minimum (XP_RULES.minSessionMinutes) is recorded but earns nothing: no
 * XP, no tree, no post and so no photo (`_finish_study_session_credit`, `below`). Asked before, so the end of the
 * session is never a silent surprise. A planned session has its own question (`isEarlyStop`).
 */
export function isTooShort(
  plannedMinutes: number | null | undefined,
  elapsedSeconds: number | null | undefined,
): boolean {
  if (plannedMinutes || elapsedSeconds === null || elapsedSeconds === undefined) return false;
  return elapsedSeconds < XP_RULES.minSessionMinutes * 60;
}

export const TOO_SHORT_WARNING = `Moins de ${XP_RULES.minSessionMinutes} min : pas d'XP, pas d'arbre et rien n'est publié. Ta séance sera quand même enregistrée.`;

/** Free stopwatch under the minimum: how long before the session earns XP and is posted, in whole minutes (≥ 1). */
export function minutesToMinimum(elapsedSeconds: number): number {
  return Math.max(1, Math.ceil((XP_RULES.minSessionMinutes * 60 - elapsedSeconds) / 60));
}
