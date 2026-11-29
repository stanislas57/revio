import { MockBadge } from "@/components/states/not-implemented";
import { GradeSimulator } from "./pillar-demos";
import { AveragesNote, PillarStatusBadge, pillar } from "./pillars-content";
import { Reveal } from "./reveal";

// Only what the app's notes screens do today: one next grade at a time, no compensation rule.
const STEPS = [
  {
    title: "Saisis tes notes",
    text: "Tes matières, tes coefficients et tes notes. Elles restent privées : tes amis ne les voient jamais.",
  },
  {
    title: "Vois ta moyenne",
    text: "Ta moyenne générale et celle de chaque matière, pondérées par les coefficients.",
  },
  {
    title: "Vise la bonne note",
    text: "Choisis un objectif et ta prochaine évaluation : Revio calcule la note minimale, ou te dit qu'une seule note ne suffit pas.",
  },
];

/** The first use of the app, before everything else: the average, then the grade to aim for. */
export function NotesFocus() {
  const notes = pillar("notes");
  return (
    <section id="notes" aria-labelledby="notes-title" className="scroll-mt-16 border-t py-16 sm:py-24">
      <Reveal className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <h2 id="notes-title" className="landing-display text-4xl sm:text-5xl">
            D&apos;abord, <em className="text-brand-text">tes notes</em>
          </h2>
          <p className="text-muted-foreground">
            C&apos;est à ça que Revio sert en premier : savoir où tu en es et quelle note aller chercher.
          </p>
        </div>

        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="space-y-2 rounded-2xl border bg-card p-5 text-center">
              <span
                aria-hidden
                className="mx-auto flex size-9 items-center justify-center rounded-full bg-brand font-extrabold text-brand-foreground"
              >
                {i + 1}
              </span>
              <h3 className="text-lg font-extrabold">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>

        <article
          aria-labelledby="notes-demo-title"
          className="mx-auto mt-4 max-w-3xl space-y-4 rounded-2xl border bg-card p-5 text-center shadow-sm"
        >
          <header className="space-y-2">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <PillarStatusBadge status={notes.status} />
              <MockBadge />
            </div>
            <h3 id="notes-demo-title" className="text-xl font-extrabold">
              {notes.title}
            </h3>
            <p className="text-sm text-muted-foreground">
              Autre exemple : et si j&apos;avais 14 en Droit ? Change la note, la moyenne suit.
            </p>
          </header>
          <GradeSimulator />
        </article>
        <AveragesNote />
      </Reveal>
    </section>
  );
}
