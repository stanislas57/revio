import { Smartphone } from "lucide-react";
import { MockBadge, SoonBadge } from "@/components/states/not-implemented";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Elements of the Notes design that have no data or server yet: shown as in the design, each marked « Bientôt » or
 * « Données d'exemple », every control off. Nothing here reads or writes anything. The backend is described in
 * docs/SOON-BACKEND.md.
 */

/** « Trimestre 1 / Année »: the period of the average (off; the average always covers every grade for now). */
export function PeriodToggleMock() {
  return (
    <div className="flex items-center gap-2">
      <div
        role="group"
        aria-label="Période (bientôt)"
        className="flex [border-radius:26px_20px_24px_22px] bg-brand-soft p-1"
      >
        <button
          type="button"
          disabled
          aria-pressed={false}
          className="min-h-11 [border-radius:22px_16px_20px_18px/18px_22px_16px_20px] px-4 text-sm font-semibold text-revio-text-readable"
        >
          Trimestre 1
        </button>
        <button
          type="button"
          disabled
          aria-pressed
          className="min-h-11 rounded-full bg-revio-deep px-4 text-sm font-semibold text-white"
        >
          Année
        </button>
      </div>
      <SoonBadge />
    </div>
  );
}

/** « Prêt à 70 % » under an exam: Revio does not measure how ready someone is yet. */
export function ReadinessMock({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 text-xs", className)}>
      <span aria-hidden className={cn("h-1.5 grow rounded-full", onDark ? "bg-white/25" : "bg-revio-band")} />
      <span>Prêt à —</span>
      <SoonBadge />
    </span>
  );
}

/** « Envoyer depuis mon téléphone » next to the file choice. */
export function PhoneUploadMock() {
  return (
    <span className="inline-flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        disabled
        aria-label="Envoyer depuis mon téléphone (bientôt)"
        className="pointer-events-none min-h-11 [border-radius:22px_16px_20px_18px] bg-card"
      >
        <Smartphone aria-hidden /> Envoyer depuis mon téléphone
      </Button>
      <SoonBadge />
    </span>
  );
}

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
      <ul className="flex flex-col gap-2.5">
        {RHYTHMS.map((r, i) => (
          <li
            key={r.name}
            className={cn(
              "flex items-center gap-3 [border-radius:26px_22px_28px_24px/22px_28px_22px_26px] px-4 py-3 text-left",
              r.look,
            )}
          >
            <span aria-hidden className={cn("size-3.5 shrink-0 rounded-full", r.dot)} />
            <div className="min-w-0 grow">
              <strong className="block font-heading text-base font-bold">{r.name}</strong>
              <span className={cn("block text-xs", r.text || "text-revio-text-readable")}>{r.sub}</span>
            </div>
            <div className="shrink-0 text-right">
              <strong className="block font-heading text-[22px] leading-none font-bold tabular-nums">
                {r.v}
              </strong>
              <span className={cn("text-xs", r.text || "text-revio-text-readable")}>{r.m}</span>
            </div>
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
