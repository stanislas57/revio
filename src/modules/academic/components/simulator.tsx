"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { celebrate } from "@/components/revio/confetti";
import { cn } from "@/lib/utils";
import { subjectEmoji, tileHue } from "../domain/subject-look";
import { formatAverage1, formatCoefficient } from "../domain/format";
import { nextMention } from "../domain/overview";
import { projectAverage } from "../domain/simulator";
import type { Subject } from "../domain/types";
import { overallAverage, weightedAverage } from "../domain/weighted-average";
import type { ScenarioInput } from "../schemas";
import { ResultPop } from "./result-pop";
import { SubjectPicker } from "./subject-picker";
import { hintOf } from "./what-if-card";

/** Ready-made grades of the simulator, one tap each. */
const QUICK = [8, 10, 12, 14, 16, 18] as const;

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
  const saveRef = useRef<HTMLButtonElement>(null);
  const subject = subjects.find((s) => s.id === subjectId);
  const subjectIndex = subjects.findIndex((s) => s.id === subjectId);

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
  const hue = tileHue(Math.max(0, subjectIndex));
  const percent = (value / 20) * 100;

  return (
    <section
      aria-labelledby="sim-titre"
      className="relative flex min-w-0 flex-col gap-4 overflow-hidden rounded-[30px] bg-[linear-gradient(160deg,#137c58,#0d6150_55%,#0b4c46)] p-5 text-white shadow-[0_30px_60px_-30px_rgb(11_76_70/0.85)] sm:p-6"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -top-16 -right-14 size-48 rounded-full bg-revio-lime/15"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-20 -left-12 size-44 rounded-full bg-[#0d6150]/30"
      />
      <div className="relative flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-2xl bg-revio-lime text-2xl shadow-[0_8px_18px_-8px_rgb(174_243_104/0.9)]"
        >
          🎯
        </span>
        <div>
          <h2 id="sim-titre" className="font-heading text-[24px] font-black">
            Simulateur
          </h2>
          <p className="text-sm text-[#d9f0e9]">Et si j&apos;avais… au prochain contrôle ?</p>
        </div>
      </div>

      {/* The coloured subject dropdown (D-103): each line says its average and coefficient. */}
      <div className="relative space-y-1.5">
        <Label htmlFor="sim-subject" className="text-sm font-semibold text-white">
          Matière du prochain contrôle
        </Label>
        <SubjectPicker
          id="sim-subject"
          tone="violet"
          value={subjectId}
          onValueChange={setSubjectId}
          subjects={subjects.map((s) => ({ id: s.id, name: s.name, hint: hintOf(s) }))}
        />
      </div>

      <div className="relative grid items-center gap-5 rounded-3xl bg-white/12 p-4 ring-1 ring-white/25 sm:grid-cols-[auto_1fr]">
        {/* The grade in the subject's tile colour: it bounces at each change (off with reduced motion). */}
        <div
          aria-hidden
          className="grid size-[136px] place-items-center justify-self-center rounded-[38%_62%_55%_45%/45%_40%_60%_55%] shadow-[0_14px_30px_-14px_rgb(0_0_0/0.5)] transition-colors duration-300"
          style={{ background: hue.bg, color: hue.fg }}
        >
          <span className="flex flex-col items-center">
            <span className="text-2xl leading-none">{subject ? subjectEmoji(subject.name) : "📚"}</span>
            <span
              key={shown}
              className="inline-block animate-in font-heading text-[54px] leading-none font-black tabular-nums duration-300 zoom-in-75 motion-reduce:animate-none"
            >
              {shown}
            </span>
            <span className="text-sm font-bold">/20</span>
          </span>
        </div>
        <div className="flex flex-col gap-2">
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
            className="h-11 w-full cursor-pointer accent-revio-lime"
            style={{
              background: `linear-gradient(90deg, #aef368 ${percent}%, rgb(255 255 255 / 0.25) ${percent}%) center / 100% 8px no-repeat`,
            }}
          />
          {/* Ready-made grades, one tap each. */}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Notes toutes prêtes">
            {QUICK.map((q) => (
              <button
                key={q}
                type="button"
                aria-label={`Mettre ${q} sur 20`}
                aria-pressed={value === q}
                onClick={() => setValue(q)}
                className={cn(
                  "min-h-11 min-w-11 rounded-full px-3 font-heading text-sm font-bold tabular-nums transition-transform outline-none hover:scale-110 focus-visible:ring-[3px] focus-visible:ring-white/70 active:scale-95 motion-reduce:transition-none",
                  value === q
                    ? "bg-revio-lime text-revio-midnight"
                    : "border-2 border-white/35 bg-white/10 text-white hover:bg-white/20",
                )}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div role="status" className="relative grid gap-3 sm:grid-cols-3">
        <div
          className="flex flex-col gap-0.5 rounded-3xl px-4 py-3.5 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none"
          style={{ background: hue.bg, color: hue.fg }}
        >
          <span className="text-[13px] font-semibold">Moyenne de {subject?.name ?? "la matière"}</span>
          <ResultPop value={figures.subjectAfter} before={figures.subjectNow} className="text-[30px]" />
          <span className="text-xs font-medium">
            aujourd&apos;hui {figures.subjectNow === null ? "—" : formatAverage1(figures.subjectNow)}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 rounded-3xl bg-revio-lime px-4 py-3.5 text-revio-midnight transition-transform hover:-translate-y-0.5 motion-reduce:transition-none">
          <span className="text-[13px] font-semibold">Moyenne générale</span>
          <ResultPop value={figures.overallAfter} before={figures.overallNow} className="text-[30px]" />
          <span className="text-xs font-medium">
            aujourd&apos;hui {figures.overallNow === null ? "—" : formatAverage1(figures.overallNow)}
          </span>
        </div>
        <div className="flex flex-col justify-center gap-1.5 rounded-3xl bg-[#e3f2ed] px-4 py-3.5 text-[#12503d] transition-transform hover:-translate-y-0.5 motion-reduce:transition-none">
          <span aria-hidden className="text-2xl leading-none">
            {mention ? "🏅" : figures.overallAfter === null ? "📭" : "🏆"}
          </span>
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
        ref={saveRef}
        type="button"
        className="relative min-h-13 self-start overflow-hidden rounded-2xl bg-revio-lime px-6 font-heading text-base font-black text-revio-midnight shadow-[0_12px_26px_-10px_rgb(174_243_104/0.9)] transition-transform hover:-translate-y-0.5 hover:bg-revio-lime active:scale-[0.98] motion-reduce:transition-none"
        disabled={pending || !subject}
        onClick={() =>
          start(async () => {
            const res = await onSave({
              name: `${subject?.name ?? "Matière"} : ${shown}/20`.slice(0, 60),
              hypotheses: [{ subjectId, value, maxValue: 20, coefficient: 1 }],
            });
            if (res.ok) {
              toast.success("Scénario enregistré.");
              void celebrate({ kind: "goal", element: saveRef.current });
            } else toast.error(res.error.message);
          })
        }
      >
        <Sparkles aria-hidden /> Enregistrer comme scénario
      </Button>
      <p className="relative text-xs text-[#d9f0e9]">
        Une seule note de coefficient {formatCoefficient(1)} sur 20. Calcul selon la convention Revio (moyenne
        pondérée), pas une règle officielle de ton établissement.
      </p>
    </section>
  );
}
