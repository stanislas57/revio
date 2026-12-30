import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatMinutes } from "@/modules/focus/domain/format";
import type { WeeklyTimeRanking } from "../server/leaderboard";
import { UserAvatar } from "./user-avatar";

const SHOWN = 5;

/**
 * « Classement de la semaine » (D-129), on Amis: the time revised over 7 days, never the grades. The top five, and
 * the caller's own line when they are further down.
 */
export function TimeRankingCard({ ranking }: { ranking: WeeklyTimeRanking }) {
  if (ranking.length < 2) return null;
  const top = ranking.slice(0, SHOWN);
  const me = ranking.find((e) => e.isMe);
  const rows = me && !top.includes(me) ? [...top, me] : top;
  return (
    <section
      aria-labelledby="time-ranking-title"
      className="space-y-3 rounded-[28px] border-[1.5px] border-[#c9e8dc] bg-card p-4 dark:border-[#1d4a42]"
    >
      <div>
        <h2 id="time-ranking-title" className="font-heading text-lg font-extrabold">
          Classement de la semaine
        </h2>
        <p className="text-xs font-semibold text-revio-text-readable">Temps révisé sur 7 jours</p>
      </div>
      <ol aria-label="Classement au temps révisé" className="space-y-1.5">
        {rows.map((e) => (
          <li
            key={e.user.id}
            aria-label={`${e.rank}, ${e.isMe ? "toi" : e.user.name}, ${formatMinutes(e.minutes)}`}
            className={cn(
              "flex min-h-12 items-center gap-3 rounded-2xl px-3 py-1.5",
              e.isMe ? "bg-[#e3f2ed] font-bold dark:bg-[#173c36]" : "bg-transparent",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "w-6 text-center font-heading text-base font-black tabular-nums",
                e.rank === 1 ? "text-[#b8431c]" : "text-revio-text-readable",
              )}
            >
              {e.rank === 1 ? "🥇" : e.rank}
            </span>
            <UserAvatar user={e.user} className="size-8" />
            <span aria-hidden className="min-w-0 flex-1 truncate text-sm">
              {e.isMe ? "Toi" : e.user.name}
            </span>
            <span aria-hidden className="font-heading text-sm font-extrabold tabular-nums">
              {formatMinutes(e.minutes)}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-revio-text-readable">
        Les minutes des séances partagées avec tes amis. Jamais les notes.{" "}
        <Link
          href="/social/classement"
          className="font-semibold text-brand-text underline underline-offset-2"
        >
          Classement XP
        </Link>
      </p>
    </section>
  );
}
