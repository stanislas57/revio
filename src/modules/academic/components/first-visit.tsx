"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChunkyButton } from "@/components/revio/chunky-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { STARTER_GOALS, STARTER_SUBJECTS } from "../domain/starter-subjects";
import { addStarterSubjects, setTargetAverage } from "../server/actions";

const STEPS = ["Ton objectif", "Tes matières", "Ta forêt"] as const;

/** The tree sizes of the forest (D-70): same thresholds as TREE_TIERS, written for the first visit. */
const TREES = [
  { emoji: "🌱", name: "Pousse", minutes: 10 },
  { emoji: "🌿", name: "Arbuste", minutes: 25 },
  { emoji: "🌳", name: "Arbre", minutes: 45 },
] as const;

const chip =
  "inline-flex min-h-11 items-center justify-center rounded-full border-2 px-4 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

/**
 * The first visit of « Mes notes » (variant B, D-90), for an account with no subject: three short steps, each one a
 * real action. 1. the goal (saved), 2. the subjects (created, coefficient 1, editable), 3. the forest the sessions grow.
 */
export function FirstVisit({ target }: { target: number | null }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<number | null>(target);
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const saveGoal = (value: number | null) =>
    start(async () => {
      if (value !== null) {
        const res = await setTargetAverage(value);
        if (!res.ok) return setError(res.error.message);
      }
      setError(null);
      setStep(1);
    });

  const saveSubjects = () =>
    start(async () => {
      const res = await addStarterSubjects(picked);
      if (!res.ok) return setError(res.error.message);
      setError(null);
      setStep(2);
    });

  return (
    <section
      aria-labelledby="first-visit-title"
      className="space-y-5 [border-radius:34px_28px_38px_30px] border-[1.5px] border-revio-lilac-line bg-card p-5 md:p-7"
    >
      <div className="space-y-2">
        <p className="text-sm font-semibold text-brand-text">Bienvenue sur Revio</p>
        <h2 id="first-visit-title" className="font-heading text-2xl font-black">
          {step === 0 && "Quelle moyenne vises-tu ?"}
          {step === 1 && "Quelles matières as-tu ?"}
          {step === 2 && "Révise, et ta forêt pousse"}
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

      {step === 0 && (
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
            <ChunkyButton type="button" disabled={pending || goal === null} onClick={() => saveGoal(goal)}>
              {pending ? "…" : "Continuer"}
            </ChunkyButton>
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              disabled={pending}
              onClick={() => saveGoal(null)}
            >
              Plus tard
            </Button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Touche celles que tu as. Tu pourras changer les noms et les coefficients ensuite.
          </p>
          <div role="group" aria-label="Matières" className="flex flex-wrap gap-2">
            {STARTER_SUBJECTS.map((name) => {
              const on = picked.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked(on ? picked.filter((p) => p !== name) : [...picked, name])}
                  className={cn(chip, on ? "border-primary bg-brand-soft" : "border-border")}
                >
                  {on && <span aria-hidden>✓ </span>}
                  {name}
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
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Chaque séance de révision plante un arbre. Plus tu restes concentré, plus il grandit.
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
          <div className="flex flex-wrap gap-3">
            <ChunkyButton asChild>
              <Link href="/focus">Lancer ma première séance</Link>
            </ChunkyButton>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => router.refresh()}>
              Voir mes notes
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
