"use client";

import { useId, useState } from "react";
import { ThemedSelect } from "@/components/revio/themed-select";
import { NativeSelectOption } from "@/components/ui/native-select";
import { formatAverage1 } from "../domain/format";
import { subjectEmoji } from "../domain/subject-look";
import type { Subject } from "../domain/types";
import { weightedAverage } from "../domain/weighted-average";
import { SubjectTile } from "./subject-tiles";

/**
 * « Mes matières » (D-96): two subjects in big tiles, the others in a dropdown. Picking one in the dropdown brings
 * it into the second tile; each tile opens its subject. Nothing is saved: it only changes what is shown.
 */
export function MySubjects({ subjects, target }: { subjects: readonly Subject[]; target: number | null }) {
  const selectId = useId();
  const [secondId, setSecondId] = useState(subjects[1]?.id ?? null);
  const first = subjects[0];
  if (!first) return null;
  const second = subjects.find((s) => s.id === secondId && s.id !== first.id) ?? subjects[1];
  const shown = second ? [first, second] : [first];
  const others = subjects.filter((s) => !shown.some((x) => x.id === s.id));
  const avg = (s: Subject) => {
    const a = weightedAverage(s.grades);
    return a === null ? "pas de note" : formatAverage1(a);
  };
  return (
    <section aria-labelledby="mes-matieres-title" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="mes-matieres-title" className="font-heading text-lg font-bold">
          Mes matières
        </h2>
        <span className="text-sm font-semibold text-brand-text">
          {subjects.length} matière{subjects.length > 1 ? "s" : ""}
        </span>
      </div>
      <ul aria-label="Mes matières" className="grid grid-cols-2 gap-3">
        {shown.map((s) => (
          <li key={s.id} className="animate-in duration-300 zoom-in-95 fade-in motion-reduce:animate-none">
            <SubjectTile subject={s} index={subjects.indexOf(s)} target={target} />
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <div className="space-y-1.5">
          <label htmlFor={selectId} className="text-sm font-semibold">
            Voir une autre matière
          </label>
          <ThemedSelect
            id={selectId}
            value=""
            onChange={(e) => {
              if (e.target.value) setSecondId(e.target.value);
            }}
          >
            <NativeSelectOption value="">
              {others.length} autre{others.length > 1 ? "s" : ""} matière{others.length > 1 ? "s" : ""} :
              choisis
            </NativeSelectOption>
            {others.map((s) => (
              <NativeSelectOption key={s.id} value={s.id}>
                {subjectEmoji(s.name)} {s.name} · {avg(s)}
              </NativeSelectOption>
            ))}
          </ThemedSelect>
        </div>
      )}
    </section>
  );
}
