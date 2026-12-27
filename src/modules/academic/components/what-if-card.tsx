"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { NativeSelectOption } from "@/components/ui/native-select";
import { ThemedSelect } from "@/components/revio/themed-select";
import { formatAverage1, formatDelta1 } from "../domain/format";
import { whatIf } from "../domain/notes-play";
import type { Subject } from "../domain/types";

/**
 * « Et si j'avais… » right on « Mes notes » (variant B, D-90): pick a subject, slide a grade, and see the subject and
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
  return (
    <section
      aria-labelledby={`${sliderId}-title`}
      className="space-y-4 rounded-[28px] border border-revio-lilac-line bg-card p-5 shadow-[0_10px_30px_-18px_rgba(51,42,143,0.35)]"
    >
      <div>
        <h2 id={`${sliderId}-title`} className="font-heading text-lg font-bold">
          Et si j&apos;avais…
        </h2>
        <p className="text-sm text-muted-foreground">Essaie une note : rien n&apos;est enregistré.</p>
      </div>
      {/* A list that grows with the subjects: a dropdown (D-94). */}
      <div className="space-y-1.5">
        <label htmlFor={`${sliderId}-subject`} className="text-sm font-semibold">
          Matière
        </label>
        <ThemedSelect
          id={`${sliderId}-subject`}
          value={subject.id}
          onChange={(e) => setSubjectId(e.target.value)}
        >
          {subjects.map((s) => (
            <NativeSelectOption key={s.id} value={s.id}>
              {s.name}
            </NativeSelectOption>
          ))}
        </ThemedSelect>
      </div>
      <div className="space-y-2">
        <label htmlFor={sliderId} className="flex items-baseline justify-between gap-2 text-sm font-semibold">
          <span>Ma prochaine note en {subject.name}</span>
          <span className="font-heading text-3xl font-black text-brand-text tabular-nums">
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
          className="h-11 w-full cursor-pointer accent-[var(--revio-primary)]"
        />
      </div>
      <dl className="grid grid-cols-2 gap-3" aria-live="polite">
        <div className="rounded-2xl bg-brand-soft p-3">
          <dt className="text-xs font-semibold">Moyenne générale</dt>
          <dd className="font-heading text-2xl font-black tabular-nums">
            {r.after === null ? "—" : formatAverage1(r.after)}
            {delta !== null && Math.abs(delta) >= 0.05 && (
              <span className="ml-1 text-sm font-bold">({formatDelta1(delta)})</span>
            )}
          </dd>
        </div>
        <div className="rounded-2xl bg-brand-soft p-3">
          <dt className="text-xs font-semibold">En {subject.name}</dt>
          <dd className="font-heading text-2xl font-black tabular-nums">
            {r.subjectAfter === null ? "—" : formatAverage1(r.subjectAfter)}
          </dd>
        </div>
      </dl>
      <p className="text-xs text-muted-foreground">
        Avec le coefficient habituel de la matière. Convention Revio.{" "}
        <Link href="/notes/simulateur" className="font-bold text-brand-text underline underline-offset-4">
          Simulateur complet
        </Link>
      </p>
    </section>
  );
}
