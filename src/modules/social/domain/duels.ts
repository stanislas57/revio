/** Duel wording (pure). The rules and scores live in migration 20261129180000_social_duels.sql. */

import type { Duel } from "../contracts";

export const DUEL_QUESTIONS = 5;

export type DuelPhase = "to_play" | "waiting" | "finished" | "expired";

export function duelPhase(
  d: Pick<Duel, "myAnswered" | "finishedAt" | "expiresAt">,
  now: Date = new Date(),
): DuelPhase {
  if (d.finishedAt) return "finished";
  if (new Date(d.expiresAt).getTime() <= now.getTime()) return "expired";
  return d.myAnswered < DUEL_QUESTIONS ? "to_play" : "waiting";
}

/** One sentence about the duel; `name` is the other player. Never shows a score the caller may not see. */
export function duelHeadline(d: Duel, name: string, now: Date = new Date()): string {
  switch (duelPhase(d, now)) {
    case "finished": {
      const mine = d.myScore;
      const theirs = d.otherScore ?? 0;
      if (mine > theirs) return `Tu as battu ${name}`;
      if (mine < theirs) return `${name} t'a battu·e`;
      return `Égalité avec ${name}`;
    }
    case "expired":
      return `Duel avec ${name} : temps écoulé`;
    case "waiting":
      return `En attente de ${name}`;
    case "to_play":
      return d.iChallenged ? `Ton duel contre ${name}` : `${name} te défie`;
  }
}

/** The duel to show beside the feed: one to play first, else the latest finished one. */
export function featuredDuel(duels: readonly Duel[], now: Date = new Date()): Duel | null {
  return (
    duels.find((d) => duelPhase(d, now) === "to_play") ??
    duels.find((d) => duelPhase(d, now) === "finished") ??
    null
  );
}
