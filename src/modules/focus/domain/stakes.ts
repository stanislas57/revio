/**
 * What is at stake when a session is stopped (D-66). A planned session (a countdown) earns XP only if it goes to its
 * end; stopped earlier it is abandoned: no XP for it, and NOTHING taken from the XP already earned, the purchases or
 * the village. A free stopwatch session has no planned time, so « Terminer » always credits. The database decides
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
