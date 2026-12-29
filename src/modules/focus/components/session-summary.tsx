import Link from "next/link";
import type { ReactNode } from "react";
import { Flame, Gauge, Sparkles, Target } from "lucide-react";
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
  photo,
  next,
}: {
  result: SessionResult;
  /** False on public pages: both links need an account. */
  showActions?: boolean;
  /** The tree planted by this session (D-70). */
  tree?: ReactNode;
  /** The form to add a photo to the post of this session (D-109). */
  photo?: ReactNode;
  /** The next step of an organised evening (D-118), when this session is one of its blocks. */
  next?: ReactNode;
}) {
  const { level, streak } = result;
  const percent = Math.floor(level.progress * 100);
  // Only the owner celebrates their own session (D-78); a level up gets the bigger burst.
  const celebration = showActions ? sessionCelebrationKind(result) : null;
  // « Récolte » of the phone mockup (D-94): the violet card with the planted tree, the time and the streak.
  const card = (
    <div className="relative space-y-4 overflow-hidden rounded-[32px] bg-[image:var(--revio-card-harvest)] p-5 text-center text-white shadow-[0_20px_40px_-20px_rgba(51,42,143,0.8)]">
      <span aria-hidden className="absolute -top-16 -right-12 size-48 rounded-full bg-revio-lime/15" />
      <div className="relative">
        <p className="text-sm font-semibold text-[#e6e0ff]">{result.belowMinimum ? "Séance" : "Récolte !"}</p>
        <h1 className="font-heading text-4xl font-black">
          {result.belowMinimum ? "Séance enregistrée" : "Bien joué !"}
        </h1>
        {!result.belowMinimum && (
          <p className="mt-2 inline-block rounded-full bg-revio-lime px-4 py-1 font-heading text-lg font-black text-revio-midnight">
            +<CountUp value={result.earnedXp} /> XP
          </p>
        )}
      </div>
      {tree && <div className="relative text-left text-foreground">{tree}</div>}
      <dl className="relative grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-2xl bg-white/15 p-3">
          <dt className="sr-only">Durée</dt>
          <dd className="font-heading text-2xl font-black">{formatMinutes(result.durationMinutes)}</dd>
          <dd>{result.subjectName ?? "révision"}</dd>
        </div>
        <div className="rounded-2xl bg-revio-lime p-3 text-revio-midnight">
          <dt className="sr-only">Série</dt>
          <dd className="font-heading text-2xl font-black">
            <Flame className="inline size-5 align-[-2px]" aria-hidden /> {streak.currentDays} j
          </dd>
          <dd>
            {streak.todayValidated
              ? "Jour validé"
              : `Encore ${10 - streak.todayMinutes} min pour valider le jour`}
          </dd>
        </div>
      </dl>
      {showActions && (
        <div className="relative flex flex-col gap-2">
          <Link
            href="/focus"
            className="flex min-h-12 items-center justify-center rounded-full bg-revio-lime px-6 font-heading font-bold text-revio-midnight outline-none focus-visible:ring-4 focus-visible:ring-white/60"
          >
            Encore une séance
          </Link>
          <Link
            href="/social"
            className="flex min-h-12 items-center justify-center rounded-full border-2 border-white/40 px-6 font-heading font-bold text-white outline-none focus-visible:ring-4 focus-visible:ring-white/60"
          >
            Voir le fil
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
    </div>
  );
}
