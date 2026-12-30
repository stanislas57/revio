import Link from "next/link";
import { XP_RULES } from "@/modules/gamification/domain/xp";
import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { CelebrateOnMount } from "@/components/revio/celebrate-on-mount";
import { sessionCelebrationKind } from "@/components/revio/celebration";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/modules/gamification/components/progress-bar";
import type { SessionResult } from "../contracts";
import { formatMinutes } from "../domain/format";
import { CountUp } from "./count-up";

const appear =
  "animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500 motion-reduce:animate-none";

/**
 * End-of-session recap, « Revio idéal » (D-128): one sea-green card « Arbre planté ! » with the XP and the streak, the
 * tree, the level bar (« Plus que N XP »), then the next step (the evening's next block, or what Revio suggests next)
 * and the photo. Every number comes from the official result computed by the database (`finishSession`); nothing is
 * computed or granted here.
 */
export function SessionSummary({
  result,
  showActions = true,
  tree,
  planted = false,
  photo,
  next,
}: {
  result: SessionResult;
  /** False on public pages: the links need an account. */
  showActions?: boolean;
  /** The tree planted by this session (D-70). */
  tree?: ReactNode;
  /** This session planted a tree: the title says so. */
  planted?: boolean;
  /** The form to add a photo to the post of this session (D-109). */
  photo?: ReactNode;
  /** The next step: the next block of an organised evening (D-118), else what Revio suggests next (D-128). */
  next?: ReactNode;
}) {
  const { level, streak } = result;
  const percent = Math.floor(level.progress * 100);
  // Only the owner celebrates their own session (D-78); a level up gets the bigger burst.
  const celebration = showActions ? sessionCelebrationKind(result) : null;
  const title = result.belowMinimum ? "Séance enregistrée" : planted ? "Arbre planté !" : "Bien joué !";
  const card = (
    <div className="relative space-y-4 overflow-hidden rounded-[32px] bg-[image:var(--revio-card-harvest)] p-5 text-center text-white shadow-[0_20px_40px_-20px_rgba(11,76,70,0.8)]">
      <span aria-hidden className="absolute -top-16 -right-12 size-48 rounded-full bg-revio-lime/15" />
      <div className="relative space-y-2">
        <p className="text-sm font-semibold text-[#d9f0e9]">
          {formatMinutes(result.durationMinutes)} · {result.subjectName ?? "révision"}
        </p>
        <h1 className="font-heading text-4xl font-black">{title}</h1>
        <p className="flex flex-wrap justify-center gap-2">
          {!result.belowMinimum && (
            <span className="rounded-full bg-revio-lime px-4 py-1 font-heading text-lg font-black text-revio-midnight">
              +<CountUp value={result.earnedXp} /> XP
            </span>
          )}
          <span className="rounded-full bg-[#ffe0d6] px-4 py-1 font-heading text-lg font-black text-[#9b3412]">
            🔥 {streak.currentDays} j<span className="sr-only"> de série</span>
          </span>
        </p>
        <p className="text-sm text-[#d9f0e9]">
          {streak.todayValidated
            ? "Jour validé"
            : `Encore ${Math.max(0, 10 - streak.todayMinutes)} min pour valider le jour`}
          {" · "}
          {result.dailyGoalCompleted
            ? "objectif du jour atteint"
            : `objectif du jour ${streak.todayMinutes} / ${streak.dailyGoalMinutes} min`}
        </p>
      </div>
      {tree && <div className="relative text-left text-foreground">{tree}</div>}
      <div className="relative space-y-2 rounded-2xl bg-white/12 p-3 text-left">
        {result.leveledUp && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-full bg-revio-lime px-3 py-1.5 text-sm font-bold text-revio-midnight"
          >
            <Sparkles className="size-4" aria-hidden /> Nouveau niveau : {level.current.name} !
          </p>
        )}
        <div className="flex flex-wrap justify-between gap-x-3 text-sm">
          <span className="font-heading font-bold">
            Niveau {level.current.number} · {level.current.name}
          </span>
          <span className="text-[#d9f0e9]">
            {level.next && level.xpUntilNextLevel !== null
              ? `Plus que ${level.xpUntilNextLevel} XP avant ${level.next.name}`
              : "Niveau max"}
          </span>
        </div>
        <ProgressBar
          value={percent}
          label="Progression du niveau"
          className="bg-white/20"
          barClassName="bg-revio-lime"
        />
      </div>
      {showActions && !next && (
        <div className="relative flex flex-col gap-2">
          <Link
            href="/focus"
            className="flex min-h-12 items-center justify-center rounded-full bg-revio-lime px-6 font-heading font-bold text-revio-midnight outline-none focus-visible:ring-4 focus-visible:ring-white/60"
          >
            Encore une séance
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className={appear}>
        {celebration ? (
          <CelebrateOnMount kind={celebration} onceKey={result.sessionId} className="w-full">
            {card}
          </CelebrateOnMount>
        ) : (
          card
        )}
        <p className="sr-only">Séance terminée</p>
      </div>

      {next}
      {photo && <div className={cn("delay-100", appear)}>{photo}</div>}

      <div className={cn("space-y-1 text-center text-sm text-revio-text-readable delay-150", appear)}>
        {result.belowMinimum ? (
          <>
            <p className="text-base font-semibold text-foreground">
              Séance trop courte pour rapporter de l&apos;XP
            </p>
            <p>
              Il faut au moins {XP_RULES.minSessionMinutes} minutes pour gagner de l&apos;XP et publier ta
              séance (avec sa photo). Elle est tout de même enregistrée.
            </p>
          </>
        ) : (
          <ul className="space-y-0.5">
            {result.xpBreakdown.map((item) => (
              <li key={item.reason}>
                {item.label} : +{item.xp} XP
              </li>
            ))}
            {result.xpBreakdown.length === 0 && <li>Plafond d&apos;XP du jour atteint.</li>}
          </ul>
        )}
      </div>

      <p className={cn("text-center text-sm text-revio-text-readable delay-300", appear)}>
        {result.postCreated
          ? "Cette séance est publiée dans le fil de tes amis."
          : "Cette séance n'a pas été publiée dans le fil de tes amis."}{" "}
        {showActions && (
          <Link href="/social" className="font-semibold text-brand-text underline underline-offset-2">
            Voir le fil
          </Link>
        )}
      </p>
    </div>
  );
}
