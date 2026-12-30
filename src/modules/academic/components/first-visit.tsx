"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChunkyButton } from "@/components/revio/chunky-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { STARTER_GOALS, STARTER_SUBJECTS } from "../domain/starter-subjects";
import { addStarterSubjects, setTargetAverage } from "../server/actions";
import { subjectEmoji } from "../domain/subject-look";
import { startSession } from "@/modules/focus/server/actions";

const STEPS = ["Matières", "Objectif", "1re séance"] as const;

/** « Revio idéal » (D-130): the first session lasts 10 minutes, the time a first tree (« Pousse ») needs. */
const FIRST_SESSION_MINUTES = 10;

/** The tree sizes of the forest (D-70): same thresholds as TREE_TIERS, written for the first visit. */
const TREES = [
  { emoji: "🌱", name: "Pousse", minutes: 10 },
  { emoji: "🌿", name: "Arbuste", minutes: 25 },
  { emoji: "🌳", name: "Arbre", minutes: 45 },
] as const;

const chip =
  "inline-flex min-h-11 items-center justify-center rounded-full border-2 px-4 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

/**
 * The first visit (D-90, reordered by « Revio idéal », D-130), for an account with no subject, on « Aujourd'hui » and
 * on Notes: three short screens, each one a real action, and no personal question. 1. the subjects (created,
 * coefficient 1, editable; or Pronote / a report), 2. the goal (saved, optional), 3. a first 10-minute session, which
 * plants the first tree.
 */
export function FirstVisit({ target, pronote = false }: { target: number | null; pronote?: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<number | null>(target);
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // The goal is saved at the last screen: saving it refreshes the page, which would end the first visit early.
  const finish = (launch: boolean) =>
    start(async () => {
      if (goal !== null && goal !== target) {
        const saved = await setTargetAverage(goal);
        if (!saved.ok) return setError(saved.error.message);
      }
      if (!launch) {
        setError(null);
        return router.refresh();
      }
      const res = await startSession({ mode: "countdown", plannedMinutes: FIRST_SESSION_MINUTES });
      if (!res.ok) return setError(res.error.message);
      setError(null);
      router.push("/focus");
    });

  const saveSubjects = () =>
    start(async () => {
      const res = await addStarterSubjects(picked);
      if (!res.ok) return setError(res.error.message);
      setError(null);
      setStep(1);
    });

  return (
    <section
      aria-labelledby="first-visit-title"
      className="space-y-5 [border-radius:34px_28px_38px_30px] border-[1.5px] border-revio-lilac-line bg-card p-5 md:p-7"
    >
      <div className="space-y-2">
        <p className="text-sm font-semibold text-brand-text">Bienvenue sur Revio</p>
        <h2 id="first-visit-title" className="font-heading text-2xl font-black">
          {step === 0 && "Quelles matières as-tu ?"}
          {step === 1 && "Quelle moyenne vises-tu ?"}
          {step === 2 && "Ta première séance plante ton premier arbre"}
        </h2>
        <ol aria-label="Étapes" className="flex gap-2">
          {STEPS.map((name, i) => (
            <li key={name} className="flex-1">
              <span
                aria-hidden
                className={cn("block h-2 rounded-full", i <= step ? "bg-primary" : "bg-muted")}
              />
              <span className={cn("text-xs", i === step ? "font-bold" : "text-muted-foreground")}>
                {i + 1}. {name}
                {i === step && <span className="sr-only"> (étape en cours)</span>}
                {i < step && <span className="sr-only"> (faite)</span>}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {step === 1 && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Revio te dira quelle note viser dans chaque matière pour l&apos;atteindre.
          </p>
          <div role="radiogroup" aria-label="Objectif de moyenne" className="grid grid-cols-4 gap-2">
            {STARTER_GOALS.map((g) => (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={goal === g}
                onClick={() => setGoal(g)}
                className={cn(
                  chip,
                  "font-heading text-xl",
                  goal === g ? "border-primary bg-brand-soft" : "border-border",
                )}
              >
                {g}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <ChunkyButton type="button" disabled={pending || goal === null} onClick={() => setStep(2)}>
              {pending ? "…" : "Continuer"}
            </ChunkyButton>
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              disabled={pending}
              onClick={() => {
                setGoal(target);
                setStep(2);
              }}
            >
              Plus tard
            </Button>
          </div>
        </div>
      )}

      {step === 0 && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Touche celles que tu as. Tu pourras changer les noms et les coefficients ensuite.
          </p>
          <div role="group" aria-label="Matières" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {STARTER_SUBJECTS.map((name) => {
              const on = picked.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked(on ? picked.filter((p) => p !== name) : [...picked, name])}
                  className={cn(
                    "relative flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1.5 py-2 text-center text-xs leading-tight font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    on ? "border-primary bg-brand-soft" : "border-border bg-card",
                  )}
                >
                  <span aria-hidden className="text-2xl leading-none">
                    {subjectEmoji(name)}
                  </span>
                  <span className="break-words">{name}</span>
                  {on && (
                    <span
                      aria-hidden
                      className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-primary text-[11px] text-primary-foreground"
                    >
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ChunkyButton type="button" disabled={pending || picked.length === 0} onClick={saveSubjects}>
              {pending
                ? "…"
                : picked.length === 0
                  ? "Ajouter"
                  : `Ajouter ${picked.length} matière${picked.length > 1 ? "s" : ""}`}
            </ChunkyButton>
            {pronote && (
              <Link
                href="/notes/pronote"
                className="inline-flex min-h-11 items-center text-sm font-bold text-brand-text underline underline-offset-4"
              >
                Importer depuis Pronote
              </Link>
            )}
            <Link
              href="/notes/importer#importer"
              className="inline-flex min-h-11 items-center text-sm font-bold text-brand-text underline underline-offset-4"
            >
              J&apos;ai un relevé de notes
            </Link>
            <Link
              href="/notes/importer#ajouter-matiere"
              className="inline-flex min-h-11 items-center text-sm font-bold text-brand-text underline underline-offset-4"
            >
              Une autre matière
            </Link>
          </div>
          <p className="rounded-2xl bg-[#e3f2ed] px-4 py-3 text-sm font-semibold text-[#12503d] dark:bg-[#173c36] dark:text-[#bfe3d7]">
            Ensuite : ta première séance de {FIRST_SESSION_MINUTES} min plante ton premier arbre 🌱
          </p>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {FIRST_SESSION_MINUTES} minutes suffisent pour une première pousse. Plus tu restes concentré, plus
            ton arbre grandit.
          </p>
          <ul className="grid grid-cols-3 gap-2" aria-label="Les arbres de la forêt">
            {TREES.map((t) => (
              <li key={t.name} className="rounded-2xl bg-brand-soft p-3 text-center">
                <span aria-hidden className="block text-3xl">
                  {t.emoji}
                </span>
                <span className="block text-sm font-bold">{t.name}</span>
                <span className="block text-xs">dès {t.minutes} min</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2">
            <ChunkyButton type="button" className="w-full" disabled={pending} onClick={() => finish(true)}>
              {pending ? "Lancement…" : `Lancer ma première séance · ${FIRST_SESSION_MINUTES} min`}
            </ChunkyButton>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={pending}
              onClick={() => finish(false)}
            >
              Plus tard
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
