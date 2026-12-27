"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, FileText, Minus, Plus, Sparkles, Target, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DEMO_GOAL,
  DEMO_HISTORY,
  DEMO_IMPORT,
  DEMO_SUBJECTS,
  dayMonth,
  fr,
  generalAverage,
  gradeToAim,
  subjectAverage,
  whatIf,
  type DemoGrade,
  type DemoSubject,
} from "./data";
import { DeletionLayer, GhostButton, HUES, Panel, Ring, Spark, useDeletion } from "./kit";
import type { Variant } from "./variants";

const CONVENTION =
  "Calcul selon la convention Revio (moyenne pondérée sur 20), pas la règle officielle de ton établissement.";

/** State shared by the three Notes layouts: the subjects, the import, and the three deletions with undo. */
export function useNotes() {
  const [subjects, setSubjects] = useState<DemoSubject[]>(DEMO_SUBJECTS);
  const [hasImport, setHasImport] = useState(true);
  const deletion = useDeletion();
  const general = generalAverage(subjects);

  const askGrade = (s: DemoSubject, g: DemoGrade) => {
    const before = subjects;
    const after = subjects.map((x) =>
      x.id === s.id ? { ...x, grades: x.grades.filter((y) => y.id !== g.id) } : x,
    );
    const next = after.find((x) => x.id === s.id);
    deletion.ask({
      title: `Supprimer ${fr(g.value)}/20 (${g.label}) ?`,
      erased: [`Cette note de ${s.name}, et elle seule.`],
      kept: [
        `Moyenne de ${s.name} : ${fr(subjectAverage(s))} → ${fr(next ? subjectAverage(next) : null)}`,
        `Moyenne générale : ${fr(generalAverage(before))} → ${fr(generalAverage(after))}`,
        "Tes autres notes, matières et séances ne bougent pas.",
      ],
      confirmLabel: "Supprimer la note",
      done: "Note supprimée",
      run: () => setSubjects(after),
      undo: () => setSubjects(before),
    });
  };

  const askSubject = (s: DemoSubject) => {
    const before = subjects;
    deletion.ask({
      title: `Supprimer ${s.name} ?`,
      erased: [`La matière ${s.name}`, `Ses ${s.grades.length} notes`, `Son objectif (${fr(s.target)})`],
      kept: [
        "Tes séances de révision de cette matière restent (sans matière), ta forêt aussi.",
        "Ses examens à venir restent, sans matière.",
        "Tes autres matières et notes ne bougent pas.",
      ],
      confirmLabel: "Supprimer la matière et ses notes",
      done: `${s.name} supprimée`,
      run: () => setSubjects(before.filter((x) => x.id !== s.id)),
      undo: () => setSubjects(before),
    });
  };

  const askImport = () => {
    const before = subjects;
    const imported = subjects.flatMap((s) => s.grades.filter((g) => g.imported).map(() => s.name));
    deletion.ask({
      title: "Supprimer mon relevé importé ?",
      erased: [
        `Les ${imported.length} notes importées depuis « ${DEMO_IMPORT.file} » le ${DEMO_IMPORT.date}`,
        ...Array.from(new Set(imported)).map(
          (n) => `${n} : ${imported.filter((x) => x === n).length} note(s)`,
        ),
      ],
      kept: [
        "Tes matières restent, avec les notes que tu as ajoutées toi-même.",
        "Le fichier n'a jamais été gardé : Revio n'a lu que son texte.",
      ],
      confirmLabel: "Supprimer le relevé",
      done: "Relevé supprimé",
      run: () => {
        setSubjects(before.map((s) => ({ ...s, grades: s.grades.filter((g) => !g.imported) })));
        setHasImport(false);
      },
      undo: () => {
        setSubjects(before);
        setHasImport(true);
      },
    });
  };

  return { subjects, general, hasImport, deletion, askGrade, askSubject, askImport };
}

export type NotesState = ReturnType<typeof useNotes>;

