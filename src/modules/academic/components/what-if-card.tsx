"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { formatCoefficient } from "../domain/format";
import { weightedAverage } from "../domain/weighted-average";
import { SubjectPicker } from "./subject-picker";
import { formatAverage1, formatDelta1 } from "../domain/format";
import { whatIf } from "../domain/notes-play";
import type { Subject } from "../domain/types";

/** The line under a subject in the dropdowns: its average and coefficient. */
export function hintOf(s: Subject): string {
  const avg = weightedAverage(s.grades);
  return `${avg === null ? "pas de note" : `moy. ${formatAverage1(avg)}`} · coef. ${formatCoefficient(s.coefficient)}`;
}

/**
 * « Et si j'avais… right on « Mes notes » (variant B, D-90): pick a subject, slide a grade, and see the subject and
 * overall averages move. Nothing is saved; the full simulator and the scenarios stay one link away.
 */
export function WhatIfCard({
  subjects,
  initialId,
}: {
  subjects: readonly Subject[];
  initialId: string | null;
}) {
  const [subjectId, setSubjectId] = useState(initialId ?? subjects[0]?.id ?? "");
  const [value, setValue] = useState(14);
  const sliderId = useId();
  const subject = subjects.find((s) => s.id === subjectId);
  if (!subject) return null;
  const r = whatIf(subjects, subject.id, value);
  const delta = r.after !== null && r.before !== null ? r.after - r.before : null;
  // Same live gap for the subject as for the overall average: « 11,3 (+1,3) ».
  const subjectDelta =
    r.subjectAfter !== null && r.subjectBefore !== null ? r.subjectAfter - r.subjectBefore : null;
  return (
    <section
      aria-labelledby={`${sliderId}-title`}
      className="relative space-y-4 overflow-hidden rounded-[32px] bg-[image:var(--revio-card-whatif)] p-5 text-white shadow-[0_20px_40px_-22px_rgba(19,124,88,0.85)] sm:p-6"
    >
      {/* D-99: in colour, like the banner — pink to violet to blue, two bubbles; all text stays white on it. */}
      <span aria-hidden className="absolute -top-14 -right-10 size-40 rounded-full bg-revio-lime/25" />
      <span aria-hidden className="absolute -bottom-16 -left-12 size-44 rounded-full bg-[#bfe3d7]/25" />
      <div className="relative flex items-start gap-3">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-2xl bg-revio-lime text-xl text-revio-midnight"
        >
          ✨
        </span>
        <div>
          <h2 id={`${sliderId}-title`} className="font-heading text-xl font-black">
            Et si j&apos;avais…
          </h2>
          <p className="text-sm text-[#edf6f2]">Essaie une note : rien n&apos;est enregistré.</p>
        </div>
      </div>
      {/* A list that grows with the subjects: a dropdown (D-94). */}
      <div className="relative space-y-1.5">
        <label htmlFor={`${sliderId}-subject`} className="text-sm font-semibold">
          Matière
        </label>
        <SubjectPicker
          tone="violet"
          id={`${sliderId}-subject`}
          value={subject.id}
          onValueChange={setSubjectId}
          subjects={subjects.map((s) => ({ id: s.id, name: s.name, hint: hintOf(s) }))}
        />
      </div>
      <div className="relative space-y-2 rounded-3xl bg-white/12 p-3.5 ring-1 ring-white/25">
        <label htmlFor={sliderId} className="flex items-baseline justify-between gap-2 text-sm font-semibold">
          <span>Ma prochaine note en {subject.name}</span>
          <span className="shrink-0 font-heading text-4xl font-black whitespace-nowrap text-revio-lime tabular-nums">
            {formatAverage1(value)}
            <span className="text-base font-semibold"> /20</span>
          </span>
        </label>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={20}
          step={0.5}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          aria-valuetext={`${formatAverage1(value)} sur 20`}
          className="h-11 w-full cursor-pointer accent-revio-lime"
        />
      </div>
      <dl className="relative grid grid-cols-2 gap-3" aria-live="polite">
        <div className="rounded-2xl bg-revio-lime p-3 text-revio-midnight">
          <dt className="text-xs font-semibold">Moyenne générale</dt>
          <dd className="font-heading text-2xl font-black tabular-nums">
            {r.after === null ? "—" : formatAverage1(r.after)}
            {delta !== null && Math.abs(delta) >= 0.05 && (
              <span className="ml-1 text-sm font-bold">({formatDelta1(delta)})</span>
            )}
          </dd>
        </div>
        <div className="rounded-2xl bg-white p-3 text-[#12503d]">
          <dt className="text-xs font-semibold">En {subject.name}</dt>
          <dd className="font-heading text-2xl font-black tabular-nums">
            {r.subjectAfter === null ? "—" : formatAverage1(r.subjectAfter)}
            {subjectDelta !== null && Math.abs(subjectDelta) >= 0.05 && (
              <span className="ml-1 text-sm font-bold">({formatDelta1(subjectDelta)})</span>
            )}
          </dd>
        </div>
      </dl>
      <p className="relative text-xs text-[#edf6f2]">
        Avec le coefficient habituel de la matière. Convention Revio.{" "}
        <Link
          href="/notes/simulateur"
          className="font-bold text-white underline underline-offset-4 hover:text-revio-lime"
        >
          Simulateur complet
        </Link>
      </p>
    </section>
  );
}
