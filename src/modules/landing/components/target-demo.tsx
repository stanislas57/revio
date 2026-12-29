"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatAverage, formatCoefficient } from "@/modules/academic/domain/format";
import { requiredGrade } from "@/modules/academic/domain/simulator";
import { overallAverage, type SubjectInput } from "@/modules/academic/domain/weighted-average";
import { subjectEmoji } from "@/modules/academic/domain/subject-look";
import { calmHue } from "./calm-hue";
import { MockChip } from "./motion";
import { DEMO_NEXT_EXAM, DEMO_NEXT_EXAM_SUBJECTS, DEMO_TARGETS } from "../demo-data";

const SUBJECTS: SubjectInput[] = DEMO_NEXT_EXAM_SUBJECTS.map((s) => ({
  id: s.id,
  coefficient: s.coef,
  grades: [{ value: s.grade }],
}));
const CURRENT = overallAverage(SUBJECTS)!;
const NEXT_SUBJECT = DEMO_NEXT_EXAM_SUBJECTS.find((s) => s.id === DEMO_NEXT_EXAM.subjectId)!.name;

/**
 * "Quelle note me faut-il ?" on invented grades. The result comes from the same engine as the app's
 * simulator (`academic/domain`, Revio convention), so the example cannot promise more than the product does.
 */
export function TargetDemo() {
  const [target, setTarget] = useState<number>(DEMO_TARGETS[0]);
  const result = requiredGrade(SUBJECTS, DEMO_NEXT_EXAM, target, "overall");

  return (
    <article
      aria-labelledby="target-demo-title"
      className="@container relative w-full space-y-4 overflow-hidden rounded-[28px] bg-[linear-gradient(160deg,#7b2ff7,#5b1bc4_55%,#332a8f)] p-5 text-center text-white shadow-[0_30px_60px_-28px_rgb(51_42_143/0.8)] sm:p-6"
    >
      <span aria-hidden className="absolute -top-16 -right-14 size-48 rounded-full bg-revio-lime/20" />
      <span aria-hidden className="absolute -bottom-20 -left-10 size-44 rounded-full bg-white/10" />
      <header className="relative flex flex-wrap items-center justify-center gap-2">
        <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-revio-lime text-lg">
          🎯
        </span>
        <h2 id="target-demo-title" className="font-heading text-xl font-black">
          Quelle note viser ?
        </h2>
        <MockChip />
      </header>

      <ul aria-label="Notes de l'exemple" className="relative grid grid-cols-2 gap-2 text-xs @md:grid-cols-4">
        {DEMO_NEXT_EXAM_SUBJECTS.map((s, i) => {
          const hue = calmHue(i);
          return (
            <li
              key={s.id}
              className="rounded-2xl px-2 py-2.5 shadow-sm transition-transform hover:-translate-y-0.5 motion-reduce:transition-none"
              style={{ background: hue.bg, color: hue.fg }}
            >
              <span aria-hidden className="block text-lg leading-none">
                {subjectEmoji(s.name)}
              </span>
              <span className="mt-1 block font-heading font-bold">{s.name}</span>
              <span className="font-semibold">
                {formatCoefficient(s.grade)}/20 · coef {s.coef}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="relative text-sm text-[#e6e0ff]">
        Moyenne actuelle :{" "}
        <strong className="font-heading text-lg text-white tabular-nums">{formatAverage(CURRENT)}/20</strong>
      </p>

      <div className="relative space-y-2">
        <p id="target-demo-label" className="text-sm font-semibold">
          Moyenne générale que je vise
        </p>
        <div role="group" aria-labelledby="target-demo-label" className="flex justify-center gap-2">
          {DEMO_TARGETS.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={t === target}
              onClick={() => setTarget(t)}
              className={cn(
                "min-h-11 min-w-16 rounded-full px-4 font-heading text-sm font-bold tabular-nums transition-transform outline-none hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-white/60 active:scale-95 motion-reduce:transition-none",
                t === target
                  ? "bg-revio-lime text-revio-midnight shadow-[0_8px_18px_-8px_rgb(198_244_50/0.9)]"
                  : "border-2 border-white/40 bg-white/10 text-white hover:bg-white/20",
              )}
            >
              {t}/20
            </button>
          ))}
        </div>
      </div>

      {/* A fixed minimum height: the card does not jump when the answer changes length. */}
      <div
        role="status"
        className="relative flex min-h-36 flex-col items-center justify-center gap-1 rounded-3xl bg-white/12 p-4 ring-1 ring-white/25"
      >
        <p className="text-sm font-medium text-[#e6e0ff]">
          Prochain contrôle de {NEXT_SUBJECT} (coef {DEMO_NEXT_EXAM.coefficient})
        </p>
        {/* `key`: the answer pops in again at each new target. */}
        <div key={target} className="landing-grow">
          {result.status === "reachable" ? (
            <>
              <p className="font-heading text-5xl font-black text-revio-lime tabular-nums">
                {formatCoefficient(result.requiredValue)}/{formatCoefficient(DEMO_NEXT_EXAM.maxValue)}
              </p>
              <p className="text-sm">minimum pour atteindre {target}/20 de moyenne générale.</p>
            </>
          ) : result.status === "impossible" ? (
            <p className="text-sm text-pretty">
              <strong className="block font-heading text-lg">Une seule note ne suffit pas.</strong>
              Même avec 20/20, la moyenne serait de {formatAverage(result.best)}. Il faudra plusieurs
              évaluations.
            </p>
          ) : result.status === "guaranteed" ? (
            <p className="text-sm">
              Objectif déjà garanti : même avec 0, la moyenne resterait à {formatAverage(result.worst)}.
            </p>
          ) : (
            <p className="text-sm">Cette note n&apos;aurait aucun effet sur la moyenne.</p>
          )}
        </div>
      </div>

      <p className="relative text-xs text-[#e6e0ff]">
        Calcul selon la convention Revio (moyenne pondérée), pas la règle officielle de ton établissement.
      </p>
    </article>
  );
}
