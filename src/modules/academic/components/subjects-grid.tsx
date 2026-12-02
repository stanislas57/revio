import Link from "next/link";
import { cn } from "@/lib/utils";
import { OrganicDropdown } from "@/components/revio/organic-dropdown";
import { cardRadius } from "@/components/revio/organic-radius";
import type { Grade, Subject } from "../domain/types";
import { GRADE_KIND_LABELS, SUBJECT_KIND_TAGS } from "../domain/types";
import { formatShortDate } from "../domain/dates";
import { formatAverage1, formatCoefficient } from "../domain/format";
import { gradeChip, lastGrades } from "../domain/overview";
import { splitVisible, VISIBLE_GRADES, VISIBLE_SUBJECTS } from "../domain/visible-split";
import { weightedAverage } from "../domain/weighted-average";
import type { NotesOverview } from "../server/overview";
import { SubjectsTable } from "./subjects-table";

/** Backgrounds of the big cards, in the design's order: lilac, blush, outlined, then again. */
const TINTS = [
  {
    card: "bg-revio-lilac",
    chip: "bg-background text-foreground",
    track: "bg-background",
    tag: "bg-background",
  },
  {
    card: "bg-revio-blush",
    chip: "bg-background text-foreground",
    track: "bg-background",
    tag: "bg-background",
  },
  {
    card: "border-[1.5px] border-revio-lilac-line bg-card",
    chip: "bg-brand-soft",
    track: "bg-revio-band",
    tag: "bg-brand-soft",
  },
] as const;

/**
 * « Matières et notes » on a computer (D-50): one BIG card per subject, side by side (two or three a row), instead of
 * a table of thin rows. Same figures as the table: last grades, coefficient, bar towards the goal, average. The
 * subject to work on (the lowest average under its goal) gets the magenta ring. A card leads to the subject.
 */
export function SubjectsGridSection({ data }: { data: NotesOverview }) {
  const { snapshot, dashboard, toWork } = data;
  const archived = snapshot.subjects.filter((s) => s.archived);
  return (
    <section aria-labelledby="matieres" className="flex min-w-0 flex-col gap-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="matieres" className="font-heading text-3xl font-extrabold tracking-[-0.02em]">
          Matières et notes
        </h2>
        <span className="text-sm text-revio-text-readable">
          {dashboard.activeSubjects.length} matière{dashboard.activeSubjects.length > 1 ? "s" : ""}
        </span>
      </div>
      <SubjectCardList
        subjects={dashboard.activeSubjects}
        overallTarget={snapshot.targetAverage}
        toWork={toWork}
      />
      {archived.length > 0 && (
        <details className="space-y-3">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-medium">
            Matières archivées ({archived.length})
          </summary>
          <SubjectsTable subjects={archived} overallTarget={snapshot.targetAverage} toWork={null} />
        </details>
      )}
    </section>
  );
}

/**
 * The subjects as big cards (D-64): three at once, each with its average and its last three grades; the others are in
 * « Toutes mes matières (N) », a dropdown that exists only when there are more than three. Same cards inside.
 */
export function SubjectCardList({
  subjects,
  overallTarget,
  toWork,
}: {
  subjects: Subject[];
  overallTarget: number | null;
  toWork: string | null;
}) {
  const { shown, rest } = splitVisible(subjects, VISIBLE_SUBJECTS);
  const grid = "grid gap-5 sm:grid-cols-2 2xl:grid-cols-3";
  const card = (s: Subject, i: number) => (
    <li key={s.id} className="flex">
      <SubjectBigCard subject={s} index={i} overallTarget={overallTarget} work={s.id === toWork} />
    </li>
  );
  return (
    <div className="space-y-5">
      <ul aria-label="Mes matières" className={grid}>
        {shown.map((s, i) => card(s, i))}
      </ul>
      {rest.length > 0 && (
        <OrganicDropdown label={`Toutes mes matières (${subjects.length})`} index={1}>
          <ul aria-label="Les autres matières" className={grid}>
            {rest.map((s, i) => card(s, i + shown.length))}
          </ul>
        </OrganicDropdown>
      )}
    </div>
  );
}

/** Every grade of a subject, the newest first: its label (or its kind), its day, its value and its weight. */
function AllGrades({ grades }: { grades: Grade[] }) {
  const sorted = [...grades].sort((a, b) => (b.gradedOn ?? "").localeCompare(a.gradedOn ?? ""));
  return (
    <ul className="space-y-1.5 text-sm">
      {sorted.map((g) => (
        <li
          key={g.id}
          className="flex items-center justify-between gap-3 [border-radius:14px_10px_14px_10px] bg-background px-3 py-2 text-foreground"
        >
          <span className="min-w-0">
            <span className="block font-semibold [overflow-wrap:anywhere]">
              {g.label ?? GRADE_KIND_LABELS[g.kind]}
            </span>
            <span className="block text-xs text-revio-text-readable">
              {g.gradedOn ? formatShortDate(g.gradedOn) : "Sans date"}
              {g.coefficient !== 1 && ` · coef. ${formatCoefficient(g.coefficient)}`}
            </span>
          </span>
          <strong className="shrink-0 font-heading text-base tabular-nums">{gradeChip(g)}</strong>
        </li>
      ))}
    </ul>
  );
}

