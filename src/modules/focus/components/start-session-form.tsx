"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, BellOff, ChevronDown, Lightbulb, Search, Users, Volume2, Zap } from "lucide-react";
import { OrganicDropdown } from "@/components/revio/organic-dropdown";
import { WavyUnderline } from "@/components/revio/wavy-underline";
import { SoonBadge } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";
import type { SubjectRef } from "../domain/session-row";
import { filterSubjects, withChosen } from "../domain/subject-search";
import { startSession } from "../server/actions";

/** The three durations shown at once; the others are one tap away (D-63: three choices at a time). */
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

/** Subjects shown at once next to « Aucune matière »; the others, and the search, are behind « Toutes mes matières (N) » (D-64). */
const VISIBLE_SUBJECTS = 3;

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

/**
 * One subject as a row of the dropdown: a native radio in a label (its own group: the squares can show the same subject
 * while a search is typed, and two radios of one group cannot both be checked), text of 16 px, at least 44 px high. The colour dot never replaces the name.
 */
function SubjectRow({
  subject,
  checked,
  onChange,
  pinned = false,
}: {
  subject: SubjectRef;
  checked: boolean;
  onChange: () => void;
  pinned?: boolean;
}) {
  return (
    <li>
      <label className="relative block cursor-pointer">
        <input
          type="radio"
          name="subjectIdList"
          value={subject.id}
          checked={checked}
          onChange={onChange}
          className="peer sr-only"
        />
        <span
          className={cn(
            "flex min-h-11 items-center gap-3 bg-background px-4 py-2 text-base font-semibold transition-colors",
            CHIP,
            "peer-checked:bg-revio-deep peer-checked:text-white",
            "peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
          )}
        >
          <span
            aria-hidden
            className="size-3 shrink-0 rounded-full border border-black/10"
            style={{
              backgroundColor:
                subject.color && HEX.test(subject.color) ? subject.color : "var(--revio-lilac)",
            }}
          />
          <span className="min-w-0 [overflow-wrap:anywhere]">{subject.name}</span>
          {pinned && <span className="ml-auto shrink-0 text-sm font-normal opacity-90">Ta matière</span>}
        </span>
      </label>
    </li>
  );
}

/**
 * The inside of « Toutes mes matières (N) »: a search field (case and accents ignored), then the subjects that are
 * not already shown as squares, or every match while a search is typed. The chosen subject stays in the list,
 * selected, even when the search filters it out. Nothing found: a kind message.
 */
function SubjectSearchList({
  subjects,
  rest,
  subjectId,
  onChoose,
  query,
  onQueryChange,
}: {
  subjects: SubjectRef[];
  rest: SubjectRef[];
  subjectId: string;
  onChoose: (id: string) => void;
  query: string;
  onQueryChange: (query: string) => void;
}) {
  const inputId = useId();
  const searching = query.trim() !== "";
  const results = searching ? filterSubjects(subjects, query) : rest;
  const { items, pinned } = searching
    ? withChosen(results, subjects, subjectId)
    : { items: results, pinned: null };
  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold">
          Chercher une matière
        </label>
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-revio-text-readable"
          />
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              // Enter filters nothing more: it must not submit the form and start a session by mistake.
              if (e.key === "Enter") e.preventDefault();
            }}
            autoComplete="off"
            placeholder="Ex. maths"
            className={cn(
              "min-h-11 w-full border bg-background pr-4 pl-12 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
              CHIP,
            )}
          />
        </div>
      </div>
      {results.length === 0 && (
        <p role="status" className="px-1 text-base text-revio-text-readable">
          Aucune matière ne ressemble à « {query.trim()} ». Essaie un autre mot.
        </p>
      )}
      {items.length > 0 && (
        <ul aria-label="Matières" className="space-y-1.5">
          {items.map((s) => (
            <SubjectRow
              key={s.id}
              subject={s}
              checked={subjectId === s.id}
              onChange={() => onChoose(s.id)}
              pinned={pinned?.id === s.id}
            />
          ))}
        </ul>
      )}
      {searching && results.length > 0 && (
        <p role="status" className="sr-only">
          {results.length} matière{results.length > 1 ? "s" : ""} trouvée{results.length > 1 ? "s" : ""}
        </p>
      )}
    </div>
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
 * The preparation of a Focus session as ONE short flow (D-63): « Qu'est-ce que tu révises ? » (the subject an exam suggests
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

  // While a search is typed its results list every match, the squares included: the squares step aside (inert) so
  // that no subject is offered twice.
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";

  // The suggested subject first, then the others. A chosen subject that is not among the squares is named on the
  // closed dropdown (« Choisie : … ») and stays checked inside it.
  const ordered = suggested ? [suggested, ...subjects.filter((s) => s.id !== suggested.id)] : subjects;
  const visible = ordered.slice(0, VISIBLE_SUBJECTS);
  const hidden = ordered.slice(VISIBLE_SUBJECTS);
  const chosenHidden = hidden.find((s) => s.id === subjectId);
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
        {subjects.length === 0 && (
          <p className="[border-radius:26px_22px_28px_24px/22px_28px_24px_26px] bg-revio-lilac p-4 text-base">
            Pas encore de matière : ajoute-en une pour y rattacher tes séances.{" "}
            <Link
              href="/notes/ajouter"
              className="font-semibold text-brand-text underline underline-offset-4"
            >
              Ajouter une matière
            </Link>
          </p>
        )}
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
            <div
              inert={searching}
              aria-hidden={searching || undefined}
              className={cn(
                "grid grid-cols-[repeat(auto-fill,80px)] gap-2 transition-opacity",
                searching && "opacity-50",
              )}
            >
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
              <OrganicDropdown
                label={`Toutes mes matières (${subjects.length})`}
                hint={chosenHidden ? `Choisie : ${chosenHidden.name}` : undefined}
                index={2}
              >
                <SubjectSearchList
                  subjects={ordered}
                  rest={hidden}
                  subjectId={subjectId}
                  onChoose={setSubjectId}
                  query={query}
                  onQueryChange={setQuery}
                />
              </OrganicDropdown>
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
