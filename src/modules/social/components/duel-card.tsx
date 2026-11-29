import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Duel } from "../contracts";
import { DUEL_QUESTIONS, duelHeadline, duelPhase } from "../domain/duels";
import { initials, userLabel } from "../domain/names";
import type { PublicUser } from "@/lib/contracts";

/** One duel as in the design: the blush card, the two players and their scores out of 5. */
export function DuelCard({ duel, me, children }: { duel: Duel; me: PublicUser; children?: ReactNode }) {
  const name = userLabel(duel.other);
  const phase = duelPhase(duel);
  const score = (value: number | null, answered: number) =>
    value === null ? (answered === DUEL_QUESTIONS ? "?" : "…") : `${value}/${DUEL_QUESTIONS}`;
  const players = [
    { who: duel.other, text: score(duel.otherScore, duel.otherAnswered) },
    { who: me, text: duel.myAnswered === DUEL_QUESTIONS ? `${duel.myScore}/${DUEL_QUESTIONS}` : "…" },
  ];
  return (
    <section
      aria-label={`Duel avec ${name} · ${duel.title}`}
      className="flex flex-col gap-3 [border-radius:36px_28px_34px_30px/30px_36px_28px_34px] bg-revio-blush p-5 text-left"
    >
      <div>
        <p className="text-[15px] font-bold break-words text-foreground">Duel express · {duel.title}</p>
        <p className="text-[13px] text-revio-text-readable">{duelHeadline(duel, name)}</p>
      </div>
      {(phase === "finished" || duel.myAnswered === DUEL_QUESTIONS) && (
        <div className="flex items-center justify-center gap-[18px] text-foreground">
          {players.map((p, k) => (
            <span key={p.who.id} className="flex items-center gap-[18px]">
              {k === 1 && <span className="text-[13px] text-revio-text-readable">contre</span>}
              <span className="flex flex-col items-center gap-1">
                <span
                  aria-hidden
                  className={cn(
                    "grid size-12 place-items-center [border-radius:55%_45%_52%_48%/48%_54%_46%_52%] text-sm font-bold",
                    k ? "bg-revio-lilac" : "bg-background",
                  )}
                >
                  {initials(p.who)}
                </span>
                <strong className="font-heading text-[22px]">
                  <span className="sr-only">{k ? "Toi : " : `${name} : `}</span>
                  {p.text}
                </strong>
              </span>
            </span>
          ))}
        </div>
      )}
      {children}
    </section>
  );
}
