import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { League } from "../contracts";
import { userLabel } from "../domain/names";

const nf = new Intl.NumberFormat("fr-FR");

/** The medal of the tier (D-102): decorative, the tier is written next to it. */
const MEDAL = { Bronze: "🥉", Argent: "🥈", Or: "🥇" } as const;

/**
 * The weekly league as in the design: the tier, the days left and the top of the week's ranking between friends
 * (XP only), with the places gained. « Toi » is written, so a row never relies on its colour alone.
 */
export function LeagueCard({ league }: { league: League }) {
  const { entries, participation } = league;
  const top = entries.slice(0, 4);
  const me = entries.find((e) => e.isMe);
  // The caller is always shown, even outside the top, so the card answers « où j'en suis ? ».
  const rows = me && !top.some((e) => e.isMe) ? [...top.slice(0, 3), me] : top;
  return (
    <section
      aria-labelledby="league-title"
      className="relative flex flex-col gap-3 overflow-hidden [border-radius:34px_26px_36px_28px/28px_34px_26px_36px] bg-[linear-gradient(150deg,#14806b_0%,#137c58_100%)] p-5 text-left text-white shadow-[0_20px_40px_-22px_rgba(20,128,107,0.85)]"
    >
      {/* D-102: in colour — blue to violet, a lime bubble, my row in lime. */}
      <span aria-hidden className="absolute -top-12 -right-10 size-36 rounded-full bg-revio-lime/20" />
      <div className="relative flex items-center justify-between gap-2">
        <h2 id="league-title" className="flex items-center gap-2 font-heading text-lg font-bold">
          <span
            aria-hidden
            className="grid size-10 place-items-center rounded-2xl bg-white/20 text-2xl ring-1 ring-white/30"
          >
            {league.tier ? MEDAL[league.tier] : "🏆"}
          </span>
          {league.tier ? `Ligue ${league.tier}` : "Ligue"}
        </h2>
        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[13px] font-semibold">
          {league.ends}
        </span>
      </div>
      {participation === "out" ? (
        <p className="relative text-sm text-[#eef7f4]">
          Tu as quitté le classement. Tu peux y revenir dans la page du classement.
        </p>
      ) : (
        <ol className="relative flex flex-col gap-1.5">
          {rows.map((e) => (
            <li
              key={e.user.id}
              className={cn(
                "flex min-h-10 items-center gap-3 [border-radius:16px_14px_18px_14px] px-3.5 text-sm",
                e.isMe
                  ? "bg-revio-lime font-semibold text-revio-midnight"
                  : "bg-white/15 ring-1 ring-white/15",
              )}
            >
              <span className="w-4 text-center font-bold tabular-nums" aria-label={`Place ${e.rank}`}>
                {e.rank}
              </span>
              <span className="min-w-0 grow truncate">
                {e.isMe ? "Toi" : userLabel(e.user)}
                {e.gained !== null && (
                  <span className="ml-2 inline-flex items-center gap-0.5 rounded-full bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#0d6150]">
                    <span aria-hidden>▲{e.gained}</span>
                    <span className="sr-only">
                      {e.gained} place{e.gained > 1 ? "s" : ""} gagnée{e.gained > 1 ? "s" : ""}
                    </span>
                  </span>
                )}
              </span>
              <span className="shrink-0 font-bold tabular-nums">{nf.format(e.weeklyXp)} XP</span>
            </li>
          ))}
        </ol>
      )}
      <p className="relative text-xs text-[#eef7f4]">
        Entre amis, sur les XP de la semaine. Palier selon ta semaine dernière : Argent à 300 XP, Or à 1 000
        (convention Revio).
      </p>
      <Link
        href="/social/classement"
        className="relative flex min-h-11 items-center justify-center gap-1 rounded-full bg-white/15 text-sm font-semibold outline-none hover:bg-white/25 focus-visible:ring-4 focus-visible:ring-white/60"
      >
        Voir tout le classement <ChevronRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}
