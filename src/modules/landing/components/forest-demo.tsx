"use client";

import { Sprout, RotateCcw } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { calmHue } from "./calm-hue";
import { TreeArt, treeLabel } from "@/modules/forest/components/tree-art";
import { treeSize, type Species } from "@/modules/forest/domain/forest";
import { XP_RULES } from "@/modules/gamification/domain/xp";
import { MockChip, Tilt, useBurst } from "./motion";
import { Reveal } from "./reveal";

const SUBJECTS = [
  { id: "maths", name: "Maths", emoji: "📐" },
  { id: "francais", name: "Français", emoji: "📖" },
  { id: "anglais", name: "Anglais", emoji: "🌍" },
  { id: "svt", name: "SVT", emoji: "🧪" },
] as const;
const DURATIONS = [10, 25, 45, 60] as const;
const PLOTS = 8;
/** A rare species now and then in the example, as the streak gives in the app. */
const SPECIES_OF_PLOT: readonly Species[] = ["oak", "oak", "cherry", "oak", "oak", "maple", "oak", "sequoia"];

type Planted = { key: number; subject: (typeof SUBJECTS)[number]["id"]; minutes: number };

/**
 * « Fais pousser ta forêt » (D-106): pick a subject and a length, the tree to win grows on the spot, « Planter » adds
 * it to a little forest with confetti. Invented data; the tree sizes and the XP come from the real engine
 * (`forest/domain`, `gamification/domain`), so the example says what the app does.
 */
