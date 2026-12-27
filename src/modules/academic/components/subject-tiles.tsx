import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatAverage1 } from "../domain/format";
import { gradeToAim, type Aim } from "../domain/notes-play";
import { lastGrades } from "../domain/overview";
import type { Subject } from "../domain/types";
import { weightedAverage } from "../domain/weighted-average";
import { MiniCurve } from "./mini-curve";
import { softBg, subjectTint } from "./tints";

function aimLabel(aim: Aim): string | null {
  if (aim.kind === "reached") return "✓ objectif atteint";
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
          const tint = subjectTint(s, i);
          const average = weightedAverage(s.grades);
          const label = aimLabel(gradeToAim(s, target));
          return (
            <li key={s.id}>
              <Link
                href={`/notes/matieres/${s.id}`}
                className={cn(
                  "flex h-full min-h-[132px] flex-col gap-1.5 border-2 border-transparent p-4 transition-transform duration-200 outline-none hover:-translate-y-1 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                  i % 2 ? "[border-radius:26px_20px_28px_22px]" : "[border-radius:20px_28px_22px_26px]",
                )}
                style={{ background: softBg(tint) }}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="leading-tight font-semibold break-words">{s.name}</span>
                  <span
                    aria-hidden
                    className="mt-1 size-3 shrink-0 rounded-full"
                    style={{ background: tint }}
                  />
                </span>
                <span className="font-heading text-3xl font-black tabular-nums">
                  {average === null ? "—" : formatAverage1(average)}
                  {average === null && <span className="sr-only"> pas encore de note</span>}
                </span>
                <MiniCurve values={lastGrades(s, 6).map((g) => (g.value / g.maxValue) * 20)} color={tint} />
                {label && (
                  <span className="mt-auto self-start rounded-full bg-card px-2 py-0.5 text-xs font-bold">
                    {label}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
