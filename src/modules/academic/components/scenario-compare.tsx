"use client";

import { useMemo, useState } from "react";
import { Trophy } from "lucide-react";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { formatAverage1 } from "../domain/format";
import { MENTIONS } from "../domain/overview";
import { compareScenarios } from "../domain/scenario-compare";
import type { Subject } from "../domain/types";
import type { SavedScenario } from "../server/scenarios";
import { ResultPop } from "./result-pop";
import { SIDE_COLORS, subjectTint } from "./tints";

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
      className="flex min-w-0 flex-col gap-4 rounded-[30px] border-2 border-revio-lilac-line bg-card p-5 shadow-[0_18px_44px_-28px_rgb(123_47_247/0.5)] sm:p-6 dark:border-white/10"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,#7b2ff7,#e0457b)] text-2xl shadow-[0_10px_20px_-10px_rgb(123_47_247/0.9)]"
        >
          ⚔️
        </span>
        <div>
          <h2 id="compare-title" className="font-heading text-[24px] font-black">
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
                "relative flex min-w-0 flex-col gap-2 overflow-hidden rounded-[26px] p-4 text-white transition-transform duration-300 motion-reduce:transition-none",
                side.key === "a"
                  ? "bg-[linear-gradient(160deg,#7b2ff7,#5b1bc4_60%,#332a8f)]"
                  : "bg-[linear-gradient(160deg,#e0457b,#c0157a_55%,#7a0b4c)]",
                wins && "ring-4 ring-revio-lime motion-safe:scale-[1.02]",
              )}
            >
              <Label
                htmlFor={`compare-${side.key}`}
                className="flex items-center gap-2 text-sm font-bold text-white"
              >
                <span
                  aria-hidden
                  className="grid size-7 place-items-center rounded-full bg-white font-heading text-xs font-black"
                  style={{ color }}
                >
                  {side.key.toUpperCase()}
                </span>
                Scénario {side.key.toUpperCase()}
              </Label>
              <NativeSelect
                id={`compare-${side.key}`}
                value={side.id}
                onChange={(e) => side.set(e.target.value)}
                className="min-h-11 bg-card text-foreground"
              >
                <option value={TODAY}>Aujourd&apos;hui (sans note ajoutée)</option>
                {saved.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </NativeSelect>
              <span className="text-[13px] text-white/90">Moyenne générale</span>
              <ResultPop value={side.value} className="text-[38px] font-black" />
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                {wins && (
                  <Trophy
                    aria-hidden
                    className="size-4 animate-in text-revio-lime duration-500 zoom-in-50 motion-reduce:animate-none"
                  />
                )}
                {mentionOf(side.value) ? `Mention ${mentionOf(side.value)}` : "Sans mention"}
                {wins && <span className="sr-only"> (le meilleur des deux)</span>}
              </span>
            </div>
          );
        })}
      </div>

      <p className="rounded-full bg-revio-primary-light px-4 py-2 text-center font-heading text-base font-bold text-revio-primary-hover dark:bg-white/10 dark:text-white">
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
