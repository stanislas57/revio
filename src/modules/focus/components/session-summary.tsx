import Link from "next/link";
import type { ReactNode } from "react";
import { Clock, Flame, Gauge, Sparkles, Target } from "lucide-react";
import { SoonBadge } from "@/components/states/not-implemented";
import { CelebrateOnMount } from "@/components/revio/celebrate-on-mount";
import { sessionCelebrationKind } from "@/components/revio/celebration";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/modules/gamification/components/progress-bar";
import type { SessionResult } from "../contracts";
import { formatMinutes } from "../domain/format";
import { CountUp } from "./count-up";

const appear =
  "animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500 motion-reduce:animate-none";

const TILE_RADII = [
  "[border-radius:28px_34px_30px_36px/34px_28px_36px_30px]",
  "[border-radius:34px_28px_36px_30px/30px_36px_28px_34px]",
  "[border-radius:30px_36px_28px_34px/36px_30px_34px_28px]",
  "[border-radius:36px_30px_34px_28px/28px_34px_30px_36px]",
] as const;

/**
 * End-of-session recap, in the design (D-58): a gradient blob « Bien joué ! » with the XP, then coloured tiles. Every number
 * comes from the official result computed by the database (`finishSession`); nothing is computed or granted here. What the
 * design also shows but Revio does not measure yet (cards reviewed, goals, concentration) is listed as « Bientôt ».
 */
export function SessionSummary({
  result,
  showActions = true,
  tree,
}: {
  result: SessionResult;
  /** False on public pages: both links need an account. */
  showActions?: boolean;
  /** The tree planted by this session (D-70). */
  tree?: ReactNode;
}) {
  const { level, streak } = result;
  const percent = Math.floor(level.progress * 100);
  // Only the owner celebrates their own session (D-78); a level up gets the bigger burst.
  const celebration = showActions ? sessionCelebrationKind(result) : null;
  const blob = (
    <div className="relative grid w-full max-w-sm place-items-center [border-radius:58%_42%_50%_50%/46%_56%_44%_54%] bg-[image:var(--revio-cta-gradient)] px-8 py-10 text-white">
      <h1 className="font-heading text-4xl font-extrabold">
        {result.belowMinimum ? "Séance enregistrée" : "Bien joué !"}
      </h1>
      <p className="mt-1 text-sm text-white/90">
        {formatMinutes(result.durationMinutes)} de <span>{result.subjectName ?? "révision"}</span>
      </p>
      {!result.belowMinimum && (
        <p className="mt-3 rounded-full bg-revio-lime px-4 py-1 font-heading text-lg font-extrabold text-revio-midnight">
          +<CountUp value={result.earnedXp} /> XP
        </p>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className={cn("flex flex-col items-center gap-3 text-center", appear)}>
        {celebration ? (
          <CelebrateOnMount kind={celebration} onceKey={result.sessionId} className="w-full max-w-sm">
            {blob}
          </CelebrateOnMount>
        ) : (
          blob
        )}
        <p className="sr-only">Séance terminée</p>
      </div>

      {tree}

      <div className={cn("space-y-1 text-center text-sm text-revio-text-readable delay-150", appear)}>
        {result.belowMinimum ? (
          <>
            <p className="text-base font-semibold text-foreground">
              Séance trop courte pour rapporter de l&apos;XP
            </p>
            <p>Il faut au moins 5 minutes de révision. Elle est tout de même enregistrée.</p>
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

      <dl className={cn("grid grid-cols-2 gap-3 delay-300", appear)}>
        <div className={cn("bg-brand-soft p-4", TILE_RADII[0])}>
          <dt className="flex items-center gap-1.5 text-sm text-revio-text-readable">
            <Clock className="size-4" aria-hidden /> Durée
          </dt>
          <dd className="mt-1 font-heading text-3xl font-extrabold">
            {formatMinutes(result.durationMinutes)}
          </dd>
        </div>
        <div className={cn("bg-revio-deep p-4 text-white", TILE_RADII[1])}>
          <dt className="flex items-center gap-1.5 text-sm text-revio-deep-text">
            <Flame className="size-4" aria-hidden /> Série
          </dt>
          <dd className="mt-1 font-heading text-3xl font-extrabold">
            {streak.currentDays} jour{streak.currentDays > 1 ? "s" : ""}
          </dd>
          <dd className="text-xs text-revio-deep-text">
            {streak.todayValidated
              ? "Jour validé"
              : `Encore ${10 - streak.todayMinutes} min pour valider le jour`}
          </dd>
        </div>
      </dl>

      <dl className={cn("delay-300", appear)}>
        <div className={cn("bg-revio-lime p-4 text-revio-midnight", TILE_RADII[3])}>
          <dt className="flex items-center gap-1.5 text-sm font-semibold">
            <Target className="size-4" aria-hidden /> Objectif du jour
          </dt>
          <dd className="font-heading text-2xl font-extrabold">
            {result.dailyGoalCompleted
              ? "atteint"
              : `${streak.todayMinutes} / ${streak.dailyGoalMinutes} min`}
          </dd>
        </div>
      </dl>

      <div className={cn("space-y-2 bg-revio-blush p-4 delay-300", TILE_RADII[2], appear)}>
        {result.leveledUp && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-full bg-background px-3 py-2 text-sm font-bold text-brand-text"
          >
            <Sparkles className="size-4" aria-hidden /> Nouveau niveau : {level.current.name} !
          </p>
        )}
        <div className="flex flex-wrap justify-between gap-x-3 text-sm">
          <span className="font-heading font-bold">
            Niveau {level.current.number} · {level.current.name}
          </span>
          <span className="text-revio-text-readable">
            {level.next && level.xpUntilNextLevel !== null
              ? `${level.xpUntilNextLevel} XP avant ${level.next.name}`
              : "Niveau max"}
          </span>
        </div>
        <ProgressBar value={percent} label="Progression du niveau" barClassName="bg-revio-deep" />
      </div>

      <div
        role="group"
        aria-label="Bientôt dans le bilan"
        className={cn(
          "space-y-2 [border-radius:26px_22px_28px_24px/22px_28px_24px_26px] border-[1.5px] border-dashed border-revio-lilac-line p-4 text-sm text-revio-text-readable delay-500",
          appear,
        )}
      >
        <p className="flex flex-wrap items-center gap-2">
          <Gauge className="size-4" aria-hidden /> Cartes revues, objectifs atteints et courbe de
          concentration <SoonBadge />
        </p>
      </div>

      <p className={cn("text-center text-sm text-revio-text-readable delay-700", appear)}>
        {result.postCreated
          ? "Cette séance est publiée dans le fil de tes amis."
          : "Cette séance n'a pas été publiée dans le fil de tes amis."}
      </p>

      {showActions && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/focus"
            className="flex min-h-14 flex-1 items-center justify-center rounded-full bg-revio-deep px-6 font-heading text-base font-bold text-white outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
          >
            Nouvelle séance
          </Link>
          <Link
            href="/social"
            className="flex min-h-14 flex-1 items-center justify-center rounded-full border-[1.5px] border-revio-lilac-line bg-card px-6 font-heading text-base font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
          >
            Voir le fil
          </Link>
        </div>
      )}
    </div>
  );
}
