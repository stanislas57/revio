"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Trophy } from "lucide-react";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { formatAverage1 } from "../domain/format";
import { MENTIONS } from "../domain/overview";
import { compareScenarios } from "../domain/scenario-compare";
import type { Subject } from "../domain/types";
import type { SavedScenario } from "../server/scenarios";
import { ResultPop } from "./result-pop";
import { SIDE_COLORS, softBg, subjectTint } from "./tints";

const TODAY = "today";

function mentionOf(average: number | null): string | null {
  if (average === null) return null;
  return [...MENTIONS].reverse().find((m) => average >= m.min)?.label ?? null;
}

function Bar({ value, color }: { value: number | null; color: string }) {
  return (
    <span aria-hidden className="block h-2 w-full overflow-hidden rounded-full bg-muted">
      <span
        className="block h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none"
        style={{
          width: `${value === null ? 0 : Math.min(100, (value / 20) * 100)}%`,
          backgroundColor: color,
        }}
      />
    </span>
  );
}

/**
 * « Comparer deux scénarios » (D-82): A in violet, B in pink, side by side — the overall average each gives, the mention,
 * the gap, then subject by subject. « Aujourd'hui » (no added grade) can be either side. Computed by `compareScenarios`
 * (domain, tested); indicative, Revio convention.
 */
export function ScenarioCompare({ subjects, saved }: { subjects: Subject[]; saved: SavedScenario[] }) {
  const [aId, setAId] = useState(TODAY);
  const [bId, setBId] = useState(saved[0]?.id ?? TODAY);
  const inputs = useMemo(
    () => subjects.map((s) => ({ id: s.id, coefficient: s.coefficient, grades: s.grades })),
    [subjects],
  );
  const pick = (id: string) => saved.find((s) => s.id === id) ?? null;
  const a = pick(aId);
  const b = pick(bId);
  const result = useMemo(
    () => compareScenarios(inputs, a?.hypotheses ?? [], b?.hypotheses ?? []),
    [inputs, a, b],
  );
  const nameA = a?.name ?? "Aujourd'hui";
  const nameB = b?.name ?? "Aujourd'hui";
  const subjectIndex = new Map(subjects.map((s, i) => [s.id, i]));

  const sides = [
    { key: "a" as const, id: aId, set: setAId, name: nameA, value: result.overallA },
    { key: "b" as const, id: bId, set: setBId, name: nameB, value: result.overallB },
  ];

  return (
    <section
      aria-labelledby="compare-title"
      className="flex min-w-0 flex-col gap-4 [border-radius:40px_32px_44px_36px/36px_42px_32px_40px] border bg-card p-5 sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,#7b2ff7,#e0457b)] text-white"
        >
          <ArrowLeftRight className="size-5" />
        </span>
        <div>
          <h2 id="compare-title" className="font-heading text-[22px] font-bold">
            Comparer deux scénarios
          </h2>
          <p className="text-[13px] text-revio-text-readable">
            A ou B : lequel te rapproche le plus de ton objectif ?
          </p>
        </div>
      </div>

      {saved.length === 0 && (
        <p className="rounded-2xl border border-dashed p-3 text-sm text-revio-text-readable">
          Enregistre un scénario (simulateur ou propositions) pour le comparer à aujourd&apos;hui ou à un
          autre.
        </p>
      )}

      <div aria-live="polite" className="grid gap-3 sm:grid-cols-2">
        {sides.map((side) => {
          const color = SIDE_COLORS[side.key];
          const wins = result.better === side.key;
          return (
            <div
              key={side.key}
              data-side={side.key}
              className={cn(
                "flex min-w-0 flex-col gap-2 [border-radius:26px_22px_28px_24px/22px_28px_22px_26px] border-2 p-4",
                wins && "shadow-[0_10px_28px_rgba(123,47,247,0.18)]",
              )}
              style={{ borderColor: color, backgroundColor: softBg(color) }}
            >
              <Label htmlFor={`compare-${side.key}`} className="flex items-center gap-2 text-sm font-bold">
                <span
                  aria-hidden
                  className="grid size-6 place-items-center rounded-full text-xs font-extrabold text-white"
                  style={{ backgroundColor: color }}
                >
                  {side.key.toUpperCase()}
                </span>
                Scénario {side.key.toUpperCase()}
              </Label>
              <NativeSelect
                id={`compare-${side.key}`}
                value={side.id}
                onChange={(e) => side.set(e.target.value)}
                className="min-h-11 bg-card"
              >
                <option value={TODAY}>Aujourd&apos;hui (sans note ajoutée)</option>
                {saved.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </NativeSelect>
              <span className="text-[13px] text-revio-text-readable">Moyenne générale</span>
              <ResultPop value={side.value} className="text-[34px]" />
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                {wins && <Trophy aria-hidden className="size-4" style={{ color }} />}
                {mentionOf(side.value) ? `Mention ${mentionOf(side.value)}` : "Sans mention"}
                {wins && <span className="sr-only"> (le meilleur des deux)</span>}
              </span>
            </div>
          );
        })}
      </div>

      <p className="text-center font-heading text-base font-bold">
        {result.overallDiff === null
          ? "Pas encore de moyenne à comparer."
          : result.better === "tie"
            ? `${nameA} et ${nameB} donnent la même moyenne.`
            : `${result.better === "b" ? nameB : nameA} : +${formatAverage1(Math.abs(result.overallDiff))} pt de moyenne générale`}
      </p>

      {result.rows.length > 0 && (
        <table className="w-full text-sm">
          <caption className="mb-2 text-left font-heading text-base font-bold">Matière par matière</caption>
          <thead>
            <tr className="text-left text-xs text-revio-text-readable">
              <th scope="col" className="pb-1 font-semibold">
                Matière
              </th>
              <th scope="col" className="pb-1 font-semibold">
                A
              </th>
              <th scope="col" className="pb-1 font-semibold">
                B
              </th>
              <th scope="col" className="pb-1 text-right font-semibold">
                Écart
              </th>
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row) => {
              const subject = subjects.find((s) => s.id === row.subjectId);
              const tint = subject ? subjectTint(subject, subjectIndex.get(subject.id) ?? 0) : "#888";
              return (
                <tr key={row.subjectId} className="border-t border-revio-lilac-line align-middle">
                  <th scope="row" className="py-2 pr-2 text-left font-semibold">
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: tint }}
                      />
                      <span className="break-words">{subject?.name ?? "?"}</span>
                    </span>
                  </th>
                  <td className="w-[28%] py-2 pr-2 tabular-nums">
                    {row.a === null ? "—" : formatAverage1(row.a)}
                    <Bar value={row.a} color={SIDE_COLORS.a} />
                  </td>
                  <td className="w-[28%] py-2 pr-2 tabular-nums">
                    {row.b === null ? "—" : formatAverage1(row.b)}
                    <Bar value={row.b} color={SIDE_COLORS.b} />
                  </td>
                  <td className="py-2 text-right font-bold tabular-nums">
                    {row.diff === null
                      ? "—"
                      : Math.abs(row.diff) < 0.05
                        ? "="
                        : `${row.diff > 0 ? "B +" : "A +"}${formatAverage1(Math.abs(row.diff))}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <p className="text-xs text-revio-text-readable">
        Indicatif : moyennes pondérées selon la convention Revio, pas la règle officielle de ton
        établissement.
      </p>
    </section>
  );
}
