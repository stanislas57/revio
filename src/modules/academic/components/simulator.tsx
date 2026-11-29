"use client";

import { useMemo, useState, useTransition } from "react";
import { Award } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatAverage1, formatCoefficient } from "../domain/format";
import { nextMention } from "../domain/overview";
import { projectAverage } from "../domain/simulator";
import type { Subject } from "../domain/types";
import { overallAverage, weightedAverage } from "../domain/weighted-average";
import type { ScenarioInput } from "../schemas";

/**
 * « Et si j'avais… ? » as in the design: pick a subject, slide the grade of the next test, and read the new averages
 * and the distance to the next mention. A hypothesis: nothing changes in the real grades. « Enregistrer comme
 * scénario » keeps the hypothesis in the person's private scenarios. Revio convention, not an official rule.
 */
export function Simulator({
  subjects,
  onSave,
}: {
  subjects: Subject[];
  onSave: (input: ScenarioInput) => Promise<ActionResult<{ id: string }>>;
}) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [value, setValue] = useState(14);
  const [pending, start] = useTransition();
  const subject = subjects.find((s) => s.id === subjectId);

  const figures = useMemo(() => {
    const inputs = subjects.map((s) => ({ id: s.id, coefficient: s.coefficient, grades: s.grades }));
    const hypothesis = { subjectId, coefficient: 1, maxValue: 20 };
    return {
      subjectNow: subject ? weightedAverage(subject.grades) : null,
      overallNow: overallAverage(inputs),
      subjectAfter: projectAverage(inputs, hypothesis, value, "subject"),
      overallAfter: projectAverage(inputs, hypothesis, value, "overall"),
    };
  }, [subjects, subject, subjectId, value]);

  const mention = nextMention(figures.overallAfter);
  const shown = String(value).replace(".", ",");

  return (
    <section
      aria-labelledby="sim-titre"
      className="flex min-w-0 flex-col gap-4 [border-radius:44px_34px_48px_38px/38px_46px_34px_44px] border bg-card p-6 shadow-[0_18px_44px_rgba(123,47,247,0.07)]"
    >
      <div>
        <h2 id="sim-titre" className="font-heading text-[22px] font-bold">
          Simulateur
        </h2>
        <p className="text-sm text-revio-text-readable">Et si j&apos;avais… au prochain contrôle ?</p>
      </div>

      <div role="group" aria-label="Matière du prochain contrôle" className="flex flex-wrap gap-2">
        {subjects.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s.id === subjectId}
            onClick={() => setSubjectId(s.id)}
            className={cn(
              "min-h-11 rounded-full px-4 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              s.id === subjectId
                ? "bg-revio-deep text-white"
                : "border-[1.5px] border-revio-lilac-line bg-card",
            )}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="grid items-center gap-5 sm:grid-cols-[auto_1fr]">
        <div
          aria-hidden
          className="grid size-[150px] place-items-center justify-self-center [border-radius:58%_42%_50%_50%/46%_56%_44%_54%] bg-revio-lilac"
        >
          <span className="font-heading text-[64px] leading-none font-bold tabular-nums">
            {shown}
            <span className="text-lg font-medium text-revio-text-readable"> /20</span>
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="sim-note" className="text-sm font-semibold">
            Ta note au prochain contrôle{subject ? ` de ${subject.name}` : ""}
          </label>
          <input
            id="sim-note"
            type="range"
            min={0}
            max={20}
            step={0.5}
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
            aria-valuetext={`${shown} sur 20`}
            className="h-11 w-full accent-primary"
          />
          <div aria-hidden className="flex justify-between text-xs text-revio-text-readable tabular-nums">
            <span>0</span>
            <span>10</span>
            <span>20</span>
          </div>
        </div>
      </div>

      <div role="status" className="grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-0.5 [border-radius:22px_18px_24px_20px/20px_24px_18px_22px] border-[1.5px] border-revio-lilac-line px-4 py-3.5">
          <span className="text-[13px] text-revio-text-readable">
            Moyenne de {subject?.name ?? "la matière"}
          </span>
          <strong className="font-heading text-[28px] leading-tight font-bold tabular-nums">
            {figures.subjectAfter === null ? "—" : formatAverage1(figures.subjectAfter)}
          </strong>
          <span className="text-xs text-revio-text-readable">
            aujourd&apos;hui {figures.subjectNow === null ? "—" : formatAverage1(figures.subjectNow)}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 [border-radius:18px_24px_20px_22px/22px_18px_24px_20px] bg-revio-deep px-4 py-3.5 text-white">
          <span className="text-[13px] text-revio-deep-text">Moyenne générale</span>
          <strong className="font-heading text-[28px] leading-tight font-bold tabular-nums">
            {figures.overallAfter === null ? "—" : formatAverage1(figures.overallAfter)}
          </strong>
          <span className="text-xs text-revio-deep-text">
            aujourd&apos;hui {figures.overallNow === null ? "—" : formatAverage1(figures.overallNow)}
          </span>
        </div>
        <div className="flex flex-col justify-center gap-1.5 [border-radius:20px_22px_18px_24px/24px_20px_22px_18px] bg-revio-blush px-4 py-3.5">
          <Award className="size-5 text-revio-social-text" aria-hidden />
          <strong className="font-heading text-[15px] leading-tight font-bold">
            {mention
              ? `Mention ${mention.label} à ${formatAverage1(mention.missing)} pt`
              : figures.overallAfter === null
                ? "Pas de moyenne"
                : "Mention Très bien atteinte"}
          </strong>
        </div>
      </div>

      <Button
        type="button"
        className="min-h-12 self-start [border-radius:18px_26px_20px_24px] px-6"
        disabled={pending || !subject}
        onClick={() =>
          start(async () => {
            const res = await onSave({
              name: `${subject?.name ?? "Matière"} : ${shown}/20`.slice(0, 60),
              hypotheses: [{ subjectId, value, maxValue: 20, coefficient: 1 }],
            });
            if (res.ok) toast.success("Scénario enregistré.");
            else toast.error(res.error.message);
          })
        }
      >
        Enregistrer comme scénario
      </Button>
      <p className="text-xs text-revio-text-readable">
        Une seule note de coefficient {formatCoefficient(1)} sur 20. Calcul selon la convention Revio (moyenne
        pondérée), pas une règle officielle de ton établissement.
      </p>
    </section>
  );
}