export function NotesDemo({ variant }: { variant: Variant }) {
  const notes = useNotes();
  return (
    <>
      {variant === "A" && <NotesCompass notes={notes} />}
      {variant === "B" && <NotesPlayground notes={notes} />}
      {variant === "C" && <NotesThread notes={notes} />}
      <DeletionLayer deletion={notes.deletion} />
    </>
  );
}

/* ---------- Shared bits ---------- */

function encouragement(avg: number | null, goal: number) {
  if (avg === null) return "Ajoute une note : Revio calcule le reste.";
  const gap = Math.round((goal - avg) * 10) / 10;
  if (gap <= 0) return "Objectif atteint. Garde ce rythme !";
  if (gap <= 1) return `Plus que ${fr(gap)} point pour ton objectif. Tu y es presque !`;
  return `Encore ${fr(gap)} points pour ton objectif : on y va une note à la fois.`;
}

function GradeList({ s, onDelete }: { s: DemoSubject; onDelete: (g: DemoGrade) => void }) {
  if (s.grades.length === 0) return <p className="text-sm text-[var(--rf-muted)]">Plus aucune note ici.</p>;
  return (
    <ul className="space-y-1.5">
      <AnimatePresence initial={false}>
        {s.grades.map((g) => (
          <motion.li
            key={g.id}
            layout
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0, x: -30 }}
            className="flex items-center gap-3 rounded-2xl bg-[var(--rf-surface-tint)] py-1 pr-1 pl-3"
          >
            <span className="font-heading text-lg font-bold text-[var(--rf-text)] tabular-nums">
              {fr(g.value)}
            </span>
            <span className="flex-1 text-sm text-[var(--rf-muted)]">
              {g.label}
              {g.imported && " · importée"}
            </span>
            <button
              type="button"
              onClick={() => onDelete(g)}
              aria-label={`Supprimer ${fr(g.value)}/20 (${g.label}) en ${s.name}`}
              className="flex size-11 items-center justify-center rounded-full text-[var(--rf-muted)] outline-none hover:bg-[var(--rf-surface)] hover:text-[#b91c1c] focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40"
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

function ImportCard({ notes }: { notes: NotesState }) {
  if (!notes.hasImport) return null;
  const count = notes.subjects.reduce((n, s) => n + s.grades.filter((g) => g.imported).length, 0);
  return (
    <Panel tint className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <FileText className="size-6 shrink-0 text-[var(--rf-violet-text)]" aria-hidden />
        <div className="min-w-0">
          <p className="font-semibold text-[var(--rf-text)]">Mon relevé importé</p>
          <p className="text-sm text-[var(--rf-muted)]">
            {DEMO_IMPORT.file} · {DEMO_IMPORT.date} · {count} note{count > 1 ? "s" : ""}
          </p>
        </div>
      </div>
      <GhostButton onClick={notes.askImport}>
        <Trash2 className="size-4" aria-hidden /> Supprimer mon relevé
      </GhostButton>
    </Panel>
  );
}

function WhatIfSlider({ subjects, compact = false }: { subjects: DemoSubject[]; compact?: boolean }) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [value, setValue] = useState(14);
  const subject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  const result = useMemo(
    () => (subject ? whatIf(subjects, subject.id, value) : null),
    [subjects, subject, value],
  );
  if (!subject || !result) return null;
  const reached = result.subject !== null && result.subject >= subject.target;
  return (
    <Panel label="Et si j'avais… au prochain contrôle ?" className="space-y-4">
      <div className="flex items-center gap-2">
        <Sparkles className="size-5 text-[var(--rf-magenta-text)]" aria-hidden />
        <h3 className="font-heading text-lg font-bold text-[var(--rf-text)]">
          Et si j&apos;avais {fr(value)} au prochain contrôle ?
        </h3>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Matière du prochain contrôle">
        {subjects.map((s) => (
          <GhostButton key={s.id} pressed={s.id === subject.id} onClick={() => setSubjectId(s.id)}>
            <span aria-hidden>{s.emoji}</span> {s.name}
          </GhostButton>
        ))}
      </div>
      <label className="block space-y-2">
        <span className="sr-only">Note imaginée sur 20</span>
        <input
          type="range"
          min={0}
          max={20}
          step={0.5}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          className="h-3 w-full cursor-pointer accent-[#7b2ff7]"
        />
      </label>
      <div className={cn("grid gap-3", compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>
        <Figure
          label={`Moyenne de ${subject.name}`}
          value={result.subject}
          before={subjectAverage(subject)}
        />
        <Figure label="Moyenne générale" value={result.general} before={generalAverage(subjects)} />
        <motion.div
          key={String(reached)}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={cn(
            "col-span-2 rounded-2xl p-3 text-sm font-semibold sm:col-span-1",
            reached ? "bg-[#c6f432] text-[#1a1030]" : "bg-[var(--rf-surface-tint)] text-[var(--rf-text)]",
          )}
        >
          {reached
            ? `🎉 Objectif de ${subject.name} atteint !`
            : `Objectif ${fr(subject.target)} : pas encore, essaie plus haut.`}
        </motion.div>
      </div>
      <p className="text-xs text-[var(--rf-muted)]">
        Hypothèse : tes vraies notes ne changent pas. {CONVENTION}
      </p>
    </Panel>
  );
}

function Figure({ label, value, before }: { label: string; value: number | null; before: number | null }) {
  const up = value !== null && before !== null && value > before;
  return (
    <div className="rounded-2xl bg-[var(--rf-surface-tint)] p-3">
      <p className="text-xs text-[var(--rf-muted)]">{label}</p>
      <motion.p
        key={fr(value)}
        initial={{ y: 6, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="font-heading text-2xl font-black text-[var(--rf-text)] tabular-nums"
      >
        {fr(value)}
      </motion.p>
      <p
        className={cn(
          "text-xs font-semibold",
          up ? "text-[var(--rf-violet-text)]" : "text-[var(--rf-muted)]",
        )}
      >
        aujourd&apos;hui {fr(before)}
      </p>
    </div>
  );
}

function SubjectMenu({ s, notes }: { s: DemoSubject; notes: NotesState }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rf-line)] pt-3">
      <span className="text-xs text-[var(--rf-muted)]">
        coef. {s.coefficient} · objectif {fr(s.target)}
      </span>
      <GhostButton onClick={() => notes.askSubject(s)}>
        <Trash2 className="size-4" aria-hidden /> Supprimer la matière
      </GhostButton>
    </div>
  );
}

/* ---------- A. Boussole: the goal first, calm and guided ---------- */

function NotesCompass({ notes }: { notes: NotesState }) {
  const [open, setOpen] = useState<string | null>("maths");
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="space-y-5">
        <Panel className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left lg:flex-col lg:text-center">
          <Ring
            value={notes.general ?? 0}
            marker={DEMO_GOAL}
            label={`Moyenne générale ${fr(notes.general)} sur 20, objectif ${DEMO_GOAL}`}
          >
            <span className="font-heading text-4xl font-black text-[var(--rf-text)] tabular-nums">
              {fr(notes.general)}
            </span>
            <span className="text-xs text-[var(--rf-muted)]">sur 20 · objectif {DEMO_GOAL}</span>
          </Ring>
          <div className="space-y-2">
            <p className="font-heading text-xl font-bold text-[var(--rf-text)]">Ma moyenne générale</p>
            <p className="text-sm text-[var(--rf-muted)]">{encouragement(notes.general, DEMO_GOAL)}</p>
            <p className="text-xs text-[var(--rf-muted)]">
              Convention Revio, pas la règle de ton établissement.
            </p>
          </div>
        </Panel>
        <WhatIfSlider subjects={notes.subjects} compact />
      </div>
      <div className="space-y-3">
        <h3 className="font-heading text-lg font-bold text-[var(--rf-text)]">
          Mes matières : quelle note viser ?
        </h3>
        {notes.subjects.map((s) => {
          const avg = subjectAverage(s);
          const aim = gradeToAim(s);
          const pct = Math.min(100, ((avg ?? 0) / s.target) * 100);
          const isOpen = open === s.id;
          return (
            <motion.div layout key={s.id}>
              <Panel className="space-y-3 !p-4">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : s.id)}
                  className="flex w-full items-center gap-3 rounded-2xl text-left outline-none focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40"
                >
                  <span
                    className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-xl"
                    style={{ background: HUES[s.hue].soft }}
                    aria-hidden
                  >
                    {s.emoji}
                  </span>
                  <span className="min-w-0 flex-1 space-y-1.5">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-[var(--rf-text)]">{s.name}</span>
                      <span className="font-heading text-lg font-bold text-[var(--rf-text)] tabular-nums">
                        {fr(avg)}
                      </span>
                    </span>
                    <span className="block h-2.5 overflow-hidden rounded-full bg-[var(--rf-line)]">
                      <motion.span
                        className="block h-full rounded-full"
                        style={{ background: HUES[s.hue].fill }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.9, ease: "easeOut" }}
                      />
                    </span>
                    <span className="block text-xs text-[var(--rf-muted)]">
                      {avg !== null && avg >= s.target
                        ? `Objectif ${fr(s.target)} atteint ✓`
                        : aim === null
                          ? `Objectif ${fr(s.target)} : hors de portée en une note, vise-le sur deux.`
                          : `Vise ${fr(aim)} au prochain contrôle pour atteindre ${fr(s.target)}.`}
                    </span>
                  </span>
                  <ChevronDown
                    className={cn(
                      "size-5 shrink-0 text-[var(--rf-muted)] transition-transform",
                      isOpen && "rotate-180",
                    )}
                    aria-hidden
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="space-y-3 overflow-hidden"
                    >
                      <GradeList s={s} onDelete={(g) => notes.askGrade(s, g)} />
                      <SubjectMenu s={s} notes={notes} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </Panel>
            </motion.div>
          );
        })}
        <ImportCard notes={notes} />
      </div>
    </div>
  );
}

