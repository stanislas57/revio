/**
 * Revio celebrations (D-78): one short, light burst when a step is accomplished. This module is pure: it says
 * whether a celebration may play and how big it is, so the rules can be tested without a browser.
 */

export const CELEBRATION_KINDS = ["session", "level", "goal", "grade", "exam", "quest", "kudos"] as const;
export type CelebrationKind = (typeof CELEBRATION_KINDS)[number];

export type CelebrationPreset = {
  /** Number of confetti pieces: small for everyday steps, bigger for rare ones. */
  particleCount: number;
  /** Spread angle in degrees. */
  spread: number;
  /** Second burst from the sides, only for rare milestones. */
  sideBursts: boolean;
};

/** Everyday steps stay discreet; a level up or a reached goal is rarer and gets a little more. */
export const CELEBRATION_PRESETS: Record<CelebrationKind, CelebrationPreset> = {
  grade: { particleCount: 30, spread: 60, sideBursts: false },
  exam: { particleCount: 30, spread: 60, sideBursts: false },
  kudos: { particleCount: 24, spread: 50, sideBursts: false },
  quest: { particleCount: 60, spread: 70, sideBursts: false },
  session: { particleCount: 70, spread: 70, sideBursts: false },
  goal: { particleCount: 90, spread: 80, sideBursts: true },
  level: { particleCount: 110, spread: 90, sideBursts: true },
};

/** The device setting « Célébrations » is stored under this key; "off" turns them off on this device. */
export const CELEBRATIONS_STORAGE_KEY = "revio-celebrations";

export type CelebrationContext = {
  /** `prefers-reduced-motion: reduce` from the system. */
  systemReducedMotion: boolean;
  /** Revio's own « Réduire les animations » (`html[data-motion="reduce"]`). */
  revioReducedMotion: boolean;
  /** The stored value of the « Célébrations » setting (null when never set). */
  storedSetting: string | null;
};

/** A celebration plays only when nothing asks for less motion and the user did not turn them off. */
export function celebrationAllowed(context: CelebrationContext): boolean {
  if (context.systemReducedMotion || context.revioReducedMotion) return false;
  return context.storedSetting !== "off";
}

/** The session recap celebrates a level up more than a finished session, and nothing below the minimum. */
export function sessionCelebrationKind(result: {
  belowMinimum: boolean;
  leveledUp: boolean;
}): CelebrationKind | null {
  if (result.belowMinimum) return null;
  return result.leveledUp ? "level" : "session";
}
