import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LeaderboardEntry } from "@/modules/gamification/contracts";
import { userLabel } from "../../domain/names";

const nf = new Intl.NumberFormat("fr-FR");

/**
 * The top of the week's ranking (XP only), beside the feed: the design's « Ligue », made from what exists, the weekly
 * ranking between friends (no league, no promotion). « Toi » is written, so a row never relies on its colour alone.
 */
export function LeaderboardCard({
  entries,
  participation,
}: {
  entries: readonly LeaderboardEntry[];
  participation: "in" | "out";
}) {
  const top = entries.slice(0, 4);
  const me = entries.find((e) => e.isMe);
  // The caller is always shown, even outside the top, so the card answers « où j'en suis ? ».
  const rows = me && !top.some((e) => e.isMe) ? [...top.slice(0, 3), me] : top;
  return (
    <section
      aria-labelledby="board-title"
      className="flex flex-col gap-3 [border-radius:34px_26px_36px_28px/28px_34px_26px_36px] border bg-card px-5 py-[18px] text-left"
    >
      <div className="flex flex-col gap-0.5">
        <h2 id="board-title" className="font-heading text-xl font-bold">
          Classement de la semaine
        </h2>
        <span className="text-[13px] text-revio-text-readable">XP de la semaine</span>
      </div>
      {participation === "out" ? (
        <p className="text-sm text-revio-text-readable">
          Tu as quitté le classement. Tu peux y revenir dans la page.
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-revio-text-readable">Pas encore d&apos;XP cette semaine.</p>
      ) : (
        <ol className="flex flex-col gap-1.5">
          {rows.map((e) => (
            <li
              key={e.user.id}
              className={cn(
                "flex min-h-11 items-center gap-3 [border-radius:16px_14px_18px_14px] px-3.5 text-sm",
                e.isMe ? "bg-primary font-semibold text-primary-foreground" : "bg-brand-soft",
              )}
            >
              <span
                className="w-5 shrink-0 text-center font-bold tabular-nums"
                aria-label={`Place ${e.rank}`}
              >
                {e.rank}
              </span>
              <span className="min-w-0 flex-1 truncate">
                {userLabel(e.user)}
                {e.isMe && <span className="ml-2 text-xs font-bold">Toi</span>}
              </span>
              <span className="shrink-0 font-bold tabular-nums">{nf.format(e.weeklyXp)} XP</span>
            </li>
          ))}
        </ol>
      )}
      <Link
        href="/social/classement"
        className="flex min-h-11 items-center justify-center gap-1 rounded-full text-sm font-semibold text-brand-text outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        Voir tout le classement <ChevronRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}
