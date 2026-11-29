import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { League } from "../contracts";
import { userLabel } from "../domain/names";

const nf = new Intl.NumberFormat("fr-FR");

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
      className="flex flex-col gap-3 [border-radius:34px_26px_36px_28px/28px_34px_26px_36px] border bg-card p-5 text-left"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="league-title" className="font-heading text-lg font-bold">
          {league.tier ? `Ligue ${league.tier}` : "Ligue"}
        </h2>
        <span className="text-[13px] text-revio-text-readable">{league.ends}</span>
      </div>
      {participation === "out" ? (
        <p className="text-sm text-revio-text-readable">
          Tu as quitté le classement. Tu peux y revenir dans la page du classement.
        </p>
      ) : (
        <ol className="flex flex-col gap-1.5">
          {rows.map((e) => (
            <li
              key={e.user.id}
              className={cn(
                "flex min-h-10 items-center gap-3 [border-radius:16px_14px_18px_14px] px-3.5 text-sm",
                e.isMe ? "bg-primary font-semibold text-primary-foreground" : "bg-brand-soft",
              )}
            >
              <span className="w-4 text-center font-bold tabular-nums" aria-label={`Place ${e.rank}`}>
                {e.rank}
              </span>
              <span className="min-w-0 grow truncate">
                {e.isMe ? "Toi" : userLabel(e.user)}
                {e.gained !== null && (
                  <span className="ml-2 inline-flex items-center gap-0.5 rounded-full bg-revio-lime px-1.5 py-0.5 text-[11px] font-bold text-revio-midnight">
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
      <p className="text-xs text-revio-text-readable">
        Entre amis, sur les XP de la semaine. Palier selon ta semaine dernière : Argent à 300 XP, Or à 1 000
        (convention Revio).
      </p>
      <Link
        href="/social/classement"
        className="flex min-h-11 items-center justify-center gap-1 rounded-full text-sm font-semibold text-brand-text outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        Voir tout le classement <ChevronRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}
