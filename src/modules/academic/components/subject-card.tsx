"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDeletion } from "@/components/revio/confirm-deletion";
import { deleteWithUndo, undoDeletion } from "@/components/revio/undoable";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatShortDate } from "../domain/dates";
import { formatAverage, formatAverage1, formatCoefficient, formatGrade } from "../domain/format";
import { gradeToAim } from "../domain/notes-play";
import { lastGrades } from "../domain/overview";
import { gradeMood, subjectEmoji, tileHue } from "../domain/subject-look";
import { MiniCurve } from "./mini-curve";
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

export function SubjectCard({
  subject,
  tint = 0,
  target = null,
}: {
  subject: Subject;
  tint?: number;
  /** The overall goal: the subject's own goal comes first (« Vise X au prochain »). */
  target?: number | null;
}) {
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
          if (window.location.pathname === here) router.replace("/notes");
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
            <Link href="/notes">Mes notes</Link>
          </Button>
        </div>
      </Card>
    );
  }

  const hue = tileHue(tint);
  const aim = gradeToAim({ ...subject, grades }, target);
  const curve = lastGrades({ ...subject, grades }, 8).map((g) => (g.value / g.maxValue) * 20);
  const pill =
    "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-ring/50 active:scale-95 disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0";

  // D-97: the subject page in the colours of its tile, the grades as coloured pills, every action a coloured button.
  return (
    <Card
      id={`matiere-${subject.id}`}
      className={cn(
        "scroll-mt-20 gap-0 overflow-hidden rounded-[32px] border-0 p-0 shadow-[0_10px_30px_-18px_rgba(51,42,143,0.35)]",
        subject.archived && "opacity-80",
      )}
    >
      <CardHeader
        className="relative gap-3 bg-(--hue-bg) p-5 text-(--hue-fg) sm:p-6 dark:bg-(--hue-bg-dark) dark:text-(--hue-fg-dark)"
        style={
          {
            "--hue-bg": hue.bg,
            "--hue-fg": hue.fg,
            "--hue-bg-dark": hue.bgDark,
            "--hue-fg-dark": hue.fgDark,
          } as React.CSSProperties
        }
      >
        <span
          aria-hidden
          className="absolute -top-6 -right-4 text-[7rem] leading-none opacity-20 select-none"
        >
          {subjectEmoji(subject.name)}
        </span>
        <div className="relative flex items-start gap-3">
          <span
            aria-hidden
            className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/70 text-3xl shadow-sm dark:bg-black/25"
          >
            {subjectEmoji(subject.name)}
          </span>
          <div className="min-w-0 space-y-1.5">
            <CardTitle className="font-heading text-xl font-black break-words">{subject.name}</CardTitle>
            <div className="flex flex-wrap gap-1.5 text-xs font-bold">
              <span className="rounded-full bg-white/80 px-2.5 py-0.5 dark:bg-black/30">
                Coef. {formatCoefficient(subject.coefficient)}
              </span>
              {subject.teachingUnit && (
                <span className="rounded-full bg-white/60 px-2.5 py-0.5 dark:bg-black/20">
                  {subject.teachingUnit}
                </span>
              )}
              {subject.semester && (
                <span className="rounded-full bg-white/60 px-2.5 py-0.5 dark:bg-black/20">
                  {subject.semester}
                </span>
              )}
              {subject.targetAverage !== null && (
                <span className="rounded-full bg-white/60 px-2.5 py-0.5 dark:bg-black/20">
                  🎯 Objectif {formatAverage(subject.targetAverage)}
                </span>
              )}
              {subject.isTemplate && (
                <span className="rounded-full bg-white/60 px-2.5 py-0.5 dark:bg-black/20">
                  Exemple à vérifier
                </span>
              )}
              {subject.archived && (
                <span className="rounded-full bg-white/60 px-2.5 py-0.5 dark:bg-black/20">Archivée</span>
              )}
            </div>
          </div>
        </div>
        <div className="relative flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-heading text-5xl font-black tabular-nums">
              <span>{average === null ? "—" : formatAverage(average)}</span>
              <span className="text-lg font-bold"> /20</span>
            </p>
            <p className="text-sm font-semibold">
              {grades.length === 0
                ? "Pas encore de note"
                : `${grades.length} note${grades.length > 1 ? "s" : ""}`}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {aim.kind !== "none" && (
              <span className="rounded-full bg-revio-midnight px-3 py-1 text-sm font-black text-white">
                {aim.kind === "reached"
                  ? "✓ Objectif atteint"
                  : aim.kind === "aim"
                    ? `🎯 Vise ${formatAverage1(aim.value)} au prochain`
                    : "🎯 Objectif loin : en plusieurs notes"}
              </span>
            )}
            {curve.length > 1 && <MiniCurve values={curve} color="currentColor" width={140} />}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 bg-card p-5 sm:p-6">
        {editing ? (
          <SubjectForm subject={subject} onDone={() => setEditing(false)} />
        ) : (
          <>
            {grades.length === 0 ? (
              <p className="rounded-2xl bg-brand-soft p-4 text-center text-sm font-semibold text-brand-text">
                <span aria-hidden>🌱 </span>Aucune note pour l&apos;instant : ajoute la première !
              </p>
            ) : (
              <ul aria-label={`Notes en ${subject.name}`} className="space-y-2">
                {grades.map((g) => {
                  if (editingGrade === g.id)
                    return (
                      <li key={g.id} className="rounded-3xl bg-brand-soft p-3">
                        <GradeForm subjectId={subject.id} grade={g} onDone={() => setEditingGrade(null)} />
                      </li>
                    );
                  const mood = gradeMood((g.value / g.maxValue) * 20);
                  return (
                    <li
                      key={g.id}
                      className="flex animate-in items-center gap-3 rounded-3xl bg-(--mood-bg) p-2.5 pr-3 text-(--mood-fg) fade-in slide-in-from-bottom-1 motion-reduce:animate-none dark:bg-(--mood-bg-dark) dark:text-(--mood-fg-dark)"
                      style={
                        {
                          "--mood-bg": mood.bg,
                          "--mood-fg": mood.fg,
                          "--mood-bg-dark": mood.bgDark,
                          "--mood-fg-dark": mood.fgDark,
                        } as React.CSSProperties
                      }
                    >
                      <span
                        aria-hidden
                        className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/80 text-2xl dark:bg-black/30"
                        title={mood.word}
                      >
                        {mood.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-heading text-lg font-black break-words">
                          {formatGrade(g.value, g.maxValue)}
                          {g.label ? <span className="text-sm font-bold"> · {g.label}</span> : null}
                        </p>
                        <p className="text-xs font-semibold opacity-90">
                          {GRADE_KIND_LABELS[g.kind]} · coef. {formatCoefficient(g.coefficient)}
                          {g.gradedOn ? ` · ${formatShortDate(g.gradedOn)}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <Button
                          size="icon"
                          aria-label="Modifier la note"
                          className="size-11 rounded-full bg-white/85 text-revio-midnight hover:bg-white dark:bg-white/15 dark:text-white"
                          onClick={() => setEditingGrade(g.id)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          size="icon"
                          aria-label="Supprimer la note"
                          disabled={pending}
                          className="size-11 rounded-full bg-[#9c0f62] text-white hover:bg-[#7a0b4c]"
                          onClick={() => setGradeToDelete(g)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {adding ? (
              <div className="rounded-3xl bg-brand-soft p-3">
                <GradeForm subjectId={subject.id} onDone={() => setAdding(false)} />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className={cn(
                  pill,
                  "min-h-12 w-full justify-center bg-revio-lime text-base text-revio-midnight",
                )}
              >
                <Plus className="size-5" aria-hidden /> Ajouter une note
              </button>
            )}
          </>
        )}

        {!editing && (
          <div className="flex flex-wrap items-center gap-2 border-t border-revio-lilac-line pt-4">
            <button
              type="button"
              className={cn(pill, "bg-brand-soft text-brand-text")}
              onClick={() => setEditing(true)}
            >
              <Pencil className="size-4" aria-hidden /> Modifier la matière
            </button>
            <button
              type="button"
              disabled={pending}
              className={cn(pill, "bg-[#e3eeff] text-[#1d4ed8] dark:bg-[#16264d] dark:text-[#a9c6ff]")}
              onClick={() => run(() => setSubjectArchived(subject.id, !subject.archived))}
            >
              {subject.archived ? (
                <ArchiveRestore className="size-4" aria-hidden />
              ) : (
                <Archive className="size-4" aria-hidden />
              )}
              {subject.archived ? "Désarchiver" : "Archiver"}
            </button>
            <button
              type="button"
              className={cn(pill, "bg-[#ffe3f2] text-[#9c0f62] dark:bg-[#3d1630] dark:text-[#ffaedb]")}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="size-4" aria-hidden /> Supprimer
            </button>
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
