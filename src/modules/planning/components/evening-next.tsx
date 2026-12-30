"use client";

import { useMemo, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Coffee, Play } from "lucide-react";
import { currentFor, nextStep } from "../domain/evening-progress";
import { eveningMinutes } from "../domain/tonight";
import { useNow } from "@/modules/focus/components/use-now";
import { clearEvening, parseEvening, readEveningText, subscribeEvening } from "./evening-store";
import { launchBlock } from "./launch-block";

/**
 * On the summary of a session of an organised evening (D-118): the pause (a 5 min countdown, which can be skipped),
 * then « Lancer » for the next block, or « Soirée terminée ». Shown only on the summary of the evening's last session.
 */
export function EveningNext({
  sessionId,
  share = true,
  fallback = null,
}: {
  sessionId: string;
  share?: boolean;
  /** Shown when this session is not part of an organised evening (D-128: what Revio suggests next). */
  fallback?: ReactNode;
}) {
  const router = useRouter();
  // Read on the client only (sessionStorage): nothing comes from the server.
  const text = useSyncExternalStore(subscribeEvening, readEveningText, () => null);
  const now = useNow();
  const [shownAt] = useState(() => Date.now());
  const hydrated = now !== null;
  const progress = useMemo(
    () => (hydrated ? currentFor(parseEvening(text), sessionId, shownAt) : null),
    [hydrated, text, sessionId, shownAt],
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const next = progress ? nextStep(progress) : null;
  // The pause starts when the summary shows.
  const pauseLeft =
    next?.kind === "pause" && now !== null
      ? Math.max(0, Math.ceil((shownAt + next.minutes * 60_000 - now) / 1000))
      : 0;

  if (!hydrated) return null;
  if (!progress || !next) return <>{fallback}</>;
  const done = eveningMinutes(progress.blocks.slice(0, progress.step + 1));
  const total = eveningMinutes(progress.blocks);

  if (next.kind === "done") {
    return (
      <section
        aria-label="Ma soirée organisée"
        className="rounded-[28px] bg-[#aef368] p-5 text-center text-[#0a3734]"
      >
        <p className="font-heading text-xl font-black">Soirée terminée 🎉</p>
        <p className="mt-1 text-sm">{total} min organisées par Revio, toutes faites.</p>
        <button
          type="button"
          onClick={clearEvening}
          className="mt-3 min-h-11 rounded-full bg-[#0a3734] px-5 font-heading text-sm font-bold text-white"
        >
          Fermer
        </button>
      </section>
    );
  }

  const target = next.kind === "pause" ? next.then : next;
  const block = target.block;
  const name = block.kind === "study" ? (block.subjectName ?? "Révision libre") : "";
  const label = `Lancer ${name} · ${block.minutes} min`;
  const resting = pauseLeft > 0;

  return (
    <section
      aria-label="Ma soirée organisée"
      className="space-y-3 rounded-[28px] bg-[linear-gradient(160deg,#1b9f7a_0%,#0d6150_55%,#0b4c46_100%)] p-5 text-white"
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-heading text-lg font-black">Ma soirée organisée</p>
        <p className="text-sm text-[#d9f0e9] tabular-nums">
          {done} / {total} min
        </p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/20" aria-hidden>
        <div className="h-full rounded-full bg-[#aef368]" style={{ width: `${(done / total) * 100}%` }} />
      </div>
      {next.kind === "pause" && (
        <p className="flex items-center gap-2 rounded-2xl bg-white/12 px-3 py-2.5 text-sm" aria-live="polite">
          <Coffee className="size-4 shrink-0" aria-hidden />
          {resting
            ? `Pause : encore ${Math.floor(pauseLeft / 60)} min ${String(pauseLeft % 60).padStart(2, "0")} s. ${next.what}`
            : "Pause finie : on reprend."}
        </p>
      )}
      <p className="text-sm text-[#d9f0e9]">
        Ensuite : <strong className="font-heading text-white">{name}</strong>, {block.minutes} min.{" "}
        {block.kind === "study" && block.what}
      </p>
      {error && (
        <p role="alert" className="rounded-2xl bg-white px-3 py-2 text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const message = await launchBlock(progress.blocks, target.index, share, progress.startedAt);
              setError(message);
              if (!message) router.push("/focus");
            })
          }
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#aef368] px-5 font-heading text-sm font-black text-[#0a3734] disabled:opacity-60"
        >
          <Play aria-hidden className="size-4 fill-current" />
          {pending ? "Démarrage…" : resting ? `Passer la pause · ${label}` : label}
        </button>
        <button
          type="button"
          onClick={clearEvening}
          className="min-h-12 rounded-full px-4 text-sm font-semibold text-white/85 underline underline-offset-4"
        >
          Arrêter la soirée
        </button>
      </div>
    </section>
  );
}
