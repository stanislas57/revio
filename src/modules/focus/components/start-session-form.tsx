"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, BellOff, ChevronDown, Lightbulb, Users, Volume2, Zap } from "lucide-react";
import { WavyUnderline } from "@/components/revio/wavy-underline";
import { SoonBadge } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";
import type { SubjectRef } from "../domain/session-row";
import { startSession } from "../server/actions";

/** The three durations shown at once; the others are one tap away (D-60: three choices at a time). */
const MAIN_DURATIONS = [
  { value: "25", label: "25 min" },
  { value: "45", label: "45 min" },
  { value: "60", label: "1 h" },
];
const MORE_DURATIONS = [
  { value: "90", label: "1 h 30" },
  { value: "", label: "Chrono libre" },
];
const ALL_DURATIONS = [...MAIN_DURATIONS, ...MORE_DURATIONS];

/** Subjects shown at once next to « Aucune matière »; the others are behind « Toutes mes matières ». */
const VISIBLE_SUBJECTS = 2;

const HEX = /^#[0-9a-fA-F]{6}$/;
const CHIP = "[border-radius:22px_16px_20px_18px/18px_22px_16px_20px]";

/**
 * One subject as a small square (80 px) with the typography of the site's cards. A native radio inside a label: the form
 * reads it (`subjectId`), the keyboard and screen readers know it. The colour of the subject is a small dot; the name is
 * always written, never the colour alone.
 */
function SubjectSquare({
  value,
  name,
  color,
  checked,
  onChange,
  children,
}: {
  value: string;
  name: string;
  color?: string | null;
  checked: boolean;
  onChange: () => void;
  children?: React.ReactNode;
}) {
  return (
    <label className="relative block size-20 cursor-pointer" title={name}>
      <input
        type="radio"
        name="subjectId"
        value={value}
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        className={cn(
          "flex size-full flex-col justify-between gap-1 [border-radius:20px_16px_22px_18px/18px_22px_16px_20px] bg-background p-2 text-left transition-colors",
          "peer-checked:bg-revio-deep peer-checked:text-white",
          "peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
        )}
      >
        {children ?? (
          <span
            aria-hidden
            className="size-2.5 rounded-full border border-black/10"
            style={{ backgroundColor: color && HEX.test(color) ? color : "var(--revio-lilac)" }}
          />
        )}
        <span className="line-clamp-3 font-heading text-xs leading-tight font-bold [overflow-wrap:anywhere] hyphens-auto">
          {name}
        </span>
      </span>
    </label>
  );
}

