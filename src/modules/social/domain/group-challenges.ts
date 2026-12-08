/**
 * Challenges between groups (pure). Revio conventions, enforced by migration 20261208120000_group_challenges.sql:
 * 7 days, score = minutes published in the feed during the challenge divided by the number of members, no XP.
 */

export const CHALLENGE_DAYS = 7;
export const CHALLENGE_ANSWER_HOURS = 48;

export type ChallengeOutcome = "win" | "lose" | "tie";

/** Who leads (or won): the higher average per member; equal averages are a tie. */
export function challengeOutcome(myScore: number, otherScore: number): ChallengeOutcome {
  if (myScore === otherScore) return "tie";
  return myScore > otherScore ? "win" : "lose";
}

/** « Fin dans 3 j », « Fin dans 5 h », « Fin dans moins d'une heure ». */
export function endsInLabel(endsAt: string, now: number): string {
  const minutes = Math.max(0, Math.floor((Date.parse(endsAt) - now) / 60_000));
  if (minutes < 60) return "Fin dans moins d'une heure";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Fin dans ${hours} h`;
  return `Fin dans ${Math.ceil(hours / 24)} j`;
}

/** Width in percent of the two bars: the leader fills the bar, the other its share (both empty at 0). */
export function challengeBars(myScore: number, otherScore: number): [number, number] {
  const top = Math.max(myScore, otherScore);
  if (top <= 0) return [0, 0];
  return [(myScore / top) * 100, (otherScore / top) * 100];
}

/** A sentence for the result, from the point of view of the reader's group. */
export function outcomeText(outcome: ChallengeOutcome, finished: boolean): string {
  if (outcome === "tie") return finished ? "Égalité !" : "Égalité pour l'instant";
  if (outcome === "win") return finished ? "Votre groupe a gagné le défi !" : "Votre groupe mène";
  return finished ? "L'autre groupe a gagné cette fois." : "L'autre groupe mène";
}
