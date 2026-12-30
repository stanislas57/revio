"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Maximize2, Pause, Play, Square, X } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { RevioRing } from "@/components/revio/revio-ring";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/modules/gamification/components/progress-bar";
import type { ActiveSession } from "../contracts";
import { clockOffsetMs, elapsedSeconds, formatDuration } from "../domain/elapsed";
import {
  cancelSession,
  finishSession,
  heartbeatSession,
  pauseSession,
  resumeSession,
} from "../server/actions";
import { liveXpEstimate } from "../domain/live-xp";
import { GrowingTree } from "@/modules/forest/components/growing-tree";
import { isEarlyStop, isTooShort, minutesToMinimum } from "../domain/stakes";
import { AbandonConfirm } from "./abandon-confirm";
import { FocusGuardNotice } from "./focus-guard-notice";
import { signalTimeUp } from "./time-up-signal";
import { useFocusGuard } from "./use-focus-guard";
import { FocusFullscreen } from "./focus-fullscreen";
import { useNow } from "./use-now";
import { companionsLine, growthLine } from "../domain/companions";

const HEARTBEAT_MS = 60_000;

/**
 * Running-session screen. The displayed time is computed from the server
 * timestamps (never a bare counter), so a reload or a second tab stays correct.
 */
export function ActiveSessionPanel({
  session,
  companions = [],
}: {
  session: ActiveSession;
  /** Names of the friends revising now, read when the page loads (D-128). */
  companions?: string[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [offset] = useState(() => clockOffsetMs(session.serverNow, Date.now()));
  const localNow = useNow();
  // The full-screen view opens by itself as soon as a session runs; closing it shows the normal panel.
  const [immersive, setImmersive] = useState(true);
  const trigger = useRef<HTMLButtonElement>(null);
  const [leftFullscreen, setLeftFullscreen] = useState(false);
  const closeImmersive = useCallback(() => {
    setImmersive(false);
    setLeftFullscreen(true);
  }, []);
  // After leaving it on purpose, the focus goes back to the button that opens it again.
  useEffect(() => {
    if (leftFullscreen && !immersive) trigger.current?.focus();
  }, [leftFullscreen, immersive]);
  const paused = session.status === "paused";

  // Keeps the session "online" for friends while this tab is visible.
  useEffect(() => {
    const beat = () => {
      if (document.visibilityState === "visible") void heartbeatSession(session.id);
    };
    beat();
    const id = window.setInterval(beat, HEARTBEAT_MS);
    document.addEventListener("visibilitychange", beat);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", beat);
    };
  }, [session.id]);

  const elapsed = localNow === null ? null : elapsedSeconds(session, localNow + offset);
  const planned = session.plannedMinutes ? session.plannedMinutes * 60 : null;
  const remaining = planned !== null && elapsed !== null ? planned - elapsed : null;
  const timeUp = remaining !== null && remaining <= 0;
  // The planned end, once per session: a vibration, and a notification if Revio is in the background (D-140).
  const announced = useRef(false);
  useEffect(() => {
    if (!timeUp || paused || announced.current) return;
    announced.current = true;
    signalTimeUp(session.id);
  }, [timeUp, paused, session.id]);
  // A planned session stopped now would earn nothing (D-66): say it, and ask before abandoning.
  const earlyStop = isEarlyStop(session.plannedMinutes, elapsed);
  // A free session under the minimum earns nothing and is not posted: say it before, not after.
  const tooShort = isTooShort(session.plannedMinutes, elapsed);
  const [confirming, setConfirming] = useState<null | "abandon" | "short">(null);
  // « Focus engagé » (D-68): screen kept on, and a kind message when coming back after leaving the app.
  const guard = useFocusGuard(true);
  const xpAtStake = liveXpEstimate(elapsed ?? 0);

  const timeText =
    elapsed === null ? "--:--" : formatDuration(planned !== null ? Math.max(0, remaining ?? 0) : elapsed);

  const run = (fn: () => Promise<ActionResult<unknown>>, then?: () => void) =>
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error.message);
      else if (then) then();
      // The server actions do not revalidate the page: re-read the session state.
      else router.refresh();
    });

  const finish = () =>
    startTransition(async () => {
      const res = await finishSession(session.id);
      if (!res.ok) toast.error(res.error.message);
      // null: the database abandoned the session (stopped before the end of a planned one): back to the start
      // screen, and say why instead of ending in silence.
      else if (res.data === null) {
        toast.message("Séance arrêtée avant la fin prévue : pas d'arbre ni d'XP cette fois.");
        router.refresh();
      } else router.push(`/focus/seance/${session.id}`);
    });

  const abandon = () => {
    setConfirming(null);
    run(() => cancelSession(session.id));
  };

  return (
    <>
      {immersive && (
        <FocusFullscreen
          xp={xpAtStake}
          time={timeText}
          timerLabel={planned ? "Temps restant" : "Temps écoulé"}
          paused={paused}
          busy={pending}
          onPause={() => run(() => pauseSession(session.id))}
          onResume={() => run(() => resumeSession(session.id))}
          onFinish={finish}
          onClose={closeImmersive}
          earlyStop={earlyStop}
          tooShort={tooShort}
          onAbandon={abandon}
          guard={guard}
          subjectName={session.subject?.name ?? null}
          plannedText={planned !== null ? `sur ${formatDuration(planned)}` : null}
          growth={
            elapsed === null
              ? null
              : tooShort
                ? `Encore ${minutesToMinimum(elapsed)} min pour gagner de l’XP et publier ta séance`
                : growthLine(planned !== null ? elapsed / planned : null)
          }
          companions={companionsLine(companions)}
          timeUp={timeUp}
          tree={
            elapsed === null ? null : (
              <GrowingTree
                seed={session.id}
                seconds={elapsed}
                plannedMinutes={session.plannedMinutes}
                tone="dark"
                ring={planned !== null ? elapsed / planned : null}
              />
            )
          }
        />
      )}
      <section
        aria-label="Séance en cours"
        aria-hidden={immersive || undefined}
        inert={immersive}
        className="flex flex-col items-center gap-6 rounded-xl border bg-card px-4 py-10 text-center text-card-foreground shadow-sm"
      >
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{paused ? "En pause" : "Séance en cours"}</p>
          <h2 className="text-xl font-bold">{session.subject?.name ?? "Révision"}</h2>
        </div>

        <div className={cn("relative flex items-center justify-center", planned !== null && "size-60")}>
          {planned !== null && elapsed !== null && (
            <div aria-hidden className="absolute inset-0">
              <RevioRing variant="presence" value={elapsed / planned} size={240} stroke={12}>
                <span />
              </RevioRing>
            </div>
          )}
          <p
            className="relative font-heading text-6xl font-extrabold tabular-nums sm:text-7xl"
            role="timer"
            aria-label={planned ? "Temps restant" : "Temps écoulé"}
          >
            {timeText}
          </p>
        </div>

        {elapsed !== null && (
          <GrowingTree
            seed={session.id}
            seconds={elapsed}
            plannedMinutes={session.plannedMinutes}
            xp={xpAtStake}
          />
        )}

        {planned !== null && elapsed !== null && (
          // The ring above is decorative: this is the progress read by screen readers.
          <ProgressBar
            value={(elapsed / planned) * 100}
            label="Avancement de la séance"
            className="sr-only"
          />
        )}
        {timeUp && (
          <p role="status" className="text-sm font-medium text-revio-success-text">
            Temps écoulé, bravo ! Tu peux terminer la séance ou continuer.
          </p>
        )}
        {planned !== null && elapsed !== null && !timeUp && (
          <p className="text-sm text-muted-foreground">Écoulé : {formatDuration(elapsed)}</p>
        )}
        <FocusGuardNotice
          screenKeptOn={guard.screenKeptOn}
          awayMessage={guard.awayMessage}
          onDismiss={guard.dismiss}
        />
        {earlyStop && (
          <p className="text-sm font-semibold">
            XP en jeu : +{xpAtStake}. Va au bout du temps prévu pour la gagner.
          </p>
        )}

        <div className="flex w-full max-w-sm flex-col gap-2 sm:flex-row">
          {paused ? (
            <Button
              size="lg"
              className="min-h-11 flex-1"
              disabled={pending}
              onClick={() => run(() => resumeSession(session.id))}
            >
              <Play aria-hidden /> Reprendre
            </Button>
          ) : (
            <Button
              size="lg"
              variant="secondary"
              className="min-h-11 flex-1"
              disabled={pending}
              onClick={() => run(() => pauseSession(session.id))}
            >
              <Pause aria-hidden /> Pause
            </Button>
          )}
          <Button
            size="lg"
            className="min-h-11 flex-1"
            disabled={pending}
            onClick={
              earlyStop ? () => setConfirming("abandon") : tooShort ? () => setConfirming("short") : finish
            }
          >
            <Square aria-hidden /> {earlyStop ? "Arrêter" : "Terminer"}
          </Button>
        </div>
        {confirming ? (
          <AbandonConfirm
            kind={confirming}
            xp={xpAtStake}
            busy={pending}
            onKeep={() => setConfirming(null)}
            onAbandon={
              confirming === "short"
                ? () => {
                    setConfirming(null);
                    finish();
                  }
                : abandon
            }
          />
        ) : (
          !earlyStop && (
            <Button
              className="min-h-11"
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => setConfirming("abandon")}
            >
              <X aria-hidden /> Abandonner
            </Button>
          )
        )}
        <Button
          ref={trigger}
          className="min-h-11"
          variant="outline"
          size="sm"
          onClick={() => setImmersive(true)}
        >
          <Maximize2 aria-hidden /> Plein écran
        </Button>
      </section>
    </>
  );
}
