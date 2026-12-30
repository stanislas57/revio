import Link from "next/link";
import { StatusChip, type SubjectStatus } from "./status-chip";
import { formatAverage1 } from "../domain/format";
import { gradeToAim, STEP_BY_STEP_ABOVE, type Aim } from "../domain/notes-play";
import { lastGrades } from "../domain/overview";
import type { Subject } from "../domain/types";
import { weightedAverage } from "../domain/weighted-average";
import { MiniCurve } from "./mini-curve";
import { subjectEmoji, tileHue } from "../domain/subject-look";

export function aimLabel(aim: Aim): string | null {
  if (aim.kind === "reached") return "✓ atteint";
  if (aim.kind === "aim")
    return aim.value > STEP_BY_STEP_ABOVE ? "pas à pas" : `vise ${formatAverage1(aim.value)}`;
  if (aim.kind === "far") return "objectif loin : en plusieurs notes";
  return null;
}

/** One subject tile (variant B, D-90; sober since D-98): the average, the last grades as a curve, the grade to aim for. Opens the subject. */
export function SubjectTile({
  subject: s,
  index: i,
  target,
  status,
}: {
  subject: Subject;
  /** The subject's place in the whole list: its colour stays the same wherever it is shown. */
  index: number;
  target: number | null;
  /** urgent / bientôt / ok (D-129), when the advice could be read. */
  status?: SubjectStatus;
}) {
  const hue = tileHue(i);
  const average = weightedAverage(s.grades);
  const label = aimLabel(gradeToAim(s, target));
  return (
    <Link
      href={`/notes/matieres/${s.id}`}
      className={
        "flex h-full min-h-[140px] flex-col gap-1.5 rounded-3xl border border-transparent bg-(--tile-bg) p-4 text-(--tile-fg) transition-[border-color,box-shadow] duration-200 outline-none hover:border-current/25 hover:shadow-[0_8px_24px_-16px_rgba(11,76,70,0.45)] focus-visible:ring-4 focus-visible:ring-ring/50 motion-reduce:transition-none dark:bg-(--tile-bg-dark) dark:text-(--tile-fg-dark)"
      }
      style={
        {
          "--tile-bg": hue.bg,
          "--tile-fg": hue.fg,
          "--tile-bg-dark": hue.bgDark,
          "--tile-fg-dark": hue.fgDark,
        } as React.CSSProperties
      }
    >
      <span className="flex items-start justify-between gap-2">
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/70 text-lg leading-none dark:bg-black/25"
        >
          {subjectEmoji(s.name)}
        </span>
        {label && (
          <span className="rounded-full bg-white/80 px-2 py-0.5 text-right text-xs font-semibold dark:bg-black/30">
            {label}
          </span>
        )}
      </span>
      <span className="leading-tight font-semibold break-words">{s.name}</span>
      {status && <StatusChip status={status} className="self-start" />}
      <span className="font-heading text-3xl font-bold tabular-nums">
        {average === null ? "—" : formatAverage1(average)}
        {average === null && <span className="sr-only"> pas encore de note</span>}
      </span>
      <span className="mt-auto">
        <MiniCurve values={lastGrades(s, 6).map((g) => (g.value / g.maxValue) * 20)} color="currentColor" />
      </span>
    </Link>
  );
}
