import type { ReactNode } from "react";
import { Crown, Swords } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Duel } from "../contracts";
import { DUEL_QUESTIONS, duelHeadline, duelPhase } from "../domain/duels";
import { initials, userLabel } from "../domain/names";
import type { PublicUser } from "@/lib/contracts";

/**
 * One duel as a « battle » (D-53): the blush card with an arena, the two fighters facing each other, a « VS » between them,
 * and their scores out of 5 once they are known. On screen the fighters slide in, meet, the « VS » pops and the winner bobs
 * (CSS only, stopped by `prefers-reduced-motion` and the « Réduire les animations » setting: the arena is then static).
 */
export function DuelCard({ duel, me, children }: { duel: Duel; me: PublicUser; children?: ReactNode }) {
  const name = userLabel(duel.other);
  const phase = duelPhase(duel);
  const known = phase === "finished" || duel.myAnswered === DUEL_QUESTIONS;
  const score = (value: number | null, answered: number) =>
    value === null ? (answered === DUEL_QUESTIONS ? "?" : "…") : `${value}/${DUEL_QUESTIONS}`;
  const other = { who: duel.other, text: score(duel.otherScore, duel.otherAnswered), value: duel.otherScore };
  const mine = {
    who: me,
    text: duel.myAnswered === DUEL_QUESTIONS ? `${duel.myScore}/${DUEL_QUESTIONS}` : "…",
    value: duel.myAnswered === DUEL_QUESTIONS ? duel.myScore : null,
  };
  const finished = phase === "finished" && other.value !== null && mine.value !== null;
  const winner = finished
    ? mine.value! > other.value!
      ? "me"
      : other.value! > mine.value!
        ? "other"
        : "tie"
    : null;

  const fighter = (p: typeof other, side: "left" | "right", isWinner: boolean, dim: boolean) => (
    <span
      className={cn(
        "flex min-w-0 flex-1 flex-col items-center gap-1.5",
        side === "left" ? "duel-left" : "duel-right",
      )}
    >
      {isWinner && <Crown className="duel-winner size-6 text-brand-text" aria-hidden />}
      <span
        aria-hidden
        className={cn(
          "grid size-16 place-items-center text-lg font-extrabold shadow-[0_8px_0_rgba(51,42,143,0.18)] sm:size-20 sm:text-xl",
          side === "left"
            ? "[border-radius:55%_45%_52%_48%/48%_54%_46%_52%] bg-background"
            : "[border-radius:46%_54%_48%_52%/54%_46%_52%_48%] bg-revio-deep text-white",
          isWinner && "duel-winner ring-4 ring-revio-lime",
          dim && "scale-90",
        )}
      >
        {initials(p.who)}
      </span>
      <strong className="font-heading text-2xl font-extrabold tabular-nums">
        <span className="sr-only">{side === "left" ? `${name} : ` : "Toi : "}</span>
        {p.text}
      </strong>
      <span className="w-full truncate text-center text-xs text-revio-text-readable">
        {side === "left" ? name : "Toi"}
      </span>
    </span>
  );

  return (
    <section
      aria-label={`Duel avec ${name} · ${duel.title}`}
      className="flex flex-col gap-4 [border-radius:36px_28px_34px_30px/30px_36px_28px_34px] bg-revio-blush p-5 text-left"
    >
      <div>
        <p className="text-[15px] font-bold break-words text-foreground">Duel express · {duel.title}</p>
        <p className="text-[13px] text-revio-text-readable">{duelHeadline(duel, name)}</p>
      </div>
      <div
        className="relative flex items-center justify-center gap-2 overflow-hidden [border-radius:44px_34px_48px_38px/38px_46px_34px_44px] bg-background/70 px-3 py-5 text-foreground"
        data-testid="duel-arena"
      >
        {fighter(other, "left", winner === "other", winner === "me")}
        <span className="relative grid shrink-0 place-items-center">
          <span
            aria-hidden
            className="duel-spark absolute -top-3 -left-4 size-3 rotate-12 bg-revio-lime [clip-path:polygon(50%_0,62%_38%,100%_50%,62%_62%,50%_100%,38%_62%,0_50%,38%_38%)] sm:size-4"
          />
          <span
            aria-hidden
            className="duel-spark absolute -right-4 -bottom-3 size-3 bg-revio-social [animation-delay:1.8s] [clip-path:polygon(50%_0,62%_38%,100%_50%,62%_62%,50%_100%,38%_62%,0_50%,38%_38%)] sm:size-4"
          />
          <span
            aria-hidden
            className="duel-vs grid size-14 place-items-center [border-radius:50%_45%_55%_48%/48%_55%_45%_52%] bg-[image:var(--revio-exam-gradient)] text-white sm:size-16"
          >
            <Swords className="size-6 sm:size-7" />
          </span>
          <span className="sr-only">contre</span>
        </span>
        {fighter(mine, "right", winner === "me", winner === "other")}
      </div>
      {known && winner === "tie" && <p className="text-center text-sm font-bold">Égalité !</p>}
      {children}
    </section>
  );
}
