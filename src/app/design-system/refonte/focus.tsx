"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FastForward, Play, Square, TreePine } from "lucide-react";
import { celebrate } from "@/components/revio/confetti";
import { cn } from "@/lib/utils";
import {
  DEMO_BUDDY,
  DEMO_FOREST,
  DEMO_STREAK,
  DEMO_SUBJECTS,
  DEMO_TREES,
  RARE_TREES,
  suggestedSubject,
  TREE_EMOJI,
  TREE_NAME,
  treeFor,
  type TreeKind,
} from "./data";
import { GhostButton, Panel, PrimaryButton, Ring } from "./kit";
import type { Variant } from "./variants";

/**
 * Prototype only: launching a revision session and growing the forest. The session is SIMULATED and sped up
 * (1 second = 1 minute); nothing is saved. Tree rules are the current Revio ones (a Revio convention).
 */

export type Phase = "choose" | "running" | "harvest" | "died";
const DURATIONS = [25, 45, 60] as const;
const FREE = 0;
const RULE =
  "Si tu arrêtes une séance prévue avant la fin, seul l'arbre en cours meurt : ta forêt reste. Convention Revio.";

export function useFocusSim(initial: { phase?: Phase; elapsed?: number } = {}) {
  const suggested = suggestedSubject(DEMO_SUBJECTS);
  const [phase, setPhase] = useState<Phase>(initial.phase ?? "choose");
  const [planned, setPlanned] = useState<number>(25);
  const [subjectId, setSubjectId] = useState(suggested?.id ?? DEMO_SUBJECTS[0].id);
  const [elapsed, setElapsed] = useState(initial.elapsed ?? (initial.phase === "harvest" ? 25 : 0));
  const [trees, setTrees] = useState<TreeKind[]>(
    initial.phase === "harvest" ? [...DEMO_TREES, "arbuste"] : DEMO_TREES,
  );
  const [planted, setPlanted] = useState<TreeKind | null>(initial.phase === "harvest" ? "arbuste" : null);

  const finish = (minutes: number) => {
    const tree = treeFor(minutes);
    setPlanted(tree);
    if (tree) setTrees((t) => [...t, tree]);
    setPhase(tree ? "harvest" : "died");
  };

  const elapsedRef = useRef(elapsed);
  const advance = (by: number) => {
    const raw = elapsedRef.current + by;
    const next = planned === FREE ? raw : Math.min(planned, raw);
    elapsedRef.current = next;
    setElapsed(next);
    // A planned session ends by itself when its time is reached.
    if (planned !== FREE && next >= planned) finish(planned);
  };

  useEffect(() => {
    if (phase !== "running") return;
    const id = window.setInterval(() => advance(1), 1000);
    return () => window.clearInterval(id);
    // advance reads `planned`, which cannot change while a session runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  return {
    phase,
    planned,
    setPlanned,
    subjectId,
    setSubjectId,
    suggestedId: suggested?.id,
    elapsed,
    trees,
    planted,
    subject: DEMO_SUBJECTS.find((s) => s.id === subjectId) ?? DEMO_SUBJECTS[0],
    start: () => {
      elapsedRef.current = 0;
      setElapsed(0);
      setPlanted(null);
      setPhase("running");
    },
    skip: () => advance(5),
    stop: () => {
      if (planned === FREE) finish(elapsed);
      else {
        setPlanted(null);
        setPhase("died");
      }
    },
    reset: () => setPhase("choose"),
  };
}

export type FocusSim = ReturnType<typeof useFocusSim>;

export function FocusDemo({ variant }: { variant: Variant }) {
  const sim = useFocusSim();
  if (variant === "A") return <FocusCompass sim={sim} />;
  if (variant === "C") return <FocusThread sim={sim} />;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <ReviseCardB sim={sim} />
      <ForestB trees={sim.trees} planted={sim.planted} />
    </div>
  );
}

/* ---------- Shared pieces ---------- */

function stageEmoji(minutes: number): string {
  const t = treeFor(minutes);
  return t ? TREE_EMOJI[t] : "🌰";
}