export function ForestDemo() {
  const [subject, setSubject] = useState<(typeof SUBJECTS)[number]["id"]>("maths");
  const [minutes, setMinutes] = useState<number>(25);
  const [planted, setPlanted] = useState<Planted[]>([]);
  const [said, setSaid] = useState("");
  const [burst, fire] = useBurst();

  const size = treeSize(minutes * 60);
  const xp = minutes * XP_RULES.xpPerMinute;
  const totalXp = planted.reduce((sum, p) => sum + p.minutes * XP_RULES.xpPerMinute, 0);
  const full = planted.length >= PLOTS;
  const subjectName = SUBJECTS.find((s) => s.id === subject)!.name;
  const ofSubject = /^[aeiouyéèh]/i.test(subjectName) ? `d'${subjectName}` : `de ${subjectName}`;

  return (
    <section id="foret" aria-labelledby="foret-title" className="scroll-mt-20 py-16 sm:py-24">
      <Reveal className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <h2 id="foret-title" className="landing-display text-4xl sm:text-5xl">
            Chaque séance, <em className="landing-gradient-text landing-shimmer not-italic">un arbre</em>
          </h2>
          <p className="text-revio-text-readable dark:text-[#cfc6e6]">
            Plus tu révises longtemps, plus l&apos;arbre est grand. Essaie : choisis une matière et une durée,
            puis plante.
          </p>
          <p className="flex justify-center">
            <MockChip />
          </p>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <Tilt className="rounded-[28px]" max={4}>
            <article
              aria-labelledby="forest-demo-title"
              className="relative h-full space-y-5 overflow-hidden rounded-[28px] bg-[linear-gradient(160deg,#7b2ff7,#5b1bc4_55%,#332a8f)] p-5 text-white shadow-[0_30px_60px_-28px_rgb(51_42_143/0.8)] sm:p-6"
            >
              {burst}
              <span
                aria-hidden
                className="absolute -top-16 -right-14 size-48 rounded-full bg-revio-lime/15"
              />
              <h3 id="forest-demo-title" className="relative font-heading text-2xl font-black">
                Prêt à faire pousser un arbre ?
              </h3>

              <div className="relative space-y-2">
                <p id="forest-subject-label" className="text-sm font-semibold">
                  Quelle matière ?
                </p>
                <div
                  role="group"
                  aria-labelledby="forest-subject-label"
                  className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  {SUBJECTS.map((s, i) => {
                    const hue = calmHue(i);
                    const on = s.id === subject;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setSubject(s.id)}
                        className={cn(
                          "landing-wiggle-hover flex min-h-14 items-center gap-2 rounded-2xl px-3 font-heading text-sm font-bold transition-transform outline-none hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-white/70 active:scale-95 motion-reduce:transition-none",
                          on && "ring-[3px] ring-revio-lime",
                        )}
                        style={{ background: hue.bg, color: hue.fg }}
                      >
                        <span aria-hidden className="landing-wiggle-target text-xl">
                          {s.emoji}
                        </span>
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative space-y-2">
                <p id="forest-duration-label" className="text-sm font-semibold">
                  Combien de temps ?
                </p>
                <div role="group" aria-labelledby="forest-duration-label" className="flex flex-wrap gap-2">
                  {DURATIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={m === minutes}
                      onClick={() => setMinutes(m)}
                      className={cn(
                        "min-h-11 min-w-20 rounded-full px-4 font-heading text-sm font-bold transition-transform outline-none hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-white/70 active:scale-95 motion-reduce:transition-none",
                        m === minutes
                          ? "bg-revio-lime text-revio-midnight"
                          : "border-2 border-white/40 bg-white/10 text-white hover:bg-white/20",
                      )}
                    >
                      {m} min
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative flex items-end gap-4 rounded-3xl bg-white/12 p-4 ring-1 ring-white/25">
                <div className="grid size-28 shrink-0 place-items-end rounded-2xl bg-[linear-gradient(180deg,#e4d4ff66,#f3eeff66)] p-1">
                  {/* `key`: the tree grows again at each change of length. */}
                  <div key={minutes} className="landing-grow size-full">
                    <TreeArt size={size} seed={`demo-${minutes}`} className="landing-sway size-full" />
                  </div>
                </div>
                <p className="flex-1 text-sm" aria-live="polite">
                  <strong className="block font-heading text-xl">{treeLabel(size)}</strong>
                  {minutes} min {ofSubject} : <strong className="text-revio-lime">+{xp} XP</strong>
                </p>
              </div>

              <button
                type="button"
                disabled={full}
                onClick={(e) => {
                  fire(e, ["🌱", "✦", "🍃", "★"]);
                  setPlanted((p) => [...p, { key: Date.now(), subject, minutes }]);
                  setSaid(`Planté en ${subjectName} : ${treeLabel(size).toLowerCase()}, +${xp} XP.`);
                }}
                className="landing-shine relative inline-flex min-h-13 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-revio-lime px-6 font-heading text-base font-black text-revio-midnight shadow-[0_12px_26px_-10px_rgb(198_244_50/0.9)] transition-transform outline-none hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-white/70 active:scale-[0.98] disabled:opacity-60 motion-reduce:transition-none"
              >
                <Sprout className="size-5" aria-hidden />
                {full ? "Ta forêt est pleine" : "Planter cet arbre"}
              </button>
            </article>
          </Tilt>

          <article
            aria-labelledby="forest-garden-title"
            className="flex flex-col gap-4 rounded-[28px] bg-white p-5 text-[#4a17a8] shadow-sm ring-1 ring-[#e7ddfb] sm:p-6 dark:bg-white/5 dark:text-[#cdb8ff] dark:ring-white/10"
          >
            <header className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="forest-garden-title" className="font-heading text-2xl font-black">
                Ma forêt
              </h3>
              <p className="rounded-full bg-white px-3 py-1 font-heading text-sm font-black text-revio-midnight tabular-nums dark:bg-[#1a1030] dark:text-revio-lime">
                {planted.length} {planted.length > 1 ? "arbres" : "arbre"} · {totalXp} XP
              </p>
            </header>
            <ul aria-label="Arbres plantés" className="grid flex-1 grid-cols-4 gap-2">
              {Array.from({ length: PLOTS }, (_, i) => {
                const p = planted[i];
                if (!p) {
                  return (
                    <li
                      key={`empty-${i}`}
                      aria-label="Emplacement libre"
                      className="grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-current/30 text-xl opacity-60"
                    >
                      <span aria-hidden>🟫</span>
                    </li>
                  );
                }
                const s = SUBJECTS.findIndex((x) => x.id === p.subject);
                const tree = treeSize(p.minutes * 60);
                return (
                  <li
                    key={p.key}
                    aria-label={`${treeLabel(tree, SPECIES_OF_PLOT[i])}, ${SUBJECTS[s].name}, ${p.minutes} min`}
                    className="pillar-pop relative grid aspect-square place-items-end rounded-2xl p-1"
                    style={{ background: calmHue(0).bg }}
                  >
                    <TreeArt
                      size={tree}
                      species={SPECIES_OF_PLOT[i]}
                      seed={`plot-${p.key}`}
                      className="size-full"
                    />
                    <span aria-hidden className="absolute top-1 left-1 text-sm">
                      {SUBJECTS[s].emoji}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="min-h-5 text-sm font-semibold" role="status">
              {said}
            </p>
            <button
              type="button"
              onClick={() => {
                setPlanted([]);
                setSaid("Forêt vidée : à toi de replanter.");
              }}
              disabled={planted.length === 0}
              className="inline-flex min-h-11 items-center justify-center gap-2 self-center rounded-full bg-white px-4 text-sm font-bold text-revio-midnight outline-none hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 disabled:hover:scale-100 dark:bg-[#1a1030] dark:text-white"
            >
              <RotateCcw className="size-4" aria-hidden /> Recommencer
            </button>
          </article>
        </div>
      </Reveal>
    </section>
  );
}
