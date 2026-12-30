import Link from "next/link";
import { ChevronDown, Plus } from "lucide-react";
import { formatAverage1, formatCoefficient } from "../domain/format";
import { gradeToAim } from "../domain/notes-play";
import { subjectEmoji, tileHue } from "../domain/subject-look";
import type { Subject } from "../domain/types";
import { weightedAverage } from "../domain/weighted-average";
import { aimLabel, SubjectTile } from "./subject-tiles";
import { StatusChip, type SubjectStatus } from "./status-chip";

const MAX_TILES = 5;

/**
 * « Mes matières » (D-96, D-99, D-133): two subjects in big tiles, then « Toutes mes matières », a section that unfolds into
 * one line per subject (name, coefficient, average and a bar out of 20), in the colour of its tile. Each tile and each
 * line opens its subject. The list scrolls when it is long.
 */
export function MySubjects({
  subjects,
  target,
  statuses,
}: {
  subjects: readonly Subject[];
  target: number | null;
  /** urgent / bientôt / ok per subject id (D-129), a Revio convention; absent if the advice could not be read. */
  statuses?: ReadonlyMap<string, SubjectStatus>;
}) {
  // Up to five subjects in tiles, then « + Matière »; beyond, the list unfolds (D-133).
  const shown = subjects.length <= MAX_TILES ? subjects : subjects.slice(0, MAX_TILES - 1);
  if (shown.length === 0) return null;
  return (
    <section aria-labelledby="mes-matieres-title" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="mes-matieres-title" className="font-heading text-lg font-bold">
          Mes matières
        </h2>
        <span className="text-sm font-semibold text-brand-text">
          {subjects.length} matière{subjects.length > 1 ? "s" : ""}
        </span>
      </div>
      <ul aria-label="Mes matières" className="grid grid-cols-2 gap-3">
        {shown.map((s, i) => (
          <li key={s.id}>
            <SubjectTile subject={s} index={i} target={target} status={statuses?.get(s.id)} />
          </li>
        ))}
        {subjects.length <= MAX_TILES && (
          <li>
            <Link
              href="/notes/importer#ajouter-matiere"
              className="flex h-full min-h-[140px] items-center justify-center gap-1 rounded-3xl border-2 border-dashed border-revio-lilac-line font-heading font-bold text-revio-text-readable outline-none hover:bg-card focus-visible:ring-4 focus-visible:ring-ring/50"
            >
              <Plus aria-hidden className="size-5" /> Matière
              <span className="sr-only"> : ajouter une matière</span>
            </Link>
          </li>
        )}
      </ul>
      {subjects.length > MAX_TILES && (
        <details className="group rounded-3xl border border-revio-lilac-line bg-card shadow-[0_10px_30px_-18px_rgba(11,76,70,0.35)]">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-3xl px-4 font-heading text-sm font-bold text-brand-text outline-none focus-visible:ring-4 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            <span>Toutes mes matières ({subjects.length})</span>
            <ChevronDown
              className="size-5 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              aria-hidden
            />
          </summary>
          <ul
            aria-label="Toutes mes matières"
            className="max-h-[22rem] space-y-1.5 overflow-y-auto overscroll-contain px-2 pb-2"
          >
            {subjects.map((s, i) => (
              <li key={s.id}>
                <SubjectLine subject={s} index={i} target={target} status={statuses?.get(s.id)} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function SubjectLine({
  subject: s,
  index,
  target,
  status,
}: {
  subject: Subject;
  index: number;
  target: number | null;
  status?: SubjectStatus;
}) {
  const hue = tileHue(index);
  const average = weightedAverage(s.grades);
  const aim = aimLabel(gradeToAim(s, target));
  return (
    <Link
      href={`/notes/matieres/${s.id}`}
      className="block rounded-2xl bg-(--line-bg) px-3 py-2.5 text-(--line-fg) transition-[filter] outline-none hover:brightness-[0.97] focus-visible:ring-4 focus-visible:ring-ring/50 dark:bg-(--line-bg-dark) dark:text-(--line-fg-dark) dark:hover:brightness-110"
      style={
        {
          "--line-bg": hue.bg,
          "--line-fg": hue.fg,
          "--line-bg-dark": hue.bgDark,
          "--line-fg-dark": hue.fgDark,
        } as React.CSSProperties
      }
    >
      <span className="flex items-center gap-3">
        <span aria-hidden className="text-lg leading-none">
          {subjectEmoji(s.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-bold">{s.name}</span>
            {status && <StatusChip status={status} />}
          </span>
          <span className="block text-xs font-medium opacity-90">
            coef. {formatCoefficient(s.coefficient)}
            {aim ? ` · ${aim}` : ""}
          </span>
        </span>
        <span className="font-heading text-xl font-bold tabular-nums">
          {average === null ? "—" : formatAverage1(average)}
          {average === null && <span className="sr-only"> pas encore de note</span>}
        </span>
      </span>
      {/* The average out of 20, as a bar: decorative, the figure is written. */}
      <span
        aria-hidden
        className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/70 dark:bg-black/30"
      >
        <span
          className="block h-full rounded-full bg-current"
          style={{ width: `${average === null ? 0 : Math.min(100, (average / 20) * 100)}%` }}
        />
      </span>
    </Link>
  );
}
