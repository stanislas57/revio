"use client";

import { useState, type ReactNode } from "react";
import { BarChart3, BookOpen, Clock, Flame, Trophy, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** The squares of the home, with invented figures (the real ones read the account). */
const SQUARES: { Icon: LucideIcon; title: string; value: string; hint: string }[] = [
  { Icon: Trophy, title: "Niveau 3 · Curieux", value: "640 XP", hint: "160 XP avant le niveau 4" },
  { Icon: Flame, title: "Série", value: "5 jours", hint: "Record : 9 jours" },
  { Icon: Clock, title: "Cette semaine", value: "3 h 20", hint: "Objectif : 5 h" },
  { Icon: BarChart3, title: "Mes notes", value: "13,9", hint: "Mention Bien à 0,1 pt" },
  { Icon: Users, title: "Amis", value: "4", hint: "2 révisent maintenant" },
];

const RADII = [
  "[border-radius:30px_38px_32px_36px/36px_30px_38px_32px]",
  "[border-radius:38px_30px_36px_32px/32px_38px_30px_36px]",
  "[border-radius:34px_34px_40px_28px/30px_36px_34px_38px]",
  "[border-radius:32px_38px_30px_36px/38px_32px_36px_30px]",
] as const;

const VIOLET = "#7b2ff7";
const BLUE = "#2563eb";

/** Three ways to paint the squares violet to blue. Every text is white on at least 5.1:1 (or dark on the pastel one). */
const VARIANTS: {
  id: string;
  name: string;
  hint: string;
  square: (i: number, n: number) => { className: string; style?: React.CSSProperties };
}[] = [
  {
    id: "A",
    name: "Dégradé identique",
    hint: "Chaque carré porte le même dégradé violet → bleu en diagonale. Le plus simple et le plus lisible.",
    square: () => ({
      className: "text-white shadow-[0_12px_26px_rgba(80,60,240,0.28)]",
      style: { backgroundImage: `linear-gradient(135deg, ${VIOLET} 0%, ${BLUE} 100%)` },
    }),
  },
  {
    id: "B",
    name: "Bande continue",
    hint: "Les carrés se suivent comme un seul ruban : le premier est violet, le dernier bleu, chacun prend sa part du dégradé.",
    square: (i, n) => {
      const from = mix(VIOLET, BLUE, i / n);
      const to = mix(VIOLET, BLUE, (i + 1) / n);
      return {
        className: "text-white shadow-[0_12px_26px_rgba(80,60,240,0.24)]",
        style: { backgroundImage: `linear-gradient(90deg, ${from} 0%, ${to} 100%)` },
      };
    },
  },
  {
    id: "C",
    name: "Halo pastel",
    hint: "Fond clair lavande → bleu ciel, texte foncé, liseré en dégradé et un halo qui s'allume au survol. Plus doux.",
    square: () => ({
      className:
        "border-2 border-transparent text-revio-midnight [background:linear-gradient(135deg,#efe6ff,#dfeaff)_padding-box,linear-gradient(135deg,#7b2ff7,#2563eb)_border-box] hover:shadow-[0_0_0_6px_rgba(99,102,241,0.15),0_14px_30px_rgba(80,60,240,0.25)]",
    }),
  },
];

function mix(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((k) => parseInt(a.slice(k, k + 2), 16));
  const pb = [1, 3, 5].map((k) => parseInt(b.slice(k, k + 2), 16));
  return `#${pa
    .map((v, k) =>
      Math.round(v + (pb[k]! - v) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-5">
      <h2 id={id} className="font-heading text-2xl font-extrabold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Squares() {
  return (
    <Section id="degrades" title="Accueil : les carrés en dégradé violet → bleu">
      {VARIANTS.map((v) => (
        <article
          key={v.id}
          aria-labelledby={`degrade-${v.id}`}
          className="space-y-3 [border-radius:30px_24px_28px_26px] border bg-card p-4"
        >
          <h3 id={`degrade-${v.id}`} className="font-heading text-lg font-bold">
            {v.id}. {v.name}
          </h3>
          <p className="text-sm text-revio-text-readable">{v.hint}</p>
          <ul
            tabIndex={0}
            className="flex gap-3 overflow-x-auto rounded-2xl pb-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            aria-label={`Carrés, variante ${v.id}`}
          >
            {SQUARES.map(({ Icon, title, value, hint }, i) => {
              const look = v.square(i, SQUARES.length);
              return (
                <li
                  key={title}
                  className={cn(
                    "flex size-40 shrink-0 flex-col justify-between gap-1 p-4 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                    RADII[i % RADII.length],
                    look.className,
                  )}
                  style={look.style}
                >
                  <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide uppercase">
                    <Icon className="size-4 shrink-0" aria-hidden />
                    {title}
                  </span>
                  <span className="font-heading text-3xl leading-none font-extrabold tabular-nums">
                    {value}
                  </span>
                  <span className="text-[11px] leading-tight opacity-90">{hint}</span>
                </li>
              );
            })}
          </ul>
        </article>
      ))}
    </Section>
  );
}

const CHIPS = [
  { label: "Spécialité", tint: "#7b2ff7" },
  { label: "Tronc commun", tint: "#2563eb" },
  { label: "Option", tint: "#c0157a" },
  { label: "Maths", tint: "#15803d" },
  { label: "Langues", tint: "#b45309" },
];

const CHIP_RADII = [
  "[border-radius:16px_11px_15px_12px/12px_15px_11px_16px]",
  "[border-radius:12px_16px_11px_15px/15px_12px_16px_11px]",
  "[border-radius:15px_12px_16px_11px/11px_16px_12px_15px]",
] as const;

/** Three organic chip designs; the chips can be picked (aria-pressed) to show the selected state too. */
function Chips() {
  const [picked, setPicked] = useState<string>("Spécialité");
  const designs: {
    id: string;
    name: string;
    hint: string;
    chip: (c: (typeof CHIPS)[number], on: boolean, i: number) => ReactNode;
  }[] = [
    {
      id: "1",
      name: "Galet",
      hint: "Coins irréguliers, fond teinté doux, la couleur pleine quand elle est choisie. Discret et lisible.",
      chip: (c, on, i) => (
        <span
          className={cn(
            "inline-flex min-h-11 items-center px-4 text-sm font-semibold transition-[background-color,color,transform] duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0",
            CHIP_RADII[i % CHIP_RADII.length],
          )}
          style={
            on
              ? { background: c.tint, color: "#fff" }
              : {
                  background: `color-mix(in oklab, ${c.tint} 12%, var(--card))`,
                  color: `color-mix(in oklab, ${c.tint} 62%, var(--foreground))`,
                }
          }
        >
          {c.label}
        </span>
      ),
    },
    {
      id: "2",
      name: "Goutte",
      hint: "Une petite goutte de couleur devant le nom, fond blanc et liseré lavande ; la goutte grossit quand on choisit.",
      chip: (c, on, i) => (
        <span
          className={cn(
            "inline-flex min-h-11 items-center gap-2 border-[1.5px] bg-card px-3.5 text-sm font-semibold text-foreground transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none",
            on ? "shadow-[0_6px_16px_rgba(123,47,247,0.18)]" : "border-revio-lilac-line",
            CHIP_RADII[i % CHIP_RADII.length],
          )}
          style={on ? { borderColor: c.tint } : undefined}
        >
          <span
            aria-hidden
            className={cn(
              "[border-radius:60%_40%_55%_45%/45%_60%_40%_55%] transition-[width,height] duration-200 motion-reduce:transition-none",
              on ? "size-3.5" : "size-2.5",
            )}
            style={{ background: c.tint }}
          />
          {c.label}
        </span>
      ),
    },
    {
      id: "3",
      name: "Feuille",
      hint: "Forme de feuille (deux coins arrondis, deux pointus), liseré en dégradé ; elle penche un peu au survol.",
      chip: (c, on) => (
        <span
          className="inline-flex min-h-11 items-center [border-radius:18px_4px_18px_4px] border-2 border-transparent px-4 text-sm font-semibold transition-transform duration-200 group-hover:-rotate-2 motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
          style={{
            background: on
              ? `linear-gradient(135deg, ${c.tint}, #2563eb) border-box`
              : `linear-gradient(var(--card), var(--card)) padding-box, linear-gradient(135deg, ${c.tint}, #2563eb) border-box`,
            color: on ? "#fff" : `color-mix(in oklab, ${c.tint} 62%, var(--foreground))`,
          }}
        >
          {c.label}
        </span>
      ),
    },
  ];
  return (
    <Section id="pastilles" title="Pastilles de catégories : trois formes organiques">
      {designs.map((d) => (
        <article
          key={d.id}
          aria-labelledby={`pastille-${d.id}`}
          className="space-y-3 [border-radius:30px_24px_28px_26px] border bg-card p-4"
        >
          <h3 id={`pastille-${d.id}`} className="font-heading text-lg font-bold">
            {d.id}. {d.name}
          </h3>
          <p className="text-sm text-revio-text-readable">{d.hint}</p>
          <div role="group" aria-label={`Pastilles, variante ${d.id}`} className="flex flex-wrap gap-2">
            {CHIPS.map((c, i) => (
              <button
                key={c.label}
                type="button"
                aria-pressed={picked === c.label}
                onClick={() => setPicked(c.label)}
                className="group rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {d.chip(c, picked === c.label, i)}
              </button>
            ))}
          </div>
        </article>
      ))}
      <p className="text-xs text-revio-text-readable">
        <BookOpen className="mr-1 inline size-3.5" aria-hidden />
        Le texte des pastilles mêle leur couleur à celle du texte de la page : lisible en clair comme en
        sombre (4,5:1 au moins).
      </p>
    </Section>
  );
}

export function Proposals() {
  return (
    <div className="space-y-12">
      <Squares />
      <Chips />
    </div>
  );
}