/** The tree of the session, growing with the minutes, gently swaying. */
export function GrowingTree({ minutes, size = 96 }: { minutes: number; size?: number }) {
  const emoji = stageEmoji(minutes);
  return (
    <div className="relative flex flex-col items-center" aria-hidden>
      <AnimatePresence mode="popLayout">
        <motion.span
          key={emoji}
          initial={{ scale: 0.2, y: 20 }}
          animate={{ scale: 1, y: 0, rotate: [0, -3, 3, 0] }}
          exit={{ scale: 0.2, opacity: 0 }}
          transition={{
            scale: { type: "spring", stiffness: 220, damping: 12 },
            rotate: { duration: 4, repeat: Infinity },
          }}
          className="block origin-bottom leading-none"
          style={{ fontSize: size }}
        >
          {emoji}
        </motion.span>
      </AnimatePresence>
      <span className="-mt-2 h-4 w-[70%] rounded-[50%] bg-[#4a7a00]/40" />
    </div>
  );
}

function SubjectChips({ sim }: { sim: FocusSim }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Matière à réviser">
      {DEMO_SUBJECTS.map((s) => (
        <GhostButton key={s.id} pressed={s.id === sim.subjectId} onClick={() => sim.setSubjectId(s.id)}>
          <span aria-hidden>{s.emoji}</span> {s.name}
          {s.id === sim.suggestedId && (
            <span className="rounded-full bg-[#c6f432] px-2 py-0.5 text-[11px] font-bold text-[#1a1030]">
              conseillée
            </span>
          )}
        </GhostButton>
      ))}
    </div>
  );
}

function DurationChips({ sim, dark = false }: { sim: FocusSim; dark?: boolean }) {
  const options = [...DURATIONS, FREE];
  return (
    <div className="grid grid-cols-4 gap-2" role="group" aria-label="Durée de la séance">
      {options.map((d) => {
        const on = sim.planned === d;
        const tree = d === FREE ? null : treeFor(d);
        return (
          <motion.button
            key={d}
            type="button"
            whileTap={{ scale: 0.94 }}
            aria-pressed={on}
            onClick={() => sim.setPlanned(d)}
            className={cn(
              "flex min-h-20 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 text-sm font-bold outline-none focus-visible:ring-4",
              dark
                ? on
                  ? "border-[#c6f432] bg-white/20 text-white focus-visible:ring-white/60"
                  : "border-white/25 bg-white/10 text-white focus-visible:ring-white/60"
                : on
                  ? "border-[#7b2ff7] bg-[var(--rf-surface-tint)] text-[var(--rf-violet-text)] focus-visible:ring-[#7b2ff7]/40"
                  : "border-[var(--rf-line)] bg-[var(--rf-surface)] text-[var(--rf-text)] focus-visible:ring-[#7b2ff7]/40",
            )}
          >
            <span className="text-2xl" aria-hidden>
              {tree ? TREE_EMOJI[tree] : "⏱️"}
            </span>
            {d === FREE ? "Libre" : `${d} min`}
          </motion.button>
        );
      })}
    </div>
  );
}

function remaining(sim: FocusSim) {
  return sim.planned === FREE ? `${sim.elapsed} min` : `${Math.max(0, sim.planned - sim.elapsed)} min`;
}

/** Celebrates the harvest once, from the given element (does nothing with reduced motion). */
function useHarvestCelebration(phase: Phase) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (phase === "harvest") void celebrate({ kind: "quest", element: ref.current });
  }, [phase]);
  return ref;
}

/* ---------- B. Terrain de jeu ---------- */