/* ---------- B. Terrain de jeu: colourful tiles, the target as a badge ---------- */

export function NotesPlayground({ notes }: { notes: NotesState }) {
  const [open, setOpen] = useState<string | null>(null);
  const selected = notes.subjects.find((s) => s.id === open);
  const avg = notes.general;
  return (
    <div className="space-y-5">
      <Panel className="relative overflow-hidden !border-0 bg-[linear-gradient(135deg,#7b2ff7_0%,#a322d0_55%,#c0157a_100%)] text-white">
        <motion.span
          aria-hidden
          className="absolute -top-10 -right-10 size-40 rounded-full bg-white/15"
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 5, repeat: Infinity }}
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Ma moyenne générale</p>
            <motion.p
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 14 }}
              className="font-heading text-6xl font-black tabular-nums"
            >
              {fr(avg)}
            </motion.p>
            <p className="text-sm">{encouragement(avg, DEMO_GOAL)}</p>
          </div>
          <div className="rounded-2xl bg-[#c6f432] px-4 py-2 text-[#1a1030]">
            <p className="text-xs font-semibold">Objectif</p>
            <p className="font-heading text-2xl font-black">🎯 {DEMO_GOAL}</p>
          </div>
        </div>
        <p className="relative mt-3 text-xs">
          Convention Revio, pas la règle officielle de ton établissement.
        </p>
      </Panel>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Mes matières">
        {notes.subjects.map((s, i) => {
          const a = subjectAverage(s);
          const aim = gradeToAim(s);
          const hue = HUES[s.hue];
          return (
            <motion.li
              key={s.id}
              layout
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: i * 0.07 }}
            >
              <motion.button
                type="button"
                whileHover={{ y: -4, rotate: i % 2 ? 1 : -1 }}
                whileTap={{ scale: 0.97 }}
                aria-expanded={open === s.id}
                onClick={() => setOpen(open === s.id ? null : s.id)}
                className={cn(
                  "flex h-full w-full flex-col gap-2 rounded-[26px] border-2 p-4 text-left outline-none focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40",
                  open === s.id ? "border-[#7b2ff7]" : "border-transparent",
                )}
                style={{ background: hue.soft, color: hue.text }}
              >
                <span className="flex items-center justify-between">
                  <span className="text-2xl" aria-hidden>
                    {s.emoji}
                  </span>
                  <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-bold">
                    {a !== null && a >= s.target
                      ? "✓ atteint"
                      : aim === null
                        ? "en 2 notes"
                        : `vise ${fr(aim)}`}
                  </span>
                </span>
                <span className="font-semibold">{s.name}</span>
                <span className="font-heading text-3xl font-black tabular-nums">{fr(a)}</span>
                <Spark values={s.grades.map((g) => g.value)} width={110} height={30} color={hue.text} />
              </motion.button>
            </motion.li>
          );
        })}
      </ul>

      <AnimatePresence mode="wait">
        {selected && (
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <Panel label={`Notes de ${selected.name}`} className="space-y-3">
              <h3 className="font-heading text-lg font-bold text-[var(--rf-text)]">
                {selected.emoji} {selected.name}
              </h3>
              <GradeList s={selected} onDelete={(g) => notes.askGrade(selected, g)} />
              <SubjectMenu s={selected} notes={notes} />
            </Panel>
          </motion.div>
        )}
      </AnimatePresence>
      {!selected && (
        <p className="text-center text-sm text-[var(--rf-muted)]">
          Touche une matière pour voir et gérer ses notes.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <WhatIfSlider subjects={notes.subjects} compact />
        <div className="space-y-5">
          <HistoryPanel />
          <ImportCard notes={notes} />
        </div>
      </div>
    </div>
  );
}

