"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BellOff, ChevronDown, Lightbulb, Users, Volume2, Zap } from "lucide-react";
import { WavyUnderline } from "@/components/revio/wavy-underline";
import { SoonBadge } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";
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
      {d.label}
    </label>
  );
}

/**
 * The start of a Focus session (D-71): pick one of the preset durations and press « Lancer ». No subject is asked for; a
 * session opened from a subject (« Lancer un focus ») keeps it, and says so. Sharing and what does not exist yet (with a
 * friend, in a room, goals, do not disturb, ambiance) are in « Options », closed.
 */
export function StartSessionForm({
  defaultShare = true,
  subject = null,
}: {
  /** Initial state of the sharing box (the user's default visibility). */
  defaultShare?: boolean;
  /** The subject chosen before arriving here (a link from the home or from Notes). */
  subject?: SubjectRef | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [planned, setPlanned] = useState("45");
  const label = planned
    ? `Lancer ${DURATIONS.find((d) => d.value === planned)?.label}`
    : "Lancer le chrono libre";

  return (
    <section id="nouvelle-seance" aria-labelledby="start-title" className="scroll-mt-20 space-y-6">
      <header className="space-y-3">
        <p className="text-sm font-semibold text-revio-text-secondary">Nouvelle session de focus</p>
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
          const form = new FormData(e.currentTarget);
          startTransition(async () => {
            const res = await startSession({
              mode: planned ? "countdown" : "free",
              plannedMinutes: planned ? Number(planned) : undefined,
              visibility: form.get("share") === "on" ? "friends" : "private",
              subjectId: subject?.id,
            });
            setError(res.ok ? null : res.error.message);
            // The server action does not revalidate the page: show the running session.
            if (res.ok) router.refresh();
          });
        }}
      >
        {subject && (
          <p className="flex flex-wrap items-center gap-x-3 text-base text-revio-text-readable">
            <span>
              Séance pour <strong className="font-heading text-foreground">{subject.name}</strong>
            </span>
            <Link
              href="/focus"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-text underline underline-offset-4"
            >
              Sans matière
            </Link>
          </p>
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
            <label className="flex min-h-11 items-start gap-3">
              <input
                type="checkbox"
                name="share"
                defaultChecked={defaultShare}
                className="mt-0.5 size-5 accent-primary"
              />
              <span>
                <span className="font-heading font-bold text-foreground">Partager avec mes amis</span>
                <span className="block text-xs">
                  Ils te verront « en révision » puis la séance apparaîtra dans leur fil. Jamais tes notes.
                </span>
              </span>
            </label>
            <div role="group" aria-label="Bientôt" className="space-y-2">
              <p className="flex flex-wrap items-center gap-2">
                <Users className="size-4" aria-hidden /> Avec un ami ou en salle <SoonBadge />{" "}
                <Link
                  href="/apercu/focus"
                  className="font-semibold text-brand-text underline underline-offset-4"
                >
                  Voir l&apos;aperçu
                </Link>
              </p>
              <p className="flex flex-wrap items-center gap-2">
                <Lightbulb className="size-4" aria-hidden /> Objectifs de la session <SoonBadge />
              </p>
              <p className="flex flex-wrap items-center gap-2">
                <BellOff className="size-4" aria-hidden /> Ne pas déranger :{" "}
                <Link
                  href="/focus/concentration"
                  className="font-semibold text-brand-text underline underline-offset-4"
                >
                  prépare ton téléphone
                </Link>
              </p>
              <p className="flex flex-wrap items-center gap-2">
                <Volume2 className="size-4" aria-hidden /> Son d&apos;ambiance <SoonBadge />{" "}
                <Link
                  href="/apercu/focus-ambiance"
                  className="font-semibold text-brand-text underline underline-offset-4"
                >
                  Voir l&apos;aperçu
                </Link>
              </p>
            </div>
          </div>
        </details>
      </form>
    </section>
  );
}