export function ReviseCardB({ sim, onSeeForest }: { sim: FocusSim; onSeeForest?: () => void }) {
  const ref = useHarvestCelebration(sim.phase);
  const tree = sim.planned === FREE ? null : treeFor(sim.planned);
  return (
    <section
      aria-label="Réviser"
      className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(160deg,#7b2ff7_0%,#5b1bc4_45%,#332a8f_100%)] p-5 text-white shadow-[0_20px_40px_-20px_rgba(51,42,143,0.8)]"
    >
      <motion.span
        aria-hidden
        className="absolute -top-16 -right-12 size-48 rounded-full bg-[#c6f432]/15"
        animate={{ scale: [1, 1.2, 1] }}
        transition={{ duration: 6, repeat: Infinity }}
      />
      <AnimatePresence mode="wait">
        {sim.phase === "choose" && (
          <motion.div
            key="choose"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="relative space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#e6e0ff]">Réviser</p>
                <h3 className="font-heading text-2xl font-black tracking-[-0.02em]">
                  Prêt à faire pousser un arbre ?
                </h3>
              </div>
              <motion.span
                aria-hidden
                key={tree ?? "free"}
                initial={{ scale: 0.3 }}
                animate={{ scale: 1, y: [0, -6, 0] }}
                transition={{ scale: { type: "spring" }, y: { duration: 2, repeat: Infinity } }}
                className="text-5xl"
              >
                {tree ? TREE_EMOJI[tree] : "⏱️"}
              </motion.span>
            </div>
            <div className="space-y-2 rounded-3xl bg-white p-3 text-[#1a1030]">
              <p className="px-1 text-xs font-semibold text-[#574e6b]">Quelle matière ?</p>
              <div className="[--rf-line:#dde6f6] [--rf-surface-tint:#f3f8ff] [--rf-surface:#ffffff] [--rf-text:#1a1030] [--rf-violet-text:#5b1bc4]">
                <SubjectChips sim={sim} />
              </div>
            </div>
            <DurationChips sim={sim} dark />
            <motion.button
              type="button"
              onClick={sim.start}
              whileTap={{ scale: 0.96 }}
              animate={{ boxShadow: ["0 0 0 0 rgba(198,244,50,0.55)", "0 0 0 14px rgba(198,244,50,0)"] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#c6f432] text-lg font-black text-[#1a1030] outline-none focus-visible:ring-4 focus-visible:ring-white/60"
            >
              <Play className="size-5" aria-hidden />
              {sim.planned === FREE ? "Lancer le chrono" : `Lancer ${sim.planned} min`}
            </motion.button>
            <p className="text-center text-sm text-[#e6e0ff]">
              {tree
                ? `À la fin : ${TREE_NAME[tree].toLowerCase()} ${TREE_EMOJI[tree]} dans ta forêt.`
                : "Tu t'arrêtes quand tu veux : l'arbre dépend du temps révisé."}
            </p>
            <p className="text-xs text-[#e6e0ff]">{RULE}</p>
          </motion.div>
        )}

        {sim.phase === "running" && (
          <motion.div
            key="running"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="relative space-y-4 text-center"
          >
            <p className="text-sm font-semibold text-[#e6e0ff]">
              {sim.subject.emoji} {sim.subject.name} · séance en cours
            </p>
            <p className="font-heading text-6xl font-black tabular-nums" aria-live="polite">
              {remaining(sim)}
            </p>
            <p className="text-sm text-[#e6e0ff]">{sim.planned === FREE ? "révisées" : "restantes"}</p>
            <div className="flex justify-center py-2">
              <GrowingTree minutes={sim.elapsed} size={110} />
            </div>
            {sim.planned !== FREE && (
              <div className="h-3 overflow-hidden rounded-full bg-white/20" aria-hidden>
                <motion.div
                  className="h-full rounded-full bg-[#c6f432]"
                  animate={{ width: `${(sim.elapsed / sim.planned) * 100}%` }}
                />
              </div>
            )}
            <p className="flex items-center justify-center gap-2 text-sm text-[#e6e0ff]">
              <span className="size-2.5 rounded-full bg-[#22c55e]" aria-hidden /> {DEMO_BUDDY.name} révise
              aussi en ce moment
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={sim.skip}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-semibold outline-none focus-visible:ring-4 focus-visible:ring-white/60"
              >
                <FastForward className="size-4" aria-hidden /> +5 min (aperçu)
              </button>
              <button
                type="button"
                onClick={sim.stop}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-white/40 px-4 text-sm font-semibold outline-none focus-visible:ring-4 focus-visible:ring-white/60"
              >
                <Square className="size-4" aria-hidden /> {sim.planned === FREE ? "Terminer" : "Arrêter"}
              </button>
            </div>
            <p className="text-xs text-[#e6e0ff]">Aperçu accéléré : 1 seconde = 1 minute.</p>
          </motion.div>
        )}

        {sim.phase === "harvest" && sim.planted && (
          <motion.div
            key="harvest"
            ref={ref}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="relative space-y-4 text-center"
          >
            <p className="text-sm font-semibold text-[#e6e0ff]">Récolte !</p>
            <motion.span
              aria-hidden
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: [0, 1.3, 1], rotate: 0 }}
              transition={{ duration: 0.8 }}
              className="block text-8xl"
            >
              {TREE_EMOJI[sim.planted]}
            </motion.span>
            <h3 className="font-heading text-3xl font-black">
              {sim.planted === "arbre" ? "Un arbre" : sim.planted === "arbuste" ? "Un arbuste" : "Une pousse"}{" "}
              rejoint ta forêt
            </h3>
            <ul className="grid grid-cols-2 gap-2 text-sm">
              <li className="rounded-2xl bg-white/15 p-3">
                <span className="block font-heading text-2xl font-black">
                  {sim.planned === FREE ? sim.elapsed : sim.planned} min
                </span>
                {sim.subject.name}
              </li>
              <li className="rounded-2xl bg-[#c6f432] p-3 text-[#1a1030]">
                <span className="block font-heading text-2xl font-black">🔥 {DEMO_STREAK + 1} j</span>
                Érable rouge débloqué 🍁
              </li>
            </ul>
            <div className="flex flex-col gap-2">
              {onSeeForest && (
                <button
                  type="button"
                  onClick={onSeeForest}
                  className="min-h-12 rounded-full bg-[#c6f432] font-bold text-[#1a1030] outline-none focus-visible:ring-4 focus-visible:ring-white/60"
                >
                  Voir ma forêt
                </button>
              )}
              <button
                type="button"
                onClick={sim.reset}
                className="min-h-12 rounded-full border-2 border-white/40 font-bold outline-none focus-visible:ring-4 focus-visible:ring-white/60"
              >
                Encore une séance
              </button>
            </div>
          </motion.div>
        )}

        {sim.phase === "died" && (
          <motion.div
            key="died"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative space-y-3 text-center"
          >
            <span aria-hidden className="block text-7xl grayscale">
              🥀
            </span>
            <h3 className="font-heading text-2xl font-black">Cet arbre-là n&apos;a pas poussé</h3>
            <p className="text-sm text-[#e6e0ff]">
              {sim.planned === FREE
                ? "Moins de 10 minutes : pas encore d'arbre."
                : "Séance arrêtée avant la fin."}{" "}
              Ta forêt, elle, est intacte. On recommence ?
            </p>
            <button
              type="button"
              onClick={sim.reset}
              className="min-h-12 w-full rounded-full bg-[#c6f432] font-bold text-[#1a1030] outline-none focus-visible:ring-4 focus-visible:ring-white/60"
            >
              Réessayer
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export function ForestB({ trees, planted }: { trees: TreeKind[]; planted: TreeKind | null }) {
  const pct = (DEMO_FOREST.minutesThisWeek / DEMO_FOREST.goalMinutes) * 100;
  return (
    <Panel label="Ma forêt" className="space-y-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-heading text-xl font-black text-[var(--rf-text)]">Ma forêt</h3>
        <span className="text-sm font-semibold text-[var(--rf-violet-text)]">{trees.length} arbres</span>
      </div>
      <ul
        aria-label={`${trees.length} arbres`}
        className="grid grid-cols-4 gap-2 rounded-[24px] bg-[linear-gradient(180deg,#e8f8c8_0%,#cdeb8f_100%)] p-3 sm:grid-cols-6"
      >
        {trees.map((t, i) => {
          const isNew = planted !== null && i === trees.length - 1;
          return (
            <motion.li
              key={`${t}-${i}`}
              initial={isNew ? { scale: 0, y: -30 } : { scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={
                isNew ? { type: "spring", stiffness: 260, damping: 10, delay: 0.3 } : { delay: i * 0.03 }
              }
              className={cn(
                "flex aspect-square items-center justify-center rounded-2xl bg-white/45 text-3xl",
                isNew && "ring-4 ring-[#c6f432]",
              )}
              title={TREE_NAME[t]}
            >
              <span aria-hidden>{TREE_EMOJI[t]}</span>
              <span className="sr-only">{TREE_NAME[t]}</span>
            </motion.li>
          );
        })}
      </ul>
      <div className="space-y-1.5">
        <div className="flex justify-between text-sm">
          <span className="font-semibold text-[var(--rf-text)]">Cette semaine</span>
          <span className="text-[var(--rf-muted)]">3 h 20 sur 5 h</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-[var(--rf-line)]">
          <motion.div
            className="h-full rounded-full bg-[#86b300]"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 1 }}
          />
        </div>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-semibold text-[var(--rf-text)]">
          Arbres rares (avec ta série de {DEMO_STREAK} jours)
        </p>
        <ul className="grid grid-cols-3 gap-2">
          {RARE_TREES.map((r) => {
            const unlocked = DEMO_STREAK >= r.day;
            return (
              <li
                key={r.kind}
                className="flex flex-col items-center gap-1 rounded-2xl bg-[var(--rf-surface-tint)] p-2 text-center"
              >
                <span aria-hidden className={cn("text-3xl", !unlocked && "opacity-40 grayscale")}>
                  {TREE_EMOJI[r.kind]}
                </span>
                <span className="text-xs font-semibold text-[var(--rf-text)]">{TREE_NAME[r.kind]}</span>
                <span className="text-[11px] text-[var(--rf-muted)]">
                  {unlocked ? "débloqué" : `encore ${r.day - DEMO_STREAK} j`}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="text-xs text-[var(--rf-muted)]">
        Toi seul vois ta forêt. Règles des arbres : convention Revio.
      </p>
    </Panel>
  );
}

/* ---------- A. Boussole: the ring is the timer, the tree grows inside ---------- */

function FocusCompass({ sim }: { sim: FocusSim }) {
  const ref = useHarvestCelebration(sim.phase);
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <Panel className="space-y-4">
        {sim.phase === "choose" ? (
          <>
            <h3 className="font-heading text-xl font-bold text-[var(--rf-text)]">
              Réviser : 1 séance = 1 arbre
            </h3>
            <SubjectChips sim={sim} />
            <DurationChips sim={sim} />
            <PrimaryButton onClick={sim.start} className="w-full">
              <Play className="size-4" aria-hidden />
              {sim.planned === FREE ? "Lancer le chrono" : `Lancer ${sim.planned} min`}
            </PrimaryButton>
            <p className="text-xs text-[var(--rf-muted)]">{RULE}</p>
          </>
        ) : (
          <div ref={ref} className="flex flex-col items-center gap-4 text-center">
            <Ring
              value={sim.phase === "running" && sim.planned !== FREE ? sim.elapsed : 20}
              max={sim.planned === FREE ? 20 : sim.planned}
              size={220}
              label={`Séance : ${remaining(sim)}`}
            >
              {sim.phase === "died" ? (
                <span className="text-6xl" aria-hidden>
                  🥀
                </span>
              ) : (
                <GrowingTree
                  minutes={sim.phase === "harvest" ? sim.planned || sim.elapsed : sim.elapsed}
                  size={64}
                />
              )}
              <span className="font-heading text-2xl font-black text-[var(--rf-text)] tabular-nums">
                {sim.phase === "running" ? remaining(sim) : sim.phase === "harvest" ? "Récolté !" : "Arrêtée"}
              </span>
            </Ring>
            <p className="text-sm text-[var(--rf-muted)]">
              {sim.phase === "running"
                ? `${sim.subject.name} · aperçu accéléré (1 s = 1 min)`
                : sim.phase === "harvest" && sim.planted
                  ? `${TREE_NAME[sim.planted]} planté dans ta forêt. Bravo !`
                  : "Ta forêt est intacte, seul cet arbre n'a pas poussé."}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {sim.phase === "running" ? (
                <>
                  <GhostButton onClick={sim.skip}>
                    <FastForward className="size-4" aria-hidden /> +5 min (aperçu)
                  </GhostButton>
                  <GhostButton onClick={sim.stop}>
                    <Square className="size-4" aria-hidden /> {sim.planned === FREE ? "Terminer" : "Arrêter"}
                  </GhostButton>
                </>
              ) : (
                <PrimaryButton onClick={sim.reset}>Nouvelle séance</PrimaryButton>
              )}
            </div>
          </div>
        )}
      </Panel>
      <Panel className="space-y-3">
        <div className="flex items-center gap-2">
          <TreePine className="size-5 text-[#4a7a00]" aria-hidden />
          <h3 className="font-heading text-lg font-bold text-[var(--rf-text)]">Ma forêt cette semaine</h3>
        </div>
        <p className="text-3xl leading-snug" role="img" aria-label={`${sim.trees.length} arbres`}>
          {sim.trees.map((t, i) => (
            <span key={i} aria-hidden>
              {TREE_EMOJI[t]}
            </span>
          ))}
        </p>
        <p className="text-sm text-[var(--rf-muted)]">
          {sim.trees.length} arbres · 3 h 20 révisées sur ton objectif de 5 h. Prochain arbre rare : érable
          rouge au jour 7 de ta série.
        </p>
      </Panel>
    </div>
  );
}

/* ---------- C. Fil du jour: one sentence to launch, a strip of trees ---------- */

function FocusThread({ sim }: { sim: FocusSim }) {
  const ref = useHarvestCelebration(sim.phase);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Panel tint className="space-y-3">
        {sim.phase === "choose" ? (
          <>
            <p className="flex flex-wrap items-center gap-2 text-lg font-semibold text-[var(--rf-text)]">
              Réviser
              <select
                aria-label="Matière"
                value={sim.subjectId}
                onChange={(e) => sim.setSubjectId(e.target.value)}
                className="min-h-11 rounded-full border-2 border-[var(--rf-line)] bg-[var(--rf-surface)] px-3 text-base"
              >
                {DEMO_SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.id === sim.suggestedId ? " (conseillée)" : ""}
                  </option>
                ))}
              </select>
              pendant
              <select
                aria-label="Durée"
                value={sim.planned}
                onChange={(e) => sim.setPlanned(Number(e.target.value))}
                className="min-h-11 rounded-full border-2 border-[var(--rf-line)] bg-[var(--rf-surface)] px-3 text-base"
              >
                {DURATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d} min
                  </option>
                ))}
                <option value={FREE}>le temps que je veux</option>
              </select>
            </p>
            <PrimaryButton onClick={sim.start}>
              <Play className="size-4" aria-hidden /> C&apos;est parti
            </PrimaryButton>
            <p className="text-xs text-[var(--rf-muted)]">{RULE}</p>
          </>
        ) : (
          <div ref={ref} className="space-y-3">
            <p className="text-lg font-semibold text-[var(--rf-text)]" aria-live="polite">
              {sim.phase === "running"
                ? `${sim.subject.name} : ${remaining(sim)} ${sim.planned === FREE ? "révisées" : "restantes"} ${stageEmoji(sim.elapsed)}`
                : sim.phase === "harvest" && sim.planted
                  ? `Bravo : ${TREE_NAME[sim.planted].toLowerCase()} ${TREE_EMOJI[sim.planted]} planté !`
                  : "Séance arrêtée : ta forêt reste intacte."}
            </p>
            {sim.phase === "running" && sim.planned !== FREE && (
              <div className="h-2.5 overflow-hidden rounded-full bg-[var(--rf-line)]" aria-hidden>
                <motion.div
                  className="h-full rounded-full bg-[#7b2ff7]"
                  animate={{ width: `${(sim.elapsed / sim.planned) * 100}%` }}
                />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {sim.phase === "running" ? (
                <>
                  <GhostButton onClick={sim.skip}>+5 min (aperçu)</GhostButton>
                  <GhostButton onClick={sim.stop}>
                    {sim.planned === FREE ? "Terminer" : "Arrêter"}
                  </GhostButton>
                </>
              ) : (
                <GhostButton onClick={sim.reset}>Nouvelle séance</GhostButton>
              )}
            </div>
          </div>
        )}
      </Panel>
      <Panel className="space-y-2">
        <p className="font-semibold text-[var(--rf-text)]">
          Cette semaine : {sim.trees.length} arbres, 3 h 20 sur 5 h
        </p>
        <div
          className="overflow-hidden rounded-2xl bg-[linear-gradient(180deg,#e8f8c8,#cdeb8f)] py-2"
          role="img"
          aria-label={`${sim.trees.length} arbres`}
        >
          <motion.p
            className="flex w-max gap-2 text-3xl"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
            aria-hidden
          >
            {[...sim.trees, ...sim.trees].map((t, i) => (
              <span key={i}>{TREE_EMOJI[t]}</span>
            ))}
          </motion.p>
        </div>
        <p className="text-xs text-[var(--rf-muted)]">Toi seul vois ta forêt. Convention Revio.</p>
      </Panel>
    </div>
  );
}
