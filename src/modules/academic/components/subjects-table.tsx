import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Subject } from "../domain/types";
import { SUBJECT_KIND_TAGS } from "../domain/types";
import { formatAverage1, formatCoefficient } from "../domain/format";
import { gradeChip, lastGrades } from "../domain/overview";
import { weightedAverage } from "../domain/weighted-average";
import { cardRadius } from "@/components/revio/organic-radius";

const COLUMNS = "md:grid-cols-[1.5fr_1.6fr_0.6fr_1.3fr_0.7fr]";

/** Row backgrounds in the design's order: lilac, outlined, lilac, outlined, blush, outlined. */
const TINTS = [
  {
    row: "bg-revio-lilac",
    chip: "bg-background text-foreground",
    track: "bg-background",
    tag: "bg-background",
  },
  {
    row: "border-[1.5px] border-revio-lilac-line bg-card",
    chip: "bg-brand-soft",
    track: "bg-revio-band",
    tag: "bg-brand-soft",
  },
  {
    row: "bg-revio-lilac",
    chip: "bg-background text-foreground",
    track: "bg-background",
    tag: "bg-background",
  },
  {
    row: "border-[1.5px] border-revio-lilac-line bg-card",
    chip: "bg-brand-soft",
    track: "bg-revio-band",
    tag: "bg-brand-soft",
  },
  {
    row: "bg-revio-blush",
    chip: "bg-background text-foreground",
    track: "bg-background",
    tag: "bg-background",
  },
  {
    row: "border-[1.5px] border-revio-lilac-line bg-card",
    chip: "bg-brand-soft",
    track: "bg-revio-band",
    tag: "bg-brand-soft",
  },
] as const;

/**
 * « Matières et notes » as in the design: one row per subject with its last grades, its coefficient, a bar towards
 * its goal and its average. The subject to work on (the lowest average under its goal) gets the magenta ring. A row
 * leads to the subject, where grades are added and edited. Goal bar = average / goal, capped; no goal, no bar.
 */
export function SubjectsTable({
  subjects,
  overallTarget,
  toWork,
}: {
  subjects: Subject[];
  overallTarget: number | null;
  toWork: string | null;
}) {
  return (
    <div className="overflow-x-auto">
      <div className="flex flex-col gap-2 md:min-w-[600px]">
        <div
          aria-hidden
          className={cn(
            "hidden gap-3 px-3.5 text-xs font-semibold text-revio-text-readable md:grid",
            COLUMNS,
          )}
        >
          <span>Matière</span>
          <span>Dernières notes</span>
          <span>Coef.</span>
          <span>Objectif</span>
          <span className="text-right">Moyenne</span>
        </div>
        <ul className="flex flex-col gap-2">
          {subjects.map((s, i) => {
            const average = weightedAverage(s.grades);
            const goal = s.targetAverage ?? overallTarget;
            const work = s.id === toWork;
            const t = TINTS[i % TINTS.length]!;
            const chip = work ? "bg-revio-social-soft text-foreground" : t.chip;
            const pct =
              average !== null && goal !== null && goal > 0 ? Math.min(100, (average / goal) * 100) : null;
            return (
              <li key={s.id}>
                <Link
                  href={`/notes/matieres/${s.id}`}
                  style={cardRadius(i)}
                  className={cn(
                    "grid min-h-[52px] grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 px-3.5 py-2.5 text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:py-0",
                    COLUMNS,
                    work ? "bg-card shadow-[0_0_0_2px_var(--revio-social)]" : t.row,
                    s.archived && "opacity-70",
                  )}
                >
                  <strong className="font-heading text-[15px] font-bold break-words">
                    {s.name}
                    {s.kind && (
                      <span
                        className={cn(
                          "ml-1.5 rounded-full px-[7px] py-0.5 align-middle text-[11px] font-semibold text-brand-text",
                          work ? "bg-revio-social-soft" : t.tag,
                        )}
                      >
                        <span className="sr-only">{`, ${SUBJECT_KIND_TAGS[s.kind] === "Spé" ? "spécialité" : s.kind === "core" ? "tronc commun" : "option"} `}</span>
                        <span aria-hidden>{SUBJECT_KIND_TAGS[s.kind]}</span>
                      </span>
                    )}
                    {work && (
                      <span className="ml-1.5 text-[11px] font-bold text-revio-social-text">
                        à travailler
                      </span>
                    )}
                  </strong>
                  <strong className="font-heading text-xl font-bold tabular-nums md:order-last md:text-right">
                    {average === null ? "—" : formatAverage1(average)}
                  </strong>
                  <span className="col-span-2 flex flex-wrap items-center gap-1 text-xs tabular-nums md:col-span-1">
                    {lastGrades(s).map((g, k) => (
                      <span
                        key={g.id}
                        className={cn(
                          "px-[7px] py-0.5",
                          k % 2 ? "[border-radius:6px_8px_6px_8px]" : "[border-radius:8px_6px_8px_6px]",
                          chip,
                        )}
                      >
                        {gradeChip(g)}
                      </span>
                    ))}
                    {s.grades.length === 0 && <span className="text-revio-text-readable">Aucune note</span>}
                    <span className="ml-1 text-revio-text-readable md:hidden">
                      coef. {formatCoefficient(s.coefficient)}
                    </span>
                  </span>
                  <span className="hidden text-[13px] text-revio-text-readable md:block">
                    {formatCoefficient(s.coefficient)}
                  </span>
                  <span className="hidden items-center gap-2 text-xs text-revio-text-readable md:flex">
                    {pct === null || goal === null ? (
                      "—"
                    ) : (
                      <>
                        <span
                          aria-hidden
                          className={cn("h-1.5 grow rounded-full", work ? "bg-revio-social-soft" : t.track)}
                        >
                          <span
                            className={cn(
                              "block h-1.5 rounded-full",
                              work ? "bg-revio-social" : "bg-primary",
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        </span>
                        <span className="tabular-nums">
                          <span className="sr-only">Objectif </span>
                          {formatCoefficient(Math.round(goal * 10) / 10)}
                        </span>
                      </>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
