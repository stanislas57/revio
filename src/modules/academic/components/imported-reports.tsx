"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteWithUndo } from "@/components/revio/undoable";
import type { ImportSummary } from "../domain/deletion";
import { deleteImport } from "../server/import-actions";

const day = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});
const notes = (n: number) => `${n} note${n > 1 ? "s" : ""}`;

function erasedLines(i: ImportSummary): string[] {
  return [
    ...i.createdSubjects.map((s) => `La matière ${s.name} (${notes(s.grades)})`),
    ...i.addedGrades.map((a) => `${notes(a.grades)} ajoutée${a.grades > 1 ? "s" : ""} en ${a.subjectName}`),
  ];
}

/**
 * « Mes relevés importés » (D-91, D-97): each import is deleted **in one click**, with what it created; the subjects the
 * person had before stay, with their other grades. No dialog: the list says what goes, and « Annuler » stays 6 s.
 */
export function ImportedReports({
  imports,
  title = "Mes relevés importés",
  id = "releves-title",
}: {
  imports: readonly ImportSummary[];
  title?: string;
  id?: string;
}) {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const visible = imports.filter((i) => !hidden.has(i.id));
  if (visible.length === 0) return null;

  const show = (importId: string, on: boolean) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (on) next.delete(importId);
      else next.add(importId);
      return next;
    });

  const remove = (importId: string) => {
    show(importId, false);
    deleteWithUndo("Relevé supprimé", {
      commit: () => deleteImport(importId),
      onUndo: () => show(importId, true),
      onFailed: () => show(importId, true),
    });
  };

  return (
    <section
      aria-labelledby={id}
      className="space-y-3 rounded-[28px] border border-revio-lilac-line bg-card p-5 shadow-[0_10px_30px_-18px_rgba(51,42,143,0.35)]"
    >
      <h2 id={id} className="font-heading text-lg font-bold">
        {title}
      </h2>
      <ul className="space-y-2">
        {visible.map((i) => (
          <li
            key={i.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-revio-lilac-line/70 p-3 pl-4"
          >
            <div className="min-w-0 text-sm">
              <p className="font-heading font-bold">Importé le {day.format(new Date(i.createdAt))}</p>
              <p className="text-revio-text-readable">
                Supprime en un clic : {erasedLines(i).join(" · ")}. Tes autres matières et notes restent.
              </p>
            </div>
            <button
              type="button"
              onClick={() => remove(i.id)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#9c0f62]/40 bg-card px-4 text-sm font-semibold text-[#9c0f62] transition-colors outline-none hover:bg-[#ffe3f2] focus-visible:ring-4 focus-visible:ring-ring/50 dark:border-[#ffaedb]/40 dark:text-[#ffaedb] dark:hover:bg-[#3d1630]"
            >
              <Trash2 className="size-4" aria-hidden /> Supprimer ce relevé
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
