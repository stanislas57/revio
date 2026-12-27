import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatAverage1 } from "../domain/format";
import { gradeToAim, type Aim } from "../domain/notes-play";
import { lastGrades } from "../domain/overview";
import type { Subject } from "../domain/types";
import { weightedAverage } from "../domain/weighted-average";
import { MiniCurve } from "./mini-curve";
import { subjectEmoji, tileHue } from "../domain/subject-look";

function aimLabel(aim: Aim): string | null {
  if (aim.kind === "reached") return "✓ atteint";
  if (aim.kind === "aim") return `vise ${formatAverage1(aim.value)}`;
  if (aim.kind === "far") return "objectif loin : en plusieurs notes";
  return null;
}

/**
 * The subjects as tiles (variant B, D-90): the average, the last grades as a small curve and the grade to aim for at
 * the next test. Each tile opens the subject, where its grades are managed.
 */
export function SubjectTiles({ subjects, target }: { subjects: readonly Subject[]; target: number | null }) {
  return (
    <section aria-labelledby="mes-matieres-title" className="space-y-3">
      <h2 id="mes-matieres-title" className="font-heading text-lg font-bold">
        Mes matières
      </h2>
      <ul aria-label="Mes matières" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {subjects.map((s, i) => {
          const hue = tileHue(i);
          const average = weightedAverage(s.grades);
          const label = aimLabel(gradeToAim(s, target));
          return (
            <li key={s.id}>
              <Link
                href={`/notes/matieres/${s.id}`}
                className={cn(
                  "flex h-full min-h-[148px] flex-col gap-1.5 rounded-[26px] border-2 border-transparent bg-(--tile-bg) p-4 text-(--tile-fg) transition-transform duration-200 outline-none hover:-translate-y-1 hover:rotate-[-1deg] focus-visible:ring-4 focus-visible:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:hover:rotate-0 dark:bg-(--tile-bg-dark) dark:text-(--tile-fg-dark)",
                  i % 2 && "hover:rotate-[1deg]",
                )}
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
                  <span aria-hidden className="text-2xl leading-none">
                    {subjectEmoji(s.name)}
                  </span>
                  {label && (
                    <span className="rounded-full bg-white/80 px-2 py-0.5 text-right text-xs font-bold dark:bg-black/30">
                      {label}
                    </span>
                  )}
                </span>
                <span className="leading-tight font-semibold break-words">{s.name}</span>
                <span className="font-heading text-3xl font-black tabular-nums">
                  {average === null ? "—" : formatAverage1(average)}
                  {average === null && <span className="sr-only"> pas encore de note</span>}
                </span>
                <span className="mt-auto">
                  <MiniCurve
                    values={lastGrades(s, 6).map((g) => (g.value / g.maxValue) * 20)}
                    color="currentColor"
                  />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
