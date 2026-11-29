"use client";

import { useState } from "react";
import { MockBadge } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";
import { formatAverage, formatCoefficient } from "@/modules/academic/domain/format";
import { requiredGrade } from "@/modules/academic/domain/simulator";
import { overallAverage, type SubjectInput } from "@/modules/academic/domain/weighted-average";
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
      className="@container w-full space-y-4 rounded-2xl border bg-card p-4 text-center shadow-[0_18px_50px_-30px_rgb(20_20_20/0.3)] sm:p-6"
    >
      <header className="flex flex-wrap items-center justify-center gap-2">
        <h2 id="target-demo-title" className="text-lg font-extrabold">
          Quelle note viser ?
        </h2>
        <MockBadge />
      </header>

      <ul aria-label="Notes de l'exemple" className="grid grid-cols-2 gap-2 text-xs @md:grid-cols-4">
        {DEMO_NEXT_EXAM_SUBJECTS.map((s) => (
          <li key={s.id} className="rounded-md border px-2 py-2">
            <span className="block font-semibold">{s.name}</span>
            <span className="text-muted-foreground">
              {formatCoefficient(s.grade)}/20 · coef {s.coef}
            </span>
          </li>
        ))}
      </ul>

      <p className="text-sm">
        Moyenne actuelle : <strong className="text-lg tabular-nums">{formatAverage(CURRENT)}/20</strong>
      </p>

      <div className="space-y-2">
        <p id="target-demo-label" className="text-sm font-medium">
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
                "min-h-11 min-w-16 rounded-pill border px-4 text-sm font-semibold tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                t === target ? "border-primary bg-primary text-primary-foreground" : "bg-card",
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
        className="flex min-h-36 flex-col items-center justify-center gap-1 rounded-xl bg-brand-soft p-4 text-brand-soft-foreground"
      >
        <p className="text-sm font-medium">
          Prochain contrôle de {NEXT_SUBJECT} (coef {DEMO_NEXT_EXAM.coefficient})
        </p>
        {result.status === "reachable" ? (
          <>
            <p className="landing-display text-5xl tabular-nums">
              {formatCoefficient(result.requiredValue)}/{formatCoefficient(DEMO_NEXT_EXAM.maxValue)}
            </p>
            <p className="text-sm">minimum pour atteindre {target}/20 de moyenne générale.</p>
          </>
        ) : result.status === "impossible" ? (
          <p className="text-sm text-pretty">
            <strong className="block text-base">Une seule note ne suffit pas.</strong>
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

      <p className="text-xs text-muted-foreground">
        Calcul selon la convention Revio (moyenne pondérée), pas la règle officielle de ton établissement.
      </p>
    </article>
  );
}
