"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, BarChart3, Flame, Sprout, Target, Timer, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { GhostButton, Panel, PrimaryButton } from "./kit";
import type { Variant } from "./variants";

const PROMISE =
  "Revio calcule tes moyennes, te dit quelle note viser, suit ton travail et te fait pousser une forêt, avec tes amis.";

const VERBS: { Icon: LucideIcon; verb: string; example: string; color: string }[] = [
  { Icon: BarChart3, verb: "Calcule", example: "tes moyennes : « 13,4 en maths »", color: "#7b2ff7" },
  { Icon: Target, verb: "Vise", example: "la bonne note : « 15 au prochain contrôle »", color: "#c0157a" },
  { Icon: Timer, verb: "Révise", example: "25 min = un arbre dans ta forêt 🌳", color: "#2563eb" },
  { Icon: Users, verb: "Avance à deux", example: "ton binôme révise : rejoins-le", color: "#4a7a00" },
];

export function WelcomeDemo({ variant }: { variant: Variant }) {
  if (variant === "A") return <WelcomeCompass />;
  if (variant === "B") return <WelcomeSteps />;
  return <WelcomeSentence />;
}

function NavPreview({ items }: { items: string[] }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-[var(--rf-muted)]">Navigation proposée</p>
      <ul
        className="flex justify-between gap-1 rounded-full bg-[#332a8f] p-1.5 text-xs font-semibold text-white"
        aria-label="Navigation proposée"
      >
        {items.map((it, i) => (
          <li key={it} className={cn("flex-1 rounded-full px-2 py-2 text-center", i === 0 && "bg-[#4b3fa8]")}>
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* A. One card, four verbs that light up one after the other, one button. */
function WelcomeCompass() {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <Panel className="space-y-5">
        <p className="font-heading text-3xl font-black tracking-[-0.03em] text-[var(--rf-text)] sm:text-4xl">
          Bienvenue sur Revio 👋
        </p>
        <p className="text-lg text-[var(--rf-text)]">{PROMISE}</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {VERBS.map(({ Icon, verb, example, color }, i) => (
            <motion.li
              key={verb}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.18 }}
              className="flex items-start gap-3 rounded-2xl bg-[var(--rf-surface-tint)] p-3"
            >
              <motion.span
                className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-white"
                style={{ background: color }}
                animate={{ rotate: [0, -8, 8, 0] }}
                transition={{ delay: 0.4 + i * 0.18, duration: 0.6 }}
                aria-hidden
              >
                <Icon className="size-5" />
              </motion.span>
              <span>
                <span className="block font-bold text-[var(--rf-text)]">{verb}</span>
                <span className="block text-sm text-[var(--rf-muted)]">{example}</span>
              </span>
            </motion.li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3">
          <PrimaryButton>
            Ajouter ma première note <ArrowRight className="size-4" aria-hidden />
          </PrimaryButton>
          <GhostButton>Importer mon bulletin</GhostButton>
        </div>
      </Panel>
      <div className="space-y-5">
        <Panel tint className="space-y-2">
          <p className="font-semibold text-[var(--rf-text)]">Pourquoi commencer par une note ?</p>
          <p className="text-sm text-[var(--rf-muted)]">
            Dès la première note, Revio affiche ta moyenne et la note à viser. Le reste (forêt, amis) se
            débloque en chemin, sans tutoriel.
          </p>
        </Panel>
        <NavPreview items={["Notes", "Réviser", "Amis", "Plus"]} />
      </div>
    </div>
  );
}

/* B. Three one-gesture steps; the preview on the side fills in as you answer. */
export function WelcomeSteps({ onDone, showNav = true }: { onDone?: () => void; showNav?: boolean } = {}) {
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<number | null>(null);
  const [subjects, setSubjects] = useState<string[]>([]);
  const toggle = (s: string) => setSubjects((x) => (x.includes(s) ? x.filter((y) => y !== s) : [...x, s]));
  const steps = [
    {
      title: "Quelle moyenne vises-tu ?",
      body: (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Objectif de moyenne">
          {[10, 12, 14, 16].map((g) => (
            <GhostButton key={g} pressed={goal === g} onClick={() => setGoal(g)} className="min-w-16 text-lg">
              {g}
            </GhostButton>
          ))}
        </div>
      ),
    },
    {
      title: "Tes matières, en un geste",
      body: (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Matières">
          {["📐 Maths", "📖 Français", "🌍 Anglais", "🧪 SVT", "🏛️ Histoire"].map((s) => (
            <GhostButton key={s} pressed={subjects.includes(s)} onClick={() => toggle(s)}>
              {s}
            </GhostButton>
          ))}
        </div>
      ),
    },
    {
      title: "Ta forêt t'attend",
      body: (
        <p className="text-[var(--rf-muted)]">
          Révise 25 minutes : un arbre pousse. Une série de jours, et des arbres rares apparaissent.
        </p>
      ),
    },
  ];
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel className="space-y-5">
        <p className="text-sm font-semibold text-[var(--rf-violet-text)]">{PROMISE}</p>
        <ol className="flex gap-2" aria-label={`Étape ${step + 1} sur 3`}>
          {steps.map((s, i) => (
            <li key={s.title} className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--rf-line)]">
              <motion.span
                className="block h-full rounded-full bg-[#7b2ff7]"
                animate={{ width: i <= step ? "100%" : "0%" }}
              />
            </li>
          ))}
        </ol>
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -40, opacity: 0 }}
            className="space-y-4"
          >
            <p className="font-heading text-3xl font-black tracking-[-0.03em] text-[var(--rf-text)]">
              {steps[step].title}
            </p>
            {steps[step].body}
          </motion.div>
        </AnimatePresence>
        <div className="flex flex-wrap gap-3">
          {step > 0 && <GhostButton onClick={() => setStep(step - 1)}>Retour</GhostButton>}
          <PrimaryButton onClick={() => (step < 2 ? setStep(step + 1) : onDone?.())}>
            {step < 2 ? "Suivant" : "C'est parti !"} <ArrowRight className="size-4" aria-hidden />
          </PrimaryButton>
        </div>
      </Panel>
      <Panel tint className="space-y-4" label="Aperçu qui se remplit">
        <p className="text-xs font-semibold text-[var(--rf-muted)]">Ce que tu verras ensuite</p>
        <div className="flex items-center gap-4 rounded-2xl bg-[var(--rf-surface)] p-4">
          <Target className="size-8 text-[var(--rf-magenta-text)]" aria-hidden />
          <div>
            <p className="text-sm text-[var(--rf-muted)]">Objectif</p>
            <motion.p
              key={goal ?? 0}
              initial={{ scale: 1.4 }}
              animate={{ scale: 1 }}
              className="font-heading text-3xl font-black text-[var(--rf-text)]"
            >
              {goal ?? "?"} / 20
            </motion.p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-2">
          <AnimatePresence>
            {subjects.map((s) => (
              <motion.li
                key={s}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="rounded-full bg-[#ede4ff] px-3 py-1.5 text-sm font-semibold text-[#4a17a8]"
              >
                {s}
              </motion.li>
            ))}
          </AnimatePresence>
          {subjects.length === 0 && (
            <li className="text-sm text-[var(--rf-muted)]">Tes matières apparaîtront ici.</li>
          )}
        </ul>
        <div className="flex items-end gap-2" aria-hidden>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              initial={{ scale: 0 }}
              animate={{ scale: step >= 2 ? 1 : 0.4, opacity: step >= 2 ? 1 : 0.35 }}
              transition={{ delay: i * 0.12, type: "spring" }}
              className="origin-bottom"
            >
              <Sprout className="size-10 text-[#4a7a00]" />
            </motion.span>
          ))}
        </div>
        {showNav && <NavPreview items={["Notes", "Réviser", "Forêt", "Amis"]} />}
      </Panel>
    </div>
  );
}