function HistoryPanel() {
  const values = DEMO_HISTORY.map((h) => h.value);
  return (
    <Panel className="space-y-2">
      <h3 className="font-heading text-lg font-bold text-[var(--rf-text)]">
        Ma progression depuis la rentrée
      </h3>
      <p className="text-sm text-[var(--rf-muted)]">
        +{fr(Math.round((values[values.length - 1] - values[0]) * 10) / 10)} point depuis septembre. Bravo !
      </p>
      <Spark
        values={values}
        width={320}
        height={90}
        min={10}
        max={16}
        label={`Moyenne générale par mois : ${DEMO_HISTORY.map((h) => `${h.month} ${fr(h.value)}`).join(", ")}`}
      />
      <div className="flex justify-between text-xs text-[var(--rf-muted)]">
        {DEMO_HISTORY.map((h) => (
          <span key={h.month}>{h.month}</span>
        ))}
      </div>
    </Panel>
  );
}

/* ---------- C. Fil: the curve and the timeline of grades ---------- */

function NotesThread({ notes }: { notes: NotesState }) {
  const timeline = notes.subjects
    .flatMap((s) => s.grades.map((g) => ({ s, g })))
    .sort((a, b) => b.g.date.localeCompare(a.g.date));
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="space-y-5">
        <Panel className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-heading text-lg font-bold text-[var(--rf-text)]">
              Ma moyenne, mois après mois
            </h3>
            <span className="font-heading text-3xl font-black text-[var(--rf-text)] tabular-nums">
              {fr(notes.general)}
            </span>
          </div>
          <Spark
            values={[...DEMO_HISTORY.map((h) => h.value), notes.general ?? 0]}
            width={560}
            height={110}
            min={10}
            max={16}
            label="Courbe de la moyenne générale de septembre à aujourd'hui"
          />
          <p className="text-sm text-[var(--rf-muted)]">{encouragement(notes.general, DEMO_GOAL)}</p>
          <p className="text-xs text-[var(--rf-muted)]">{CONVENTION}</p>
        </Panel>
        <OneLineWhatIf subjects={notes.subjects} />
        <Panel className="space-y-3">
          <h3 className="font-heading text-lg font-bold text-[var(--rf-text)]">Mes dernières notes</h3>
          <ol className="relative space-y-3 border-l-2 border-[var(--rf-line)] pl-5">
            <AnimatePresence initial={false}>
              {timeline.map(({ s, g }) => (
                <motion.li
                  key={g.id}
                  layout
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -30, height: 0 }}
                  className="relative flex items-center gap-3"
                >
                  <span
                    aria-hidden
                    className="absolute -left-[29px] size-4 rounded-full border-[3px] border-[var(--rf-surface)]"
                    style={{ background: HUES[s.hue].fill }}
                  />
                  <span className="text-xl" aria-hidden>
                    {s.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-[var(--rf-text)]">
                      {fr(g.value)}/20 · {s.name}
                    </span>
                    <span className="block text-xs text-[var(--rf-muted)]">
                      {g.label} · {dayMonth(g.date)}
                      {g.imported && " · importée"}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => notes.askGrade(s, g)}
                    aria-label={`Supprimer ${fr(g.value)}/20 (${g.label}) en ${s.name}`}
                    className="flex size-11 items-center justify-center rounded-full text-[var(--rf-muted)] outline-none hover:text-[#b91c1c] focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
        </Panel>
      </div>
      <div className="space-y-3">
        <h3 className="font-heading text-lg font-bold text-[var(--rf-text)]">Par matière</h3>
        {notes.subjects.map((s) => (
          <details
            key={s.id}
            className="group rounded-[24px] border border-[var(--rf-line)] bg-[var(--rf-surface)] p-4"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40">
              <span aria-hidden className="text-xl">
                {s.emoji}
              </span>
              <span className="flex-1 font-semibold text-[var(--rf-text)]">{s.name}</span>
              <Target className="size-4 text-[var(--rf-violet-text)]" aria-hidden />
              <span className="text-sm text-[var(--rf-muted)]">
                {gradeToAim(s) === null ? "en 2 notes" : `vise ${fr(gradeToAim(s))}`}
              </span>
              <span className="font-heading text-lg font-bold text-[var(--rf-text)] tabular-nums">
                {fr(subjectAverage(s))}
              </span>
            </summary>
            <div className="mt-3">
              <SubjectMenu s={s} notes={notes} />
            </div>
          </details>
        ))}
        <ImportCard notes={notes} />
      </div>
    </div>
  );
}

