"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Coffee, Play, Sparkles, X } from "lucide-react";
import { subjectEmoji } from "@/modules/academic/domain/subject-look";
import {
  EVENING_LENGTHS,
  eveningMinutes,
  planEvening,
  type EveningLength,
  type Priority,
} from "../domain/tonight";
import { launchBlock } from "./launch-block";
import { ScrollingLine } from "./scrolling-line";

const LENGTH_LABEL: Record<EveningLength, string> = { 30: "30 min", 55: "55 min", 75: "1 h 15" };

/**
 * « Ma soirée organisée » (D-118): closed, one button « Générer ma soirée de révision organisée »; opened, Revio lays out the evening, the most urgent subject first, a pause, another subject
 * and a short recap. « Lancer ma soirée » starts the first block; at the end of each block its summary offers the
 * pause, then the next block. A Revio convention, not an official method.
 */
export function EveningPlan({
  priorities,
  canLaunch = true,
  share = true,
}: {
  priorities: readonly Priority[];
  /** False while a session runs: one session at a time. */
  canLaunch?: boolean;
  share?: boolean;
}) {
  const router = useRouter();
  // Only a proposal until asked (D-118): one line, « Générer ma soirée de révision organisée ».
  const [open, setOpen] = useState(false);
  const [length, setLength] = useState<EveningLength>(55);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const blocks = planEvening(priorities, length);
  const total = eveningMinutes(blocks);
  const starts = blocks.map((_, i) => eveningMinutes(blocks.slice(0, i)));

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-14 w-full items-center gap-3 rounded-full bg-[linear-gradient(160deg,#1b9f7a_0%,#0d6150_55%,#0b4c46_100%)] py-2 pr-5 pl-2 text-left text-white shadow-[0_14px_30px_-18px_rgba(11,76,70,0.9)] outline-none focus-visible:ring-4 focus-visible:ring-[#aef368] motion-safe:active:scale-[0.99]"
      >
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-full bg-[#aef368] text-[#0a3734]"
        >
          <Sparkles className="size-5" />
        </span>
        <span className="min-w-0 flex-1 font-heading text-base font-bold">
          Générer ma soirée de révision organisée
        </span>
      </button>
    );

  return (
    <section
      aria-labelledby="evening-title"
      className="relative space-y-4 overflow-hidden rounded-[32px] bg-[linear-gradient(160deg,#1b9f7a_0%,#0d6150_55%,#0b4c46_100%)] p-5 text-white shadow-[0_20px_40px_-20px_rgba(11,76,70,0.8)] sm:p-6"
    >
      <span aria-hidden className="absolute -top-16 -right-12 size-48 rounded-full bg-[#aef368]/15" />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-[#d9f0e9]">
            <Sparkles className="size-4" aria-hidden /> Organisée par Revio
          </p>
          <h2
            id="evening-title"
            className="font-heading text-2xl leading-tight font-black tracking-[-0.02em]"
          >
            Ma soirée organisée
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white/15 px-3 py-1 font-heading text-sm font-bold whitespace-nowrap">
            {total} min
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Fermer ma soirée organisée"
            className="grid size-9 place-items-center rounded-full bg-white/15 outline-none focus-visible:ring-4 focus-visible:ring-white/60"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <div role="radiogroup" aria-label="Durée de la soirée" className="relative flex gap-2">
        {EVENING_LENGTHS.map((l) => (
          <label
            key={l}
            className="flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-full bg-white/12 px-2 font-heading text-sm font-bold ring-1 ring-white/25 has-checked:bg-[#aef368] has-checked:text-[#0a3734] has-focus-visible:ring-4 has-focus-visible:ring-white/60"
          >
            <input
              type="radio"
              name="evening-length"
              checked={length === l}
              onChange={() => setLength(l)}
              className="sr-only"
            />
            {LENGTH_LABEL[l]}
          </label>
        ))}
      </div>

      <ol aria-label="Étapes de la soirée" className="relative space-y-2">
        {blocks.map((b, i) => {
          const from = starts[i];
          const pause = b.kind === "pause";
          return (
            <li
              key={i}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${pause ? "ring-dashed bg-white/5 ring-1 ring-white/15" : "bg-white/12"}`}
            >
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/15 text-lg"
              >
                {pause ? <Coffee className="size-4" /> : subjectEmoji(b.subjectName ?? "")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-heading text-sm font-bold">
                  {pause ? "Pause" : (b.subjectName ?? "Révision libre")} · {b.minutes} min
                </span>
                <ScrollingLine text={b.what} className="text-xs text-[#d9f0e9]" />
              </span>
              <span aria-hidden className="shrink-0 text-xs text-white/60 tabular-nums">
                {from}′
              </span>
            </li>
          );
        })}
      </ol>

      {error && (
        <p
          role="alert"
          className="relative rounded-2xl bg-white px-3 py-2 text-sm font-semibold text-destructive"
        >
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={!canLaunch || pending}
        onClick={() =>
          startTransition(async () => {
            const message = await launchBlock(blocks, 0, share, Date.now());
            setError(message);
            if (!message) router.refresh();
          })
        }
        className="relative flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-[#aef368] px-6 font-heading text-base font-black text-[#0a3734] outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:opacity-60 motion-safe:active:scale-[0.98]"
      >
        <Play aria-hidden className="size-5 fill-current" />
        {pending ? "Démarrage…" : "Lancer ma soirée"}
      </button>
      <p className="relative text-xs text-[#d9f0e9]">
        {canLaunch
          ? "Chaque étape est une séance : à la fin, Revio te propose la pause puis l'étape suivante."
          : "Une séance est en cours : termine-la avant de lancer ta soirée."}{" "}
        Ordre et durées : convention Revio, pas une méthode officielle.
      </p>
    </section>
  );
}
