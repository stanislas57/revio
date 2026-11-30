"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, BellOff, Lightbulb, Users, UserRound, Zap } from "lucide-react";
import { WavyUnderline } from "@/components/revio/wavy-underline";
import { SoonBadge } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";
import type { SubjectRef } from "../domain/session-row";
import { startSession } from "../server/actions";

const DURATIONS = [
  { value: "25", label: "25 min" },
  { value: "45", label: "45 min" },
  { value: "60", label: "1 h" },
  { value: "90", label: "1 h 30" },
  { value: "", label: "Chrono libre" },
];

const HEX = /^#[0-9a-fA-F]{6}$/;

const CHIP = "[border-radius:22px_16px_20px_18px/18px_22px_16px_20px]";

/**
 * One subject as a small square (80 px) with the typography of the site's cards (Space Grotesk, bold). A native radio
 * inside a label: the form reads it (`subjectId`), the keyboard and screen readers know it. The colour of the subject is a
 * small dot; the name is always written, never the colour alone.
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

/** A choice that does not exist yet: shown as in the design, switched off, with « Bientôt ». Never a button that does nothing. */
function SoonChoice({ icon: Icon, title, hint }: { icon: typeof Users; title: string; hint: string }) {
  return (
    <div
      aria-disabled="true"
      className={cn(
        "flex flex-col items-center gap-1 border-[1.5px] border-dashed border-revio-lilac-line bg-card/60 p-3 text-center",
        CHIP,
      )}
    >
      <Icon className="size-5 text-revio-text-secondary" aria-hidden />
      <span className="font-heading text-sm font-bold text-revio-text-readable">{title}</span>
      <span className="text-xs text-revio-text-secondary">{hint}</span>
      <SoonBadge />
    </div>
  );
}

/**
 * The preparation screen of a Focus session, in the design (D-58): « Qu'est-ce que tu révises ? », the subject (the one an
 * exam suggests, or one of the small squares), the duration, who with (alone is real; with a friend and in a room come
 * soon), the sharing choice, and the big « Lancer » button. What has no backend yet (goals, do not disturb, ambiance) is shown
 * switched off with « Bientôt », and an aperçu leads to what it will look like.
 */
export function StartSessionForm({
  subjects,
  defaultShare = true,
  suggestion = null,
}: {
  subjects: SubjectRef[];
  /** Initial state of the sharing box (the user's default visibility). */
  defaultShare?: boolean;
  /** The subject of the next exam, when there is one: « Suggéré : contrôle dans 2 jours ». */
  suggestion?: { subjectId: string; text: string } | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [subjectId, setSubjectId] = useState("");
  const [planned, setPlanned] = useState("");
  const suggested = suggestion ? subjects.find((s) => s.id === suggestion.subjectId) : undefined;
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
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <strong className="block font-heading text-lg font-extrabold break-words">
                    {suggested.name}
                  </strong>
                  <span className="block text-sm text-revio-text-readable">Suggéré : {suggestion.text}</span>
                </span>
                <button
                  type="button"
                  disabled={subjectId === suggested.id}
                  onClick={() => setSubjectId(suggested.id)}
                  className="min-h-11 shrink-0 rounded-full px-4 text-sm font-bold text-brand-text underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:no-underline disabled:opacity-60"
                >
                  {subjectId === suggested.id ? "Choisie" : "Choisir"}
                </button>
              </div>
            )}
            {/* Small equal squares, left aligned, to see every subject at a glance (the subject is optional). */}
            <div className="grid grid-cols-[repeat(auto-fill,80px)] gap-2">
              <SubjectSquare
                value=""
                name="Aucune matière"
                checked={subjectId === ""}
                onChange={() => setSubjectId("")}
              >
                <Ban className="size-4 opacity-70" aria-hidden />
              </SubjectSquare>
              {subjects.map((s) => (
                <SubjectSquare
                  key={s.id}
                  value={s.id}
                  name={s.name}
                  color={s.color}
                  checked={subjectId === s.id}
                  onChange={() => setSubjectId(s.id)}
                />
              ))}
            </div>
            <p className="text-xs text-revio-text-readable">
              Ta matière reste privée : tes amis ne la voient que si tu l&apos;autorises dans tes réglages.
            </p>
          </fieldset>
        )}

        <fieldset className="space-y-2">
          <legend className="mb-2 font-heading text-base font-bold">Durée</legend>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {DURATIONS.map((d) => (
              <label
                key={d.value}
                className={cn(
                  "flex min-h-14 cursor-pointer items-center justify-center border-[1.5px] border-revio-lilac-line bg-card px-2 text-center font-heading text-base font-bold has-checked:border-transparent has-checked:bg-revio-deep has-checked:text-white has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
                  CHIP,
                )}
              >
                <input
                  type="radio"
                  name="plannedMinutes"
                  value={d.value}
                  checked={planned === d.value}
                  onChange={() => setPlanned(d.value)}
                  className="sr-only"
                />
                {d.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="mb-2 font-heading text-base font-bold">Avec qui ?</legend>
          <div className="grid grid-cols-3 gap-2.5">
            <div
              className={cn(
                "flex flex-col items-center gap-1 bg-primary p-3 text-center text-primary-foreground",
                CHIP,
              )}
            >
              <UserRound className="size-5" aria-hidden />
              <span className="font-heading text-sm font-bold">Seul·e</span>
              <span className="text-xs opacity-90">Minuteur</span>
            </div>
            <SoonChoice icon={Users} title="Avec un ami" hint="Série à deux" />
            <SoonChoice icon={Users} title="En salle" hint="Salle de groupe" />
          </div>
          <p className="text-xs text-revio-text-readable">
            Réviser avec un ami ou en salle arrive bientôt.{" "}
            <Link href="/apercu/focus" className="font-semibold text-brand-text underline underline-offset-4">
              Voir à quoi ça ressemblera
            </Link>
            .
          </p>
        </fieldset>

        <label className="flex min-h-11 items-start gap-3 [border-radius:26px_22px_28px_24px/22px_28px_24px_26px] bg-brand-soft p-4 text-sm">
          <input
            type="checkbox"
            name="share"
            defaultChecked={defaultShare}
            className="mt-0.5 size-5 accent-primary"
          />
          <span>
            <span className="font-heading font-bold">Partager avec mes amis</span>
            <span className="block text-xs text-revio-text-readable">
              Ils te verront « en révision » puis la séance apparaîtra dans leur fil. Jamais tes notes.
            </span>
          </span>
        </label>

        <div
          aria-label="Bientôt dans la session"
          role="group"
          className="space-y-3 [border-radius:26px_22px_28px_24px/22px_28px_24px_26px] border-[1.5px] border-dashed border-revio-lilac-line p-4 text-sm text-revio-text-readable"
        >
          <p className="flex flex-wrap items-center gap-2 font-heading font-bold text-foreground">
            <Lightbulb className="size-4" aria-hidden /> Mes objectifs pour cette session <SoonBadge />
          </p>
          <p className="flex flex-wrap items-center gap-2">
            <BellOff className="size-4" aria-hidden /> Ne pas déranger <SoonBadge />
          </p>
          <p className="flex flex-wrap items-center gap-2">
            <Zap className="size-4" aria-hidden /> Son d&apos;ambiance <SoonBadge />{" "}
            <Link
              href="/apercu/focus-ambiance"
              className="font-semibold text-brand-text underline underline-offset-4"
            >
              Voir l&apos;aperçu
            </Link>
          </p>
        </div>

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
      </form>
    </section>
  );
}
