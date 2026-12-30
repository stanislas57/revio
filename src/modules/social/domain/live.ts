/**
 * Who counts as « en révision » for friends (D-19, D-140). A shared session is live while its tab sends a heartbeat
 * (every minute when visible). A locked phone stops the heartbeat, so a session with a planned duration, not paused,
 * also stays live until its planned end, plus a short grace. Pure, so the rule is tested.
 */

/** A heartbeat younger than this: the session is open on screen. */
export const ONLINE_WINDOW_MS = 3 * 60_000;
/** After the planned end, a locked phone still shows as revising this long (time to unlock and finish). */
export const LOCKED_GRACE_MS = 2 * 60_000;
/** The longest planned session (the database allows 600 min), plus the grace: how far back to look for heartbeats. */
export const LIVE_LOOKBACK_MS = 600 * 60_000 + LOCKED_GRACE_MS;

export type LiveTiming = {
  last_heartbeat_at: string;
  started_at: string;
  paused_at: string | null;
  paused_seconds: number;
  planned_minutes: number | null;
};

/** The heartbeat is recent: the session is open on screen right now (joining needs this, D-19). */
export function isOnScreen(row: Pick<LiveTiming, "last_heartbeat_at">, nowMs: number): boolean {
  return nowMs - Date.parse(row.last_heartbeat_at) <= ONLINE_WINDOW_MS;
}

/** On screen, or a running planned session whose end has not passed yet (the phone may simply be locked). */
export function isLive(row: LiveTiming, nowMs: number): boolean {
  if (isOnScreen(row, nowMs)) return true;
  if (row.planned_minutes === null || row.paused_at !== null) return false;
  const plannedEnd = Date.parse(row.started_at) + (row.paused_seconds + row.planned_minutes * 60) * 1000;
  return nowMs <= plannedEnd + LOCKED_GRACE_MS;
}