function OneLineWhatIf({ subjects }: { subjects: DemoSubject[] }) {
  const [value, setValue] = useState(14);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const subject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  if (!subject) return null;
  const r = whatIf(subjects, subject.id, value);
  const step = (d: number) => setValue((v) => Math.min(20, Math.max(0, v + d)));
  return (
    <Panel tint label="Et si j'avais… ?" className="space-y-3">
      <p className="flex flex-wrap items-center gap-2 text-lg font-semibold text-[var(--rf-text)]">
        Et si j&apos;avais
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--rf-surface)] p-1">
          <button
            type="button"
            aria-label="Baisser la note"
            onClick={() => step(-0.5)}
            className="flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40"
          >
            <Minus className="size-4" aria-hidden />
          </button>
          <motion.span
            key={value}
            initial={{ scale: 1.3 }}
            animate={{ scale: 1 }}
            className="w-12 text-center font-heading text-2xl font-black tabular-nums"
            aria-live="polite"
          >
            {fr(value)}
          </motion.span>
          <button
            type="button"
            aria-label="Monter la note"
            onClick={() => step(0.5)}
            className="flex size-10 items-center justify-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40"
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </span>
        en
        <select
          aria-label="Matière"
          value={subject.id}
          onChange={(e) => setSubjectId(e.target.value)}
          className="min-h-11 rounded-full border-2 border-[var(--rf-line)] bg-[var(--rf-surface)] px-3 text-base text-[var(--rf-text)]"
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        ?
      </p>
      <p className="text-[var(--rf-text)]">
        → {subject.name} : <strong>{fr(r.subject)}</strong> · générale : <strong>{fr(r.general)}</strong>
      </p>
      <p className="text-xs text-[var(--rf-muted)]">
        Hypothèse, tes vraies notes ne changent pas. Convention Revio.
      </p>
    </Panel>
  );
}
