import { MockBadge, SoonBadge } from "@/components/states/not-implemented";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Elements of the Notes design that have no data or server yet: shown as in the design, each marked « Bientôt » or
 * « Données d'exemple », every control off. Nothing here reads or writes anything. The backend is described in
 * docs/SOON-BACKEND.md.
 */

const RHYTHMS = [
  {
    name: "Prudent",
    sub: "Notes actuelles maintenues · 3 h de révision par semaine",
    v: "13,6",
    m: "Assez bien",
    look: "bg-brand-soft",
    dot: "bg-[#c9b0f8]",
    text: "",
  },
  {
    name: "Réaliste",
    sub: "Maths 16 au DS, philo 12 · 7 h par semaine",
    v: "14,1",
    m: "Bien",
    look: "bg-revio-deep text-white",
    dot: "bg-white",
    text: "text-revio-deep-text",
  },
  {
    name: "Ambitieux",
    sub: "+2 pts en philo et en physique · 10 h par semaine",
    v: "15,0",
    m: "Bien · TB à 1 pt",
    look: "bg-[#fde4f2] text-revio-midnight",
    dot: "bg-revio-social-text",
    text: "text-revio-midnight",
  },
] as const;

/** The three revision rhythms of the design, with a forecast of the year's average (sample, off). */
export function RhythmsMock() {
  return (
    <section
      aria-label="Trois rythmes de révision (exemple, pas encore disponible)"
      className="flex flex-col gap-2.5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-heading text-base font-bold">Ta moyenne en fin d&apos;année selon 3 rythmes</h3>
        <MockBadge />
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        {RHYTHMS.map((r, i) => (
          <li
            key={r.name}
            className={cn(
              "flex flex-col gap-1.5 [border-radius:26px_22px_28px_24px/22px_28px_22px_26px] p-4 text-left",
              r.look,
            )}
          >
            <span className="flex items-center gap-2">
              <span aria-hidden className={cn("size-3 rounded-full", r.dot)} />
              <strong className="font-heading text-base font-bold">{r.name}</strong>
            </span>
            <strong className="font-heading text-[28px] leading-none font-bold tabular-nums">{r.v}</strong>
            <span className={cn("text-xs", r.text || "text-revio-text-readable")}>{r.m}</span>
            <span className={cn("text-xs", r.text || "text-revio-text-readable")}>{r.sub}</span>
            <span className="sr-only">Rythme {i + 1} sur 3, exemple</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          type="button"
          disabled
          aria-label="Appliquer le scénario réaliste (bientôt)"
          className="pointer-events-none min-h-12 [border-radius:18px_26px_20px_24px] px-6"
        >
          Appliquer le scénario réaliste
        </Button>
        <SoonBadge />
      </div>
      <p className="text-xs text-revio-text-readable">
        Revio ne sait pas encore combien de points une heure de travail fait gagner : ces chiffres sont des
        exemples, pas une prévision.
      </p>
    </section>
  );
}

/** « Dérivées : 3 erreurs au dernier quiz » under the first priority: it needs quizzes, which do not exist yet. */
export function QuizHintMock() {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-[11px]">
      <span className="rounded-full bg-brand-soft px-2 py-0.5 font-semibold text-foreground">
        Dérivées : 3 erreurs au dernier quiz
      </span>
      <SoonBadge />
    </span>
  );
}
