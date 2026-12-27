"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Pencil, Trash2 } from "lucide-react";
import { ConfirmDeletion } from "@/components/revio/confirm-deletion";
import { deleteWithUndo, undoDeletion } from "@/components/revio/undoable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatShortDate } from "../domain/dates";
import { formatAverage, formatCoefficient, formatGrade } from "../domain/format";
import { GRADE_KIND_LABELS, type Grade, type Subject } from "../domain/types";
import { weightedAverage } from "../domain/weighted-average";
import { deleteGrade, deleteSubject, setSubjectArchived } from "../server/actions";
import { FormMessage } from "./fields";
import { GradeForm } from "./grade-form";
import { SubjectForm } from "./subject-form";

const count = (n: number, word: string) => (n === 0 ? `Aucune ${word}` : `${n} ${word}${n > 1 ? "s" : ""}`);

function gradeLine(g: Grade): string {
  return [formatGrade(g.value, g.maxValue), g.label, g.gradedOn ? formatShortDate(g.gradedOn) : null]
    .filter(Boolean)
    .join(" · ");
}

/** Two soft tints, one subject out of two, so neighbouring subjects are easy to tell apart (as in the timetable). */
const TINTS = ["bg-brand-soft/60", "bg-revio-social/10"] as const;

export function SubjectCard({ subject, tint = 0 }: { subject: Subject; tint?: number }) {
  const [editing, setEditing] = useState(false);
  const [editingGrade, setEditingGrade] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [gradeToDelete, setGradeToDelete] = useState<Grade | null>(null);
  const [hiddenGrades, setHiddenGrades] = useState<ReadonlySet<string>>(new Set());
  const [subjectUndo, setSubjectUndo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const grades = subject.grades.filter((g) => !hiddenGrades.has(g.id));
  const average = weightedAverage(grades);

  function run(action: () => Promise<{ ok: boolean; error?: { message: string } }>) {
    start(async () => {
      const res = await action();
      setError(res.ok ? null : (res.error?.message ?? "Erreur."));
    });
  }

  const toggleGrade = (id: string, hidden: boolean) =>
    setHiddenGrades((prev) => {
      const next = new Set(prev);
      if (hidden) next.add(id);
      else next.delete(id);
      return next;
    });

  function removeGrade(g: Grade) {
    toggleGrade(g.id, true);
    deleteWithUndo("Note supprimée", {
      commit: () => deleteGrade(g.id),
      onUndo: () => toggleGrade(g.id, false),
      onFailed: () => toggleGrade(g.id, false),
    });
  }

  function removeSubject() {
    const here = pathname;
    const id = deleteWithUndo(`Matière « ${subject.name} » supprimée`, {
      commit: async () => {
        const res = await deleteSubject(subject.id);
        // The subject's page no longer exists: back to the list (or refresh wherever the person went meanwhile).
        if (res.ok) {
          if (window.location.pathname === here) router.replace("/notes/matieres");
          else router.refresh();
        }
        return res;
      },
      onUndo: () => setSubjectUndo(null),
      onFailed: () => setSubjectUndo(null),
    });
    setSubjectUndo(id);
  }

  if (subjectUndo) {
    return (
      <Card role="status" className="items-center p-6 text-center">
        <p className="font-heading text-lg font-bold">Matière « {subject.name} » supprimée</p>
        <p className="text-sm text-muted-foreground">Tu peux encore annuler pendant quelques secondes.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" className="min-h-11" onClick={() => undoDeletion(subjectUndo)}>
            Annuler
          </Button>
          <Button asChild variant="ghost" className="min-h-11">
            <Link href="/notes/matieres">Mes matières</Link>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card
      id={`matiere-${subject.id}`}
      className={cn("scroll-mt-20", TINTS[tint % 2], subject.archived && "opacity-70")}
    >
      <CardHeader className="flex flex-col items-center gap-2 text-center">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex flex-wrap items-center gap-2 break-words">
            {subject.color && (
              <span
                aria-hidden
                className="size-3 shrink-0 rounded-full"
                style={{ backgroundColor: subject.color }}
              />
            )}
            {subject.name}
          </CardTitle>
          <div className="flex flex-wrap gap-1.5 text-xs">
            <Badge variant="secondary">Coef. {formatCoefficient(subject.coefficient)}</Badge>
            {subject.teachingUnit && <Badge variant="outline">{subject.teachingUnit}</Badge>}
            {subject.semester && <Badge variant="outline">{subject.semester}</Badge>}
            {subject.targetAverage !== null && (
              <Badge variant="outline">Objectif {formatAverage(subject.targetAverage)}</Badge>
            )}
            {subject.isTemplate && <Badge variant="outline">Exemple à vérifier</Badge>}
            {subject.archived && <Badge variant="outline">Archivée</Badge>}
          </div>
        </div>
        <div className="text-right">
          <p className="font-heading text-3xl font-extrabold tabular-nums">
            {average === null ? "—" : formatAverage(average)}
          </p>
          <p className="text-xs text-muted-foreground">
            /20 · {grades.length} note{grades.length > 1 ? "s" : ""}
          </p>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {editing ? (
          <SubjectForm subject={subject} onDone={() => setEditing(false)} />
        ) : (
          <>
            {grades.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune note pour l&apos;instant.</p>
            ) : (
              <ul className="divide-y rounded-md border">
                {grades.map((g) =>
                  editingGrade === g.id ? (
                    <li key={g.id} className="p-3">
                      <GradeForm subjectId={subject.id} grade={g} onDone={() => setEditingGrade(null)} />
                    </li>
                  ) : (
                    <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium break-words">
                          {formatGrade(g.value, g.maxValue)}
                          {g.label ? ` · ${g.label}` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {GRADE_KIND_LABELS[g.kind]} · coef. {formatCoefficient(g.coefficient)}
                          {g.gradedOn ? ` · ${formatShortDate(g.gradedOn)}` : ""}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Modifier la note"
                          onClick={() => setEditingGrade(g.id)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Supprimer la note"
                          disabled={pending}
                          onClick={() => setGradeToDelete(g)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </li>
                  ),
                )}
              </ul>
            )}
            {adding ? (
              <GradeForm subjectId={subject.id} onDone={() => setAdding(false)} />
            ) : (
              <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
                Ajouter une note
              </Button>
            )}
          </>
        )}

        {!editing && (
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <Pencil /> Modifier la matière
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => run(() => setSubjectArchived(subject.id, !subject.archived))}
            >
              {subject.archived ? <ArchiveRestore /> : <Archive />}
              {subject.archived ? "Désarchiver" : "Archiver"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 /> Supprimer
            </Button>
          </div>
        )}
        <FormMessage text={error} />
        <ConfirmDeletion
          open={gradeToDelete !== null}
          onOpenChange={(open) => !open && setGradeToDelete(null)}
          title={"Supprimer cette note\u00a0?"}
          erased={gradeToDelete ? [gradeLine(gradeToDelete)] : []}
          kept={[
            `${count(grades.length - 1, "autre note")} en ${subject.name}`,
            `La matière ${subject.name} (sa moyenne sera recalculée)`,
          ]}
          onConfirm={() => gradeToDelete && removeGrade(gradeToDelete)}
        />
        <ConfirmDeletion
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={`Supprimer la matière « ${subject.name} »\u00a0?`}
          erased={[
            `La matière ${subject.name}`,
            count(grades.length, "note"),
            "Ses notes hypothétiques dans tes scénarios",
          ]}
          kept={[
            "Tes autres matières et leurs notes",
            "Tes séances de révision et ta forêt (sans le lien vers la matière)",
            "Tes examens (sans le lien vers la matière)",
          ]}
          note={subject.archived ? undefined : "Pour la cacher sans rien effacer, archive-la plutôt."}
          onConfirm={removeSubject}
        />
      </CardContent>
    </Card>
  );
}
