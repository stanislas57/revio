import { Trophy } from "lucide-react";
import type { LeaderboardEntry } from "@/modules/gamification/contracts";
import { gapToNext, myEntry, rankLabel } from "../../domain/leaderboard";
import { userLabel } from "../../domain/names";

const nf = new Intl.NumberFormat("fr-FR");

/** Where I stand and what is missing to pass the person above. */
export function MyPosition({
  entries,
  periodLabel,
}: {
  entries: readonly LeaderboardEntry[];
  periodLabel: string;
}) {
  const me = myEntry(entries);
  if (!me) return null;
  const gap = gapToNext(entries);
  return (
    <section
      aria-labelledby="my-position-title"
      className="space-y-1 [border-radius:34px_28px_36px_30px/28px_36px_30px_34px] bg-revio-deep p-5 text-white"
    >
      <h2
        id="my-position-title"
        className="flex items-center gap-2 text-sm font-semibold text-revio-deep-text"
      >
        <Trophy className="size-4" aria-hidden /> Ta position
      </h2>
      <p className="mt-1 font-heading text-5xl font-extrabold">
        {rankLabel(me.rank)}{" "}
        <span className="text-base font-medium text-revio-deep-text">sur {entries.length}</span>
      </p>
      <p className="text-sm">
        {nf.format(me.weeklyXp)} XP · {periodLabel.toLowerCase()}
      </p>
      <p className="mt-2 inline-block rounded-full bg-revio-lime px-3 py-1 text-sm font-bold text-revio-midnight">
        {gap
          ? `Encore ${nf.format(gap.xp)} XP pour dépasser ${userLabel(gap.entry.user)}.`
          : "Tu es en tête du classement. Bravo !"}
      </p>
    </section>
  );
}
