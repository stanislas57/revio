"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { ConfirmDeletion } from "@/components/revio/confirm-deletion";
import { deleteWithUndo } from "@/components/revio/undoable";
import { Button } from "@/components/ui/button";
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
 * « Mes relevés importés » (D-91): each import can be deleted in one go, with what it created; the subjects the person
 * had before stay, with their other grades.
 */
export function ImportedReports({ imports }: { imports: readonly ImportSummary[] }) {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [asking, setAsking] = useState<ImportSummary | null>(null);
  const visible = imports.filter((i) => !hidden.has(i.id));
  if (visible.length === 0) return null;

  const show = (id: string, on: boolean) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (on) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section
      aria-labelledby="releves-title"
      className="space-y-3 [border-radius:30px_24px_32px_26px] border-[1.5px] border-revio-lilac-line bg-card p-5"
    >
      <h2 id="releves-title" className="font-heading text-lg font-bold">
        Mes relevés importés
      </h2>
      <ul className="divide-y">
        {visible.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 text-sm">
              <p className="font-semibold">Importé le {day.format(new Date(i.createdAt))}</p>
              <p className="text-muted-foreground">{erasedLines(i).join(" · ")}</p>
            </div>
            <Button variant="ghost" className="min-h-11" onClick={() => setAsking(i)}>
              <Trash2 aria-hidden /> Supprimer ce relevé
            </Button>
          </li>
        ))}
      </ul>
      <ConfirmDeletion
        open={asking !== null}
        onOpenChange={(open) => !open && setAsking(null)}
        title={"Supprimer ce relevé importé\u00a0?"}
        erased={asking ? erasedLines(asking) : []}
        kept={[
          "Les matières que tu avais avant, et leurs autres notes",
          "Tes séances de révision et ta forêt",
          "Tes examens (sans le lien vers une matière effacée)",
        ]}
        onConfirm={() => {
          if (!asking) return;
          const id = asking.id;
          show(id, false);
          deleteWithUndo("Relevé supprimé", {
            commit: () => deleteImport(id),
            onUndo: () => show(id, true),
            onFailed: () => show(id, true),
          });
        }}
      />
    </section>
  );
}
