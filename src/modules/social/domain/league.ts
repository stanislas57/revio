/**
 * Weekly league (pure). Revio convention, not an official rule: the tier comes from the XP of the PREVIOUS week;
 * the league is the week's ranking between friends, with no strangers and no group draw.
 */

export const LEAGUE_TIERS = [
  { name: "Or", minXp: 1000 },
  { name: "Argent", minXp: 300 },
  { name: "Bronze", minXp: 0 },
] as const;

export type LeagueTier = (typeof LEAGUE_TIERS)[number]["name"];

export function leagueTier(previousWeekXp: number): LeagueTier {
  return LEAGUE_TIERS.find((t) => previousWeekXp >= t.minXp)?.name ?? "Bronze";
}

/**
 * Places gained since last week among the same people. Nothing to show without XP last week (the old place would
 * mean nothing) or when the place did not improve.
 */
export function placesGained(row: { rank: number; previousRank: number; previousXp: number }): number | null {
  const gained = row.previousRank - row.rank;
  return row.previousXp > 0 && gained > 0 ? gained : null;
}

/** « Fin dans 2 j » from the time left in the week; the last 24 hours say so. */
export function weekEndLabel(msLeft: number): string {
  return msLeft <= 86_400_000 ? "Dernier jour" : `Fin dans ${Math.ceil(msLeft / 86_400_000)} j`;
}
