"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Zap } from "lucide-react";
import { WavyUnderline } from "@/components/revio/wavy-underline";
import { cn } from "@/lib/utils";
import { SIZE_NAMES } from "@/modules/forest/domain/forest";
import { FIRST_TREE_MINUTES, treeForPlan } from "@/modules/forest/domain/garden";
import { TreeArt } from "@/modules/forest/components/tree-art";
import type { SubjectRef } from "../domain/session-row";
import { startSession } from "../server/actions";

/** The preset durations, all shown at once (D-71). An empty value is the free stopwatch. */
const DURATIONS = [
  { value: "25", label: "25 min" },
  { value: "45", label: "45 min" },
  { value: "60", label: "1 h" },
  { value: "90", label: "1 h 30" },
  { value: "", label: "Chrono libre" },
];

const CHIP = "[border-radius:22px_16px_20px_18px/18px_22px_16px_20px]";

function DurationPill({
  d,
  checked,
  onChange,
  className,
}: {
  d: { value: string; label: string };
  checked: boolean;
  onChange: () => void;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "flex min-h-14 cursor-pointer items-center justify-center border-[1.5px] border-revio-lilac-line bg-card px-2 text-center font-heading text-base font-bold has-checked:border-transparent has-checked:bg-revio-deep has-checked:text-white has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
        CHIP,
        className,
      )}
    >
      <input
        type="radio"
        name="plannedMinutes"
        value={d.value}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span className="flex flex-col items-center gap-0.5 py-1.5">
        {/* The tree a completed session grows (D-92): decorative, the name is written. */}
        <TreeArt size={treeForPlan(d.value ? Number(d.value) : null) ?? "sprout"} className="h-8 w-auto" />
        <span>{d.label}</span>
        <span className="text-xs font-semibold opacity-90">{treeHint(d.value)}</span>
      </span>
    </label>
  );
}

function treeHint(value: string): string {
  const size = treeForPlan(value ? Number(value) : null);
  return size ? SIZE_NAMES[size] : `Pousse dès ${FIRST_TREE_MINUTES} min`;
}

/**
 * The start of a Focus session (D-71): pick one of the preset durations and press « Lancer ». No subject is asked for; a
 * session opened from a subject (« Lancer un focus ») keeps it, and says so. « Options », closed, keeps only « Avec un
 * ami » (not built yet, with its preview); sharing follows the user's setting, said there with a link to change it.
 */
export function StartSessionForm({
  defaultShare = true,
  subject = null,
  subjects = [],
  suggestedId = null,
}: {
  /** Whether the session is shared with friends: the user's setting « Partager mes séances par défaut ». */
  defaultShare?: boolean;
  /** The subject chosen before arriving here (a link from the home or from Notes). */
  subject?: SubjectRef | null;
  /** The person's subjects, to pick one (optional, D-92). */
  subjects?: readonly SubjectRef[];
  /** The subject Revio suggests: the one furthest below its goal (Revio convention). */
  suggestedId?: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [planned, setPlanned] = useState("45");
  const [subjectId, setSubjectId] = useState<string>(subject?.id ?? suggestedId ?? "");
  const chosen = subjects.find((s) => s.id === subjectId) ?? (subject?.id === subjectId ? subject : null);
  const choices = subject && !subjects.some((s) => s.id === subject.id) ? [subject, ...subjects] : subjects;
  const label = planned
    ? `Lancer ${DURATIONS.find((d) => d.value === planned)?.label}`
    : "Lancer le chrono libre";

  return (
    <section id="nouvelle-seance" aria-labelledby="start-title" className="scroll-mt-20 space-y-6">
      <header className="space-y-3">
        <h2
          id="start-title"
          className="font-heading text-3xl leading-tight font-extrabold tracking-[-0.03em] sm:text-4xl"
        >
          Prêt à réviser ?
        </h2>
        <WavyUnderline />
      </header>

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await startSession({
              mode: planned ? "countdown" : "free",
              plannedMinutes: planned ? Number(planned) : undefined,
              visibility: defaultShare ? "friends" : "private",
              subjectId: chosen?.id,
            });
            setError(res.ok ? null : res.error.message);
            // The server action does not revalidate the page: show the running session.
            if (res.ok) router.refresh();
          });
        }}
      >
        {choices.length > 0 && (
          <fieldset>
            <legend className="mb-2 font-heading text-base font-bold">Pour quelle matière ?</legend>
            <div role="radiogroup" aria-label="Pour quelle matière ?" className="flex flex-wrap gap-2">
              {[{ id: "", name: "Sans matière", color: null }, ...choices.slice(0, 8)].map((s) => (
                <button
                  key={s.id || "none"}
                  type="button"
                  role="radio"
                  aria-checked={subjectId === s.id}
                  onClick={() => setSubjectId(s.id)}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 border-[1.5px] px-4 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    CHIP,
                    subjectId === s.id
                      ? "border-transparent bg-revio-deep text-white"
                      : "border-revio-lilac-line bg-card",
                  )}
                >
                  {s.color && (
                    <span aria-hidden className="size-2.5 rounded-full" style={{ background: s.color }} />
                  )}
                  {s.name}
                  {s.id !== "" && s.id === suggestedId && (
                    <span className="rounded-full bg-revio-lime px-2 py-0.5 text-xs font-bold text-revio-midnight">
                      suggérée
                    </span>
                  )}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-revio-text-readable" aria-live="polite">
              {chosen ? (
                <>
                  Séance pour <strong className="font-heading text-foreground">{chosen.name}</strong>
                  {chosen.id === suggestedId && " : la plus loin de ton objectif (convention Revio)."}
                </>
              ) : (
                "Séance sans matière : elle compte quand même pour ta forêt."
              )}
            </p>
          </fieldset>
        )}

        <fieldset>
          <legend className="mb-2 font-heading text-base font-bold">Combien de temps ?</legend>
          <div className="grid grid-cols-6 gap-2.5">
            {DURATIONS.map((d, i) => (
              <DurationPill
                key={d.value || "free"}
                d={d}
                checked={planned === d.value}
                onChange={() => setPlanned(d.value)}
                // Three on the first row, two wider ones on the second.
                className={i < 3 ? "col-span-2" : "col-span-3"}
              />
            ))}
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="flex min-h-16 w-full items-center justify-center gap-3 rounded-full bg-[image:var(--revio-cta-gradient)] px-6 font-heading text-lg font-bold text-white shadow-[0_12px_28px_rgba(123,47,247,0.3)] transition-transform outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 disabled:opacity-60 motion-safe:active:scale-[0.98]"
        >
          <Zap aria-hidden className="size-6" />
          {pending ? "Démarrage…" : label}
        </button>

        <details className="group [border-radius:26px_22px_28px_24px/22px_28px_24px_26px] border-[1.5px] border-revio-lilac-line">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 font-heading text-sm font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            Options
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-4 border-t border-revio-lilac-line p-4 text-sm text-revio-text-readable">
            <p className="text-xs">
              Partage avec tes amis : {defaultShare ? "activé" : "désactivé"} dans{" "}
              <Link
                href="/profil#reglages"
                className="font-semibold text-brand-text underline underline-offset-4"
              >
                tes réglages
              </Link>
              .
            </p>
          </div>
        </details>
      </form>
    </section>
  );
}
