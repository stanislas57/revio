"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { BarChart3, Play, TreePine, Users, X } from "lucide-react";
import { MockBadge } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";
import { ForestB, ReviseCardB, useFocusSim, type Phase } from "../focus";
import { DeletionLayer } from "../kit";
import { NotesPlayground, useNotes } from "../notes";
import { vars } from "../refonte";
import { SocialPlayground } from "../social";
import type { ThemeName } from "../theme";
import { WelcomeSteps } from "../welcome";
import type { Screen } from "./screens";

const TITLES: Record<Screen, string> = {
  bienvenue: "Bienvenue",
  notes: "Mes notes",
  reviser: "Réviser",
  foret: "Ma forêt",
  amis: "Mes amis",
};

const MORE = [
  "Mon profil et mon niveau",
  "Trophées",
  "Classement entre amis",
  "Duels et fiches",
  "Groupes",
  "Réglages",
];

/**
 * Prototype only: variant B as a phone app (bottom tabs Notes · Réviser · Forêt · Amis, « Plus » behind the
 * avatar). Invented data; the session is simulated and sped up; nothing is saved.
 */
export function PhoneApp({ screen, phase, theme }: { screen: Screen; phase?: Phase; theme: ThemeName }) {
  const [tab, setTab] = useState<Screen>(screen);
  const [moreOpen, setMoreOpen] = useState(false);
  const notes = useNotes();
  const sim = useFocusSim({ phase, elapsed: phase === "running" ? 12 : undefined });
  const immersive = tab === "reviser" && sim.phase === "running";

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("min-h-dvh overflow-x-clip", theme === "dark" && "dark")} style={vars(theme)}>
        <div className="mx-auto max-w-md px-4 pt-3 pb-32">
          {tab !== "bienvenue" && !immersive && (
            <header className="flex items-center justify-between gap-3 pb-4">
              <div className="flex items-center gap-2">
                <span className="flex size-9 items-center justify-center rounded-full border-[3px] border-[#7b2ff7] font-heading text-sm font-black text-[var(--rf-text)]">
                  R
                </span>
                <h1 className="font-heading text-2xl font-black tracking-[-0.03em]">{TITLES[tab]}</h1>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-label="Plus : profil, trophées, classement, réglages"
                className="flex size-11 items-center justify-center rounded-full bg-[#ede4ff] text-sm font-bold text-[#4a17a8] outline-none focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40"
              >
                TOI
              </button>
            </header>
          )}

          <AnimatePresence mode="wait">
            <motion.main
              key={tab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              {tab === "bienvenue" && <h1 className="sr-only">Bienvenue sur Revio</h1>}
              {immersive && <h1 className="sr-only">Séance de révision en cours</h1>}
              <h2 className="sr-only">{immersive ? "Ta séance" : `Écran ${TITLES[tab]}`}</h2>
              {tab === "bienvenue" && (
                <div className="space-y-4 pt-4">
                  <p className="font-heading text-3xl font-black tracking-[-0.03em]">Salut 👋</p>
                  <WelcomeSteps onDone={() => setTab("notes")} showNav={false} />
                </div>
              )}
              {tab === "notes" && (
                <>
                  <NotesPlayground notes={notes} />
                  <DeletionLayer deletion={notes.deletion} />
                </>
              )}
              {tab === "reviser" && <ReviseCardB sim={sim} onSeeForest={() => setTab("foret")} />}
              {tab === "foret" && (
                <>
                  <ForestB trees={sim.trees} planted={sim.planted} />
                  <button
                    type="button"
                    onClick={() => setTab("reviser")}
                    className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#c6f432] font-bold text-[#1a1030] outline-none focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40"
                  >
                    <Play className="size-4" aria-hidden /> Planter un nouvel arbre
                  </button>
                </>
              )}
              {tab === "amis" && <SocialPlayground empty={false} />}
              <p className="flex flex-wrap items-center justify-center gap-2 pt-2 text-center text-xs text-[var(--rf-muted)]">
                <MockBadge /> Prototype, données inventées
              </p>
            </motion.main>
          </AnimatePresence>
        </div>

        {tab !== "bienvenue" && !immersive && <TabBar tab={tab} onChange={setTab} />}

        <AnimatePresence>
          {moreOpen && (
            <motion.div
              className="fixed inset-0 z-50 flex items-end bg-[#1a1030]/45"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Plus"
                initial={{ y: 300 }}
                animate={{ y: 0 }}
                exit={{ y: 300 }}
                onClick={(e) => e.stopPropagation()}
                className="mx-auto w-full max-w-md space-y-3 rounded-t-[32px] bg-[var(--rf-surface)] p-5 pb-10 text-[var(--rf-text)]"
              >
                <div className="flex items-center justify-between">
                  <p className="font-heading text-xl font-bold">Plus</p>
                  <button
                    type="button"
                    onClick={() => setMoreOpen(false)}
                    aria-label="Fermer"
                    className="flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40"
                  >
                    <X className="size-5" aria-hidden />
                  </button>
                </div>
                <ul className="divide-y divide-[var(--rf-line)]">
                  {MORE.map((m) => (
                    <li key={m} className="flex min-h-12 items-center text-[var(--rf-text)]">
                      {m}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-[var(--rf-muted)]">
                  Tout ce qui est bonus vit ici, jamais au premier plan.
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

function TabBar({ tab, onChange }: { tab: Screen; onChange: (s: Screen) => void }) {
  const item = (s: Screen, label: string, icon: ReactNode) => (
    <li className="flex-1">
      <button
        type="button"
        onClick={() => onChange(s)}
        aria-current={tab === s ? "page" : undefined}
        className={cn(
          "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-white/60",
          tab === s ? "bg-[#4b3fa8] text-white" : "text-[#e6e0ff]",
        )}
      >
        {icon}
        {label}
      </button>
    </li>
  );
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))]"
    >
      <ul className="relative mx-auto flex max-w-md items-center gap-1 rounded-full bg-[#332a8f] p-1.5 shadow-[0_14px_30px_-10px_rgba(51,42,143,0.8)]">
        {item("notes", "Notes", <BarChart3 className="size-5" aria-hidden />)}
        <li className="flex-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => onChange("reviser")}
            aria-current={tab === "reviser" ? "page" : undefined}
            className="mx-auto -mt-7 flex size-16 flex-col items-center justify-center rounded-full border-4 border-[#332a8f] bg-[#c6f432] text-[11px] font-black text-[#1a1030] outline-none focus-visible:ring-4 focus-visible:ring-white/60"
          >
            <Play className="size-5" aria-hidden />
            Réviser
          </motion.button>
        </li>
        {item("foret", "Forêt", <TreePine className="size-5" aria-hidden />)}
        {item("amis", "Amis", <Users className="size-5" aria-hidden />)}
      </ul>
    </nav>
  );
}