/* C. One sentence, four lines, one button. */
function WelcomeSentence() {
  return (
    <Panel className="mx-auto max-w-3xl space-y-6">
      <p className="font-heading text-3xl leading-tight font-black tracking-[-0.03em] text-[var(--rf-text)] sm:text-4xl">
        Revio <Mark>calcule</Mark> tes moyennes, te dit quelle note <Mark>viser</Mark>, suit ton{" "}
        <Mark>travail</Mark> et fait pousser ta <Mark>forêt</Mark>, avec tes amis.
      </p>
      <ul className="divide-y divide-[var(--rf-line)]">
        {VERBS.map(({ Icon, verb, example, color }, i) => (
          <motion.li
            key={verb}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.12 }}
            className="flex min-h-16 items-center gap-4 py-2"
          >
            <Icon className="size-6 shrink-0" style={{ color }} aria-hidden />
            <span className="flex-1">
              <span className="font-bold text-[var(--rf-text)]">{verb}</span>{" "}
              <span className="text-[var(--rf-muted)]">{example}</span>
            </span>
            <ArrowRight className="size-5 text-[var(--rf-muted)]" aria-hidden />
          </motion.li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-4">
        <PrimaryButton>Commencer par mes notes</PrimaryButton>
        <span className="flex items-center gap-1 text-sm text-[var(--rf-muted)]">
          <Flame className="size-4 text-[#b45309]" aria-hidden /> 30 secondes, sans tutoriel
        </span>
      </div>
      <NavPreview items={["Notes", "Réviser", "Amis"]} />
    </Panel>
  );
}

function Mark({ children }: { children: string }) {
  return (
    <span className="relative whitespace-nowrap">
      <motion.span
        aria-hidden
        className="absolute inset-x-0 bottom-1 -z-0 h-3 origin-left rounded-full bg-[#c6f432]"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.3, duration: 0.6 }}
      />
      <span className="relative">{children}</span>
    </span>
  );
}
