"use client";

import { useMemo, useState, useTransition } from "react";
import { Award, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { formatAverage1, formatCoefficient } from "../domain/format";
import { nextMention } from "../domain/overview";
import { projectAverage } from "../domain/simulator";
import type { Subject } from "../domain/types";
import { overallAverage, weightedAverage } from "../domain/weighted-average";
import type { ScenarioInput } from "../schemas";
import { ResultPop } from "./result-pop";
import { softBg, subjectTint } from "./tints";

/**
 * « Et si j'avais… ? » as in the design: pick a subject, slide the grade of the next test, and read the new averages
 * and the distance to the next mention. A hypothesis: nothing changes in the real grades. « Enregistrer comme
 * scénario » keeps the hypothesis in the person's private scenarios. Revio convention, not an official rule.
 */
export function Simulator({
  subjects,
  onSave,
  initialSubjectId,
  initialValue,
}: {
  subjects: Subject[];
  onSave: (input: ScenarioInput) => Promise<ActionResult<{ id: string }>>;
  /** From a card of « Scénarios » (« Essayer dans le simulateur »): the subject and the grade to start from. */
  initialSubjectId?: string;
  initialValue?: number;
}) {
  const [subjectId, setSubjectId] = useState(
    subjects.some((s) => s.id === initialSubjectId) ? (initialSubjectId as string) : (subjects[0]?.id ?? ""),
  );
  const [value, setValue] = useState(
    initialValue !== undefined ? Math.min(20, Math.max(0, initialValue)) : 14,
  );
  const [pending, start] = useTransition();
  const subject = subjects.find((s) => s.id === subjectId);
  const subjectIndex = subjects.findIndex((s) => s.id === subjectId);
  const tint = subjectIndex >= 0 ? subjectTint(subjects[subjectIndex]!, subjectIndex) : "#7b2ff7";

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
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,#7b2ff7,#2563eb)] text-white"
        >
          <SlidersHorizontal className="size-5" />
        </span>
        <div>
          <h2 id="sim-titre" className="font-heading text-[22px] font-bold">
            Simulateur
          </h2>
          <p className="text-sm text-revio-text-readable">Et si j&apos;avais… au prochain contrôle ?</p>
        </div>
      </div>

      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-semibold">Matière du prochain contrôle</legend>
        {/* A tidy grid of equal tiles (name, average), the same on every screen, instead of chips that wrap raggedly. */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {subjects.map((s, i) => {
            const avg = weightedAverage(s.grades);
            const tint = subjectTint(s, i);
            return (
              <label key={s.id} className="relative block cursor-pointer">
                <input
                  type="radio"
                  name="sim-subject"
                  value={s.id}
                  checked={s.id === subjectId}
                  onChange={() => setSubjectId(s.id)}
                  className="peer sr-only"
                />
                <span className="flex min-h-14 flex-col justify-center gap-0.5 rounded-2xl border-[1.5px] border-revio-lilac-line bg-card px-3 py-2 text-left transition-[background-color,border-color,translate] duration-200 peer-checked:-translate-y-0.5 peer-checked:border-transparent peer-checked:bg-revio-deep peer-checked:text-white peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 motion-reduce:transition-none motion-reduce:peer-checked:translate-y-0">
                  <span
                    aria-hidden
                    className="mb-0.5 h-1.5 w-8 rounded-full"
                    style={{ backgroundColor: tint }}
                  />
                  <span className="line-clamp-2 font-heading text-sm leading-tight font-bold">{s.name}</span>
                  <span className="text-xs tabular-nums opacity-80">
                    {avg === null ? "pas de note" : `moy. ${formatAverage1(avg)}`} · coef.{" "}
                    {formatCoefficient(s.coefficient)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid items-center gap-5 sm:grid-cols-[auto_1fr]">
        <div
          aria-hidden
          className="grid size-[150px] place-items-center justify-self-center [border-radius:58%_42%_50%_50%/46%_56%_44%_54%] transition-colors duration-300"
          style={{ backgroundColor: softBg(tint) }}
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
          <ResultPop value={figures.subjectAfter} before={figures.subjectNow} className="text-[28px]" />
          <span className="text-xs text-revio-text-readable">
            aujourd&apos;hui {figures.subjectNow === null ? "—" : formatAverage1(figures.subjectNow)}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 [border-radius:18px_24px_20px_22px/22px_18px_24px_20px] bg-revio-deep px-4 py-3.5 text-white">
          <span className="text-[13px] text-revio-deep-text">Moyenne générale</span>
          <ResultPop value={figures.overallAfter} before={figures.overallNow} className="text-[28px]" />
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
