/**
 * « Focus engagé » (D-68): inside the app only, with no system blocking. While a session runs, Revio keeps the screen on
 * where the browser allows it, and tells the person when they come back after leaving the app or the tab. It never
 * penalises: no XP is lost for leaving (the only price of stopping is the one of D-66), and nothing is sent anywhere.
 * Pure, so the rule and the sentence are tested.
 */

/** Shorter than this, a glance away (a notification pulled down) is not worth a message. */
export const AWAY_MIN_SECONDS = 5;

export function awaySeconds(leftAtMs: number, backAtMs: number): number {
  return Math.max(0, Math.floor((backAtMs - leftAtMs) / 1000));
}

/** « 45 s », « 1 min 20 », « 12 min », « 1 h 05 ». */
export function formatAway(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const rest = s % 60;
  if (m < 60) return rest === 0 ? `${m} min` : `${m} min ${String(rest).padStart(2, "0")}`;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h} h ${String(mm).padStart(2, "0")}`;
}

/** The message shown on return, or null when the absence was too short to mention. */
export function awayMessage(seconds: number): string | null {
  if (seconds < AWAY_MIN_SECONDS) return null;
  // Neutral (D-140): a locked phone is no fault, the browser cannot tell it from leaving the app.
  return `Te revoilà ! Ta séance a continué pendant ${formatAway(seconds)}.`;
}
