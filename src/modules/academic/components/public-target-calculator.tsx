"use client";

import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatAverage, formatCoefficient, parseDecimal } from "../domain/format";
import { calculateTargetGrade, MAX_CALCULATOR_GRADES } from "../domain/target-calculator";
import { Field } from "./fields";

type Row = { key: number; value: string; max: string; coef: string };

const emptyRow = (key: number): Row => ({ key, value: "", max: "20", coef: "1" });
const initialRows = (): Row[] => [
  { key: 0, value: "8", max: "20", coef: "1" },
  { key: 1, value: "11", max: "20", coef: "2" },
];

/** Upper bound for a scale or a coefficient: far above real use, and keeps the arithmetic finite. */
const MAX_INPUT = 1000;

function inputError(maxValue: number, coefficient: number): string | null {
  if (!(maxValue > 0 && maxValue <= MAX_INPUT)) return `le barème doit être entre 0 (exclu) et ${MAX_INPUT}.`;
  if (!(coefficient >= 0 && coefficient <= MAX_INPUT))
    return `le coefficient doit être entre 0 et ${MAX_INPUT}.`;
  return null;
}

/**
 * "Quelle note viser ?" for visitors without an account. Everything stays in the browser:
 * no request, no storage.
 */
export function PublicTargetCalculator() {
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [nextKey, setNextKey] = useState(2);
  const [target, setTarget] = useState("12");
  const [next, setNext] = useState({ coef: "2", max: "20" });

  const outcome = useMemo(() => {
    const grades = [];
    for (const [i, row] of rows.entries()) {
      if (row.value.trim() === "") continue; // empty line: ignored
      const value = parseDecimal(row.value);
      const maxValue = parseDecimal(row.max);
      const coefficient = parseDecimal(row.coef);
      if ([value, maxValue, coefficient].some(Number.isNaN))
        return { error: `Note ${i + 1} : renseigne des nombres (ex. 12 ou 12,5).` } as const;
      const invalid = inputError(maxValue, coefficient);
      if (invalid) return { error: `Note ${i + 1} : ${invalid}` } as const;
      if (value < 0 || value > maxValue)
        return { error: `Note ${i + 1} : la note doit être entre 0 et le barème.` } as const;
      grades.push({ value, maxValue, coefficient });
    }
    const goal = parseDecimal(target);
    const maxValue = parseDecimal(next.max);
    const coefficient = parseDecimal(next.coef);
    if ([goal, maxValue, coefficient].some(Number.isNaN))
      return { error: "Renseigne l'objectif et la prochaine note avec des nombres." } as const;
    if (goal < 0 || goal > 20) return { error: "L'objectif doit être entre 0 et 20." } as const;
    const invalid = inputError(maxValue, coefficient);
    if (invalid) return { error: `Prochaine note : ${invalid}` } as const;
    return {
      ...calculateTargetGrade(grades, { maxValue, coefficient }, goal),
      goal,
      maxValue,
      count: grades.length,
    } as const;
  }, [rows, target, next]);

  const updateRow = (key: number, field: "value" | "max" | "coef", value: string) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value } : r)));

  const list = useRef<HTMLFieldSetElement>(null);
  const removeRow = (key: number, index: number) => {
    flushSync(() => setRows((rs) => rs.filter((r) => r.key !== key)));
    // The focused button is gone: move to the row that took its place, else to "Ajouter une note".
    const items = list.current?.querySelectorAll("li");
    const target = items?.[Math.min(index, items.length - 1)]?.querySelector("input");
    (target ?? list.current?.querySelector<HTMLButtonElement>(":scope > button"))?.focus();
  };

  return (
    <Card>
      <CardContent className="space-y-6">
        <fieldset ref={list} className="space-y-2">
          <legend className="text-sm font-medium">Tes notes actuelles</legend>
          <div
            aria-hidden
            className="grid grid-cols-[1fr_1fr_1fr_2.75rem] gap-2 text-xs text-muted-foreground"
          >
            <span>Note</span>
            <span>Sur</span>
            <span>Coefficient</span>
          </div>
          <ul className="space-y-2">
            {rows.map((row, i) => (
              <li key={row.key} className="grid grid-cols-[1fr_1fr_1fr_2.75rem] gap-2">
                <Input
                  aria-label={`Note ${i + 1}`}
                  inputMode="decimal"
                  placeholder="12"
                  value={row.value}
                  onChange={(e) => updateRow(row.key, "value", e.target.value)}
                />
                <Input
                  aria-label={`Barème de la note ${i + 1}`}
                  inputMode="decimal"
                  value={row.max}
                  onChange={(e) => updateRow(row.key, "max", e.target.value)}
                />
                <Input
                  aria-label={`Coefficient de la note ${i + 1}`}
                  inputMode="decimal"
                  value={row.coef}
                  onChange={(e) => updateRow(row.key, "coef", e.target.value)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  aria-label={`Retirer la note ${i + 1}`}
                  onClick={() => removeRow(row.key, i)}
                >
                  <X aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11"
            disabled={rows.length >= MAX_CALCULATOR_GRADES}
            onClick={() => {
              setRows((rs) => [...rs, emptyRow(nextKey)]);
              setNextKey((k) => k + 1);
            }}
          >
            <Plus aria-hidden /> Ajouter une note
          </Button>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field
            id="calc-target"
            label="Moyenne visée (/20)"
            inputMode="decimal"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
          <Field
            id="calc-next-coef"
            label="Coefficient du prochain contrôle"
            inputMode="decimal"
            value={next.coef}
            onChange={(e) => setNext({ ...next, coef: e.target.value })}
          />
          <Field
            id="calc-next-max"
            label="Barème du prochain contrôle"
            inputMode="decimal"
            value={next.max}
            onChange={(e) => setNext({ ...next, max: e.target.value })}
          />
        </div>

        <div role="status" aria-live="polite" className="space-y-1 rounded-md bg-muted p-4">
          {"error" in outcome ? (
            <p className="text-sm text-muted-foreground">{outcome.error}</p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                {outcome.current === null
                  ? outcome.count === 0
                    ? "Pas encore de note : le prochain contrôle fera toute la moyenne."
                    : "Tes notes ont toutes un coefficient 0 : elles ne comptent pas dans la moyenne."
                  : `Moyenne actuelle : ${formatAverage(outcome.current)}/20`}
              </p>
              <p className="text-lg">
                {outcome.result.status === "reachable" ? (
                  <>
                    Il te faut au moins{" "}
                    <strong>
                      {formatCoefficient(outcome.result.requiredValue)}/{formatCoefficient(outcome.maxValue)}
                    </strong>{" "}
                    pour avoir {formatAverage(outcome.goal)} de moyenne.
                  </>
                ) : outcome.result.status === "guaranteed" ? (
                  <>
                    Objectif déjà assuré : même avec 0, ta moyenne serait de{" "}
                    {formatAverage(outcome.result.worst)}.
                  </>
                ) : outcome.result.status === "impossible" ? (
                  <>
                    Pas atteignable avec ce seul contrôle : même avec la note maximale, ta moyenne serait de{" "}
                    {/* Rounded down: "14,00" would contradict an unreachable 14. */}
                    {formatAverage(Math.floor(outcome.result.best * 100 + 1e-9) / 100)}.
                  </>
                ) : (
                  <>Ce contrôle ne changera pas ta moyenne (coefficient nul).</>
                )}
              </p>
            </>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Calcul fait dans ton navigateur : rien n&apos;est envoyé ni enregistré. Moyenne pondérée selon la
          convention Revio, pas la règle officielle de ton établissement (arrondis, compensation et notes
          éliminatoires ne sont pas pris en compte).
        </p>
      </CardContent>
    </Card>
  );
}
