"use client";

import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { subjectEmoji } from "@/modules/academic/domain/subject-look";
import { calmHue } from "./calm-hue";
import { TreeArt } from "@/modules/forest/components/tree-art";
import { MockChip, Tilt, useBurst } from "./motion";

/** Invented subjects: what Revio would say for each (examples only, with the « Données d'exemple » badge). */
const EXAMPLES = [
  { name: "Maths", aim: "13,5", avg: "11,8" },
  { name: "Français", aim: "12", avg: "12,6" },
  { name: "Anglais", aim: "11", avg: "14,2" },
  { name: "SVT", aim: "14", avg: "10,9" },
] as const;

/**
 * The colourful card next to the sign-in form (D-106): touch a subject, Revio tells the grade to aim for, with a
 * little confetti. Examples only; the real computation is in the app (`academic/domain`).
 */
export function AuthShowcase() {
  const [picked, setPicked] = useState(0);
  const [burst, fire] = useBurst();
  const ex = EXAMPLES[picked];

  return (
    <Tilt className="mx-auto w-full max-w-xl rounded-[32px] lg:order-1" max={5}>
      <section
        aria-labelledby="auth-showcase-title"
        className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(160deg,#7b2ff7,#5b1bc4_55%,#332a8f)] p-6 text-white shadow-[0_40px_80px_-40px_rgb(51_42_143/0.9)] sm:p-8"
      >
        {burst}
        <span aria-hidden className="absolute -top-20 -right-16 size-56 rounded-full bg-revio-lime/15" />
        <span aria-hidden className="absolute -bottom-24 -left-16 size-56 rounded-full bg-white/10" />
        <span
          aria-hidden
          className="landing-float absolute top-6 right-6 hidden rounded-2xl bg-revio-lime px-3 py-1.5 font-heading text-sm font-black text-revio-midnight shadow-lg sm:block"
          style={{ "--d": "5s", "--r": "-8deg" } as CSSProperties}
        >
          +25 XP ⚡
        </span>

        <div className="relative space-y-2">
          <MockChip />
          <h2
            id="auth-showcase-title"
            className="font-heading text-3xl leading-tight font-black text-balance sm:text-4xl"
          >
            Ta moyenne, ta note à viser, <span className="text-revio-lime">ta forêt.</span>
          </h2>
          <p className="text-[#e6e0ff]">
            Calcule ta moyenne et sache quelle note viser au prochain contrôle.
          </p>
        </div>

        <div className="relative mt-6 space-y-3">
          <p id="auth-showcase-pick" className="text-sm font-semibold">
            Touche une matière :
          </p>
          <div
            role="group"
            aria-labelledby="auth-showcase-pick"
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {EXAMPLES.map((s, i) => {
              const hue = calmHue(i);
              return (
                <button
                  key={s.name}
                  type="button"
                  aria-pressed={i === picked}
                  onClick={(e) => {
                    setPicked(i);
                    fire(e);
                  }}
                  className={cn(
                    "landing-wiggle-hover flex min-h-14 items-center gap-2 rounded-2xl px-3 font-heading text-sm font-bold transition-transform outline-none hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-white/70 active:scale-95 motion-reduce:transition-none",
                    i === picked && "ring-[3px] ring-revio-lime",
                  )}
                  style={{ background: hue.bg, color: hue.fg }}
                >
                  <span aria-hidden className="landing-wiggle-target text-xl">
                    {subjectEmoji(s.name)}
                  </span>
                  {s.name}
                </button>
              );
            })}
          </div>
          <div
            className="flex items-center gap-4 rounded-3xl bg-white/12 p-4 ring-1 ring-white/25"
            aria-live="polite"
          >
            <div key={picked} className="landing-grow flex-1">
              <p className="text-sm text-[#e6e0ff]">
                {ex.name} : moyenne {ex.avg}. Vise au prochain contrôle
              </p>
              <p className="font-heading text-5xl font-black text-revio-lime tabular-nums">{ex.aim}/20</p>
            </div>
            <div aria-hidden className="size-24 shrink-0">
              <TreeArt size="big" seed="auth-showcase" className="landing-sway size-full" />
            </div>
          </div>
          <p className="text-xs text-[#e6e0ff]">
            Exemples inventés. Calcul selon la convention Revio, pas une règle officielle.
          </p>
        </div>
      </section>
    </Tilt>
  );
}
