import type { CSSProperties } from "react";
import { GradeSimulator } from "./pillar-demos";
import { AveragesNote, PillarStatusBadge, pillar } from "./pillars-content";
import { MockChip, Tilt } from "./motion";
import { Reveal } from "./reveal";

// Only what the app's notes screens do today: one next grade at a time, no compensation rule.
const STEPS = [
  {
    title: "Saisis tes notes",
    text: "Tes matières, tes coefficients et tes notes. Elles restent privées : tes amis ne les voient jamais.",
    emoji: "✍️",
    look: "bg-[#edf6f2] text-[#0b4c46] dark:bg-[#0b3b35] dark:text-[#a9dcc9]",
  },
  {
    title: "Vois ta moyenne",
    text: "Ta moyenne générale et celle de chaque matière, pondérées par les coefficients.",
    emoji: "📊",
    look: "bg-white text-[#0b4c46] ring-1 ring-inset ring-[#cde9df] dark:bg-white/5 dark:text-[#a9dcc9] dark:ring-white/10",
  },
  {
    title: "Vise la bonne note",
    text: "Choisis un objectif et ta prochaine évaluation : Revio calcule la note minimale, ou te dit qu'une seule note ne suffit pas.",
    emoji: "🎯",
    look: "bg-[#edf6f2] text-[#0b4c46] dark:bg-[#0b3b35] dark:text-[#a9dcc9]",
  },
];

/** The first use of the app, before everything else: the average, then the grade to aim for (D-106 colours). */
export function NotesFocus() {
  const notes = pillar("notes");
  return (
    <section id="notes" aria-labelledby="notes-title" className="scroll-mt-20 py-16 sm:py-24">
      <Reveal className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <h2 id="notes-title" className="landing-display text-4xl sm:text-5xl">
            D&apos;abord, <em className="landing-gradient-text landing-shimmer not-italic">tes notes</em>
          </h2>
          <p className="text-revio-text-readable dark:text-[#bfe3d7]">
            C&apos;est à ça que Revio sert en premier : savoir où tu en es et quelle note aller chercher.
          </p>
        </div>
        <ol className="landing-stagger mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <Tilt className="h-full rounded-[28px]">
                <div
                  className={`landing-wiggle-hover relative h-full space-y-2 overflow-hidden rounded-[28px] p-6 text-center shadow-sm ${step.look}`}
                >
                  <span
                    aria-hidden
                    className="absolute -top-2 -right-1 font-heading text-7xl font-black opacity-15"
                  >
                    {i + 1}
                  </span>
                  <span
                    aria-hidden
                    className="landing-wiggle-target mx-auto grid size-14 place-items-center rounded-2xl bg-white/80 text-3xl shadow-sm dark:bg-black/25"
                  >
                    {step.emoji}
                  </span>
                  <h3 className="font-heading text-xl font-black">{step.title}</h3>
                  <p className="text-sm font-medium opacity-90">{step.text}</p>
                </div>
              </Tilt>
            </li>
          ))}
        </ol>
        <article
          aria-labelledby="notes-demo-title"
          className="relative mx-auto mt-6 max-w-3xl space-y-4 overflow-hidden rounded-[28px] bg-[linear-gradient(150deg,#137c58_0%,#0d6150_55%,#0b4c46_100%)] p-5 text-center text-white shadow-[0_30px_60px_-30px_rgb(19_124_88/0.9)] sm:p-6"
        >
          <span
            aria-hidden
            className="landing-float absolute top-4 right-5 text-3xl"
            style={{ "--d": "5s", "--r": "8deg" } as CSSProperties}
          >
            ✨
          </span>
          <header className="relative space-y-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex rounded-full bg-white dark:bg-[#0a3734]">
                <PillarStatusBadge status={notes.status} />
              </span>
              <MockChip />
            </div>
            <h3 id="notes-demo-title" className="font-heading text-2xl font-black">
              {notes.title}
            </h3>
            <p className="text-sm text-white/90">
              Autre exemple : et si j&apos;avais 14 en Droit ? Change la note, la moyenne suit.
            </p>
          </header>
          <div className="relative rounded-3xl bg-card p-4 text-foreground shadow-inner">
            <GradeSimulator />
          </div>
        </article>
        <AveragesNote />
      </Reveal>
    </section>
  );
}