function SubjectBigCard({
  subject: s,
  index,
  overallTarget,
  work,
}: {
  subject: Subject;
  index: number;
  overallTarget: number | null;
  work: boolean;
}) {
  const average = weightedAverage(s.grades);
  const goal = s.targetAverage ?? overallTarget;
  const t = TINTS[index % TINTS.length]!;
  const pct = average !== null && goal !== null && goal > 0 ? Math.min(100, (average / goal) * 100) : null;
  const chip = work ? "bg-revio-social-soft text-foreground" : t.chip;
  const gap = average !== null && goal !== null ? Math.round((goal - average) * 10) / 10 : null;
  return (
    // The whole card leads to the subject through the link of its name (stretched over the card); the dropdown of the
    // grades sits above that link (z-10), so it keeps its own button.
    <div
      style={cardRadius(index)}
      className={cn(
        "relative flex w-full flex-col justify-between gap-5 p-6 text-foreground transition-transform motion-safe:hover:-translate-y-0.5 sm:min-h-[220px] sm:gap-6 sm:p-7",
        work ? "bg-card shadow-[0_0_0_3px_var(--revio-social)]" : t.card,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <strong className="min-w-0 font-heading text-2xl leading-tight font-extrabold break-words">
          <Link
            href={`/notes/matieres/${s.id}`}
            className="outline-none after:absolute after:inset-0 after:[border-radius:inherit] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
          >
            {s.name}
            {s.kind && (
              <span
                className={cn(
                  "ml-2 rounded-full px-2 py-0.5 align-middle text-xs font-semibold text-brand-text",
                  work ? "bg-revio-social-soft" : t.tag,
                )}
              >
                <span className="sr-only">{`, ${SUBJECT_KIND_TAGS[s.kind] === "Spé" ? "spécialité" : s.kind === "core" ? "tronc commun" : "option"} `}</span>
                <span aria-hidden>{SUBJECT_KIND_TAGS[s.kind]}</span>
              </span>
            )}
            {work && (
              <span className="mt-1 block text-sm font-bold text-revio-social-text">à travailler</span>
            )}
          </Link>
        </strong>
        <span className="shrink-0 text-right">
          <strong className="block font-heading text-5xl leading-none font-extrabold tabular-nums">
            {average === null ? "—" : formatAverage1(average)}
          </strong>
          <span className="text-xs text-revio-text-readable">
            /20 · coef. {formatCoefficient(s.coefficient)}
          </span>
        </span>
      </div>

      <div className="space-y-4">
        <span className="flex flex-wrap items-center gap-1.5 text-sm tabular-nums">
          {lastGrades(s, VISIBLE_GRADES).map((g, k) => (
            <span
              key={g.id}
              className={cn(
                "px-2.5 py-1",
                k % 2 ? "[border-radius:8px_12px_8px_12px]" : "[border-radius:12px_8px_12px_8px]",
                chip,
              )}
            >
              {gradeChip(g)}
            </span>
          ))}
          {s.grades.length === 0 && (
            <span className="text-revio-text-readable">Pas encore de note : ajoute la première !</span>
          )}
        </span>
        {pct !== null && goal !== null && (
          <span className="flex items-center gap-3 text-sm text-revio-text-readable">
            <span
              aria-hidden
              className={cn("h-2.5 grow rounded-full", work ? "bg-revio-social-soft" : t.track)}
            >
              <span
                className={cn("block h-2.5 rounded-full", work ? "bg-revio-social" : "bg-primary")}
                style={{ width: `${pct}%` }}
              />
            </span>
            <span className="tabular-nums">
              <span className="sr-only">Objectif </span>
              {formatCoefficient(Math.round(goal * 10) / 10)}
              {gap !== null && gap > 0 && (
                <span className="text-xs"> · il manque {formatCoefficient(gap)}</span>
              )}
            </span>
          </span>
        )}
        {s.grades.length > VISIBLE_GRADES && (
          <div className="relative z-10">
            <OrganicDropdown
              size="sm"
              index={index + 2}
              label={`Voir toutes les notes (${s.grades.length})`}
              className="[&>button]:bg-background/70"
            >
              <AllGrades grades={s.grades} />
            </OrganicDropdown>
          </div>
        )}
      </div>
    </div>
  );
}