function DurationPill({
  d,
  checked,
  onChange,
}: {
  d: { value: string; label: string };
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={cn(
        "flex min-h-14 cursor-pointer items-center justify-center border-[1.5px] border-revio-lilac-line bg-card px-2 text-center font-heading text-base font-bold has-checked:border-transparent has-checked:bg-revio-deep has-checked:text-white has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
        CHIP,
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
 * The preparation of a Focus session as ONE short flow (D-60): « Qu'est-ce que tu révises ? » (the subject an exam suggests
 * and two others, the rest one tap away), the duration (three choices, two more one tap away) and the big « Lancer » button.
 * Sharing and what does not exist yet (with a friend, in a room, goals, do not disturb, ambiance) are in « Options », closed.
 */
export function StartSessionForm({
  subjects,
  defaultShare = true,
  suggestion = null,
  initialSubjectId = "",
}: {
  subjects: SubjectRef[];
  /** Initial state of the sharing box (the user's default visibility). */
  defaultShare?: boolean;
  /** The subject of the next exam, when there is one: « Suggéré : contrôle dans 2 jours ». */
  suggestion?: { subjectId: string; text: string } | null;
  /** A subject chosen before arriving here (« Lancer un focus » from the home). */
  initialSubjectId?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [planned, setPlanned] = useState("45");
  const suggested = suggestion ? subjects.find((s) => s.id === suggestion.subjectId) : undefined;
  const label = planned
    ? `Lancer ${ALL_DURATIONS.find((d) => d.value === planned)?.label}`
    : "Lancer le chrono libre";

  // The suggested subject first, then the others; the chosen one is always among the visible ones.
  const ordered = suggested ? [suggested, ...subjects.filter((s) => s.id !== suggested.id)] : subjects;
  const chosen = ordered.find((s) => s.id === subjectId);
  const visible = ordered.slice(0, VISIBLE_SUBJECTS);
  if (chosen && !visible.some((s) => s.id === chosen.id)) visible[VISIBLE_SUBJECTS - 1] = chosen;
  const hidden = ordered.filter((s) => !visible.some((v) => v.id === s.id));
  const moreChosen = MORE_DURATIONS.some((d) => d.value === planned);

  const square = (s: SubjectRef) => (
    <SubjectSquare
      key={s.id}
      value={s.id}
      name={s.name}
      color={s.color}
      checked={subjectId === s.id}
      onChange={() => setSubjectId(s.id)}
    />
  );

  return (
    <section id="nouvelle-seance" aria-labelledby="start-title" className="scroll-mt-20 space-y-6">
      <header className="space-y-3">
        <p className="text-sm font-semibold text-revio-text-secondary">Nouvelle session de focus</p>
        <h2
          id="start-title"
          className="font-heading text-3xl leading-tight font-extrabold tracking-[-0.03em] sm:text-4xl"
        >
          Qu&apos;est-ce que tu révises ?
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
              subjectId: subjectId || undefined,
            });
            setError(res.ok ? null : res.error.message);
            // The server action does not revalidate the page: show the running session.
            if (res.ok) router.refresh();
          });
        }}
      >
        {subjects.length > 0 && (
          <fieldset
            className="space-y-3 [border-radius:30px_26px_32px_28px/26px_32px_28px_30px] bg-revio-lilac p-5"
            aria-label="Matière"
          >
            <legend className="sr-only">Matière</legend>
            {suggested && suggestion && (
              <p className="text-sm text-revio-text-readable">
                <strong className="font-heading font-extrabold text-foreground">{suggested.name}</strong> ·
                Suggéré : {suggestion.text}
              </p>
            )}
            <div className="grid grid-cols-[repeat(auto-fill,80px)] gap-2">
              <SubjectSquare
                value=""
                name="Aucune matière"
                checked={subjectId === ""}
                onChange={() => setSubjectId("")}
              >
                <Ban className="size-4 opacity-70" aria-hidden />
              </SubjectSquare>
              {visible.map(square)}
            </div>
            {hidden.length > 0 && (
              <details className="group">
                <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-full px-3 text-sm font-bold text-brand-text outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                  Toutes mes matières{" "}
                  <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <div className="grid grid-cols-[repeat(auto-fill,80px)] gap-2 pt-2">{hidden.map(square)}</div>
              </details>
            )}
          </fieldset>
        )}

        <fieldset className="space-y-2">
          <legend className="mb-2 font-heading text-base font-bold">Combien de temps ?</legend>
          <div className="grid grid-cols-3 gap-2.5">
            {MAIN_DURATIONS.map((d) => (
              <DurationPill
                key={d.value}
                d={d}
                checked={planned === d.value}
                onChange={() => setPlanned(d.value)}
              />
            ))}
          </div>
          <details className="group" open={moreChosen || undefined}>
            <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-full px-3 text-sm font-bold text-brand-text outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
              Autre durée{" "}
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              {MORE_DURATIONS.map((d) => (
                <DurationPill
                  key={d.value || "free"}
                  d={d}
                  checked={planned === d.value}
                  onChange={() => setPlanned(d.value)}
                />
              ))}
            </div>
          </details>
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
                <BellOff className="size-4" aria-hidden /> Ne pas déranger <SoonBadge />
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
