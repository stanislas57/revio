import { cn } from "@/lib/utils";
import { cardRadius } from "@/components/revio/organic-radius";
import type { LeaderboardEntry } from "@/modules/gamification/contracts";
import { userLabel } from "../../domain/names";
import { UserAvatar } from "../user-avatar";

const nf = new Intl.NumberFormat("fr-FR");

/** Row backgrounds in turn: lilac, outlined, blush, outlined. */
const TINTS = [
  "bg-revio-lilac",
  "border-[1.5px] border-revio-lilac-line bg-card",
  "bg-revio-blush",
  "border-[1.5px] border-revio-lilac-line bg-card",
] as const;

/**
 * Everyone after the podium, as organic cards with a bar of their XP against the leader's. "Toi" is written and ringed in
 * magenta, so the row does not rely on its colour alone.
 */
export function RankingList({
  entries,
  leaderXp,
}: {
  entries: readonly LeaderboardEntry[];
  /** XP of the first of the whole ranking (the bars are relative to it); the list's own best when omitted. */
  leaderXp?: number;
}) {
  if (entries.length === 0) return null;
  const top = Math.max(1, leaderXp ?? Math.max(...entries.map((e) => e.weeklyXp)));
  return (
    <ol start={entries[0]?.rank} aria-label="Suite du classement" className="space-y-3">
      {entries.map((e, i) => (
        <li
          key={e.user.id}
          style={cardRadius(i)}
          className={cn(
            "flex min-h-16 items-center gap-3 px-4 py-3",
            e.isMe
              ? "bg-card text-foreground shadow-[0_0_0_2px_var(--revio-social)]"
              : TINTS[i % TINTS.length],
          )}
        >
          <span
            className="grid size-10 shrink-0 place-items-center rounded-full bg-background/80 font-heading text-lg font-extrabold tabular-nums"
            aria-label={`Place ${e.rank}`}
          >
            {e.rank}
          </span>
          <UserAvatar user={e.user} className="size-11" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold break-words">
              {userLabel(e.user)}
              {e.isMe && <span className="ml-2 text-xs font-semibold text-revio-social-text">Toi</span>}
            </span>
            <span aria-hidden className="mt-1 block h-2 rounded-full bg-background/70">
              <span
                className={cn("block h-2 rounded-full", e.isMe ? "bg-revio-social" : "bg-primary")}
                style={{ width: `${Math.max(4, Math.round((e.weeklyXp / top) * 100))}%` }}
              />
            </span>
          </span>
          <span className="shrink-0 font-heading text-base font-bold tabular-nums">
            {nf.format(e.weeklyXp)} XP
          </span>
        </li>
      ))}
    </ol>
  );
}
