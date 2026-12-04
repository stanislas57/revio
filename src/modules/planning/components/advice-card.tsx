import Link from "next/link";
import {
  CalendarClock,
  Lightbulb,
  Play,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdviceKind, DayAdvice } from "../domain/advice";

const KIND: Record<AdviceKind, { icon: LucideIcon; label: string; tone: string }> = {
  exam: { icon: CalendarClock, label: "Examen proche", tone: "bg-revio-social-soft text-revio-social-text" },
  gap: { icon: TrendingUp, label: "Objectif à rattraper", tone: "bg-brand-soft text-brand-text" },
  discover: {
    icon: Sparkles,
    label: "Premier tour",
    tone: "border border-revio-lilac-line bg-card text-foreground",
  },
  keep: { icon: ShieldCheck, label: "Garder le niveau", tone: "bg-muted text-revio-text-readable" },
};

const dayName = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const DAY_RADII = [
  "[border-radius:26px_20px_28px_22px]",
  "[border-radius:20px_28px_22px_26px]",
  "[border-radius:28px_22px_24px_20px]",
];

/**
 * Revio advice for today, tomorrow and the day after (D-84): for each day one or two subjects, a suggested duration and
 * why, from the goals, the averages and the exams of Notes. Suggestions computed by a Revio convention, never an
 * official method; only today's advice has a « Lancer » link (Réviser with the subject chosen).
 */
export function AdviceCard({
  days,
  hasSubjects,
  headingLevel = 2,
}: {
  days: DayAdvice[];
  hasSubjects: boolean;
  headingLevel?: 2 | 3;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <section
      aria-labelledby="advice-title"
      className="space-y-4 [border-radius:30px_24px_32px_26px] border-[1.5px] border-revio-lilac-line bg-card p-4 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand-text"
        >
          <Lightbulb className="size-6" />
        </span>
        <div className="space-y-1">
          <H id="advice-title" className="font-heading text-lg font-bold">
            Conseils Revio pour 3 jours
          </H>
          <p className="text-sm text-revio-text-readable">
            Des suggestions Revio, calculées à partir de tes objectifs, de tes moyennes et de tes examens. Une
            convention Revio, pas une méthode officielle : tu restes libre.
          </p>
        </div>
      </div>

      {!hasSubjects ? (
        <div className="flex flex-col items-start gap-3 [border-radius:22px_18px_24px_20px] bg-brand-soft p-4 text-sm">
          <p>Ajoute tes matières et ton objectif : Revio te proposera quoi réviser et combien de temps.</p>
          <Link
            href="/notes/ajouter"
            className="min-h-11 content-center rounded font-semibold text-brand-text underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            Ajouter une matière
          </Link>
        </div>
      ) : (
        <ol className="grid gap-3 md:grid-cols-3" aria-label="Les trois prochains jours">
          {days.map((day, d) => (
            <li
              key={day.date}
              data-advice-day={day.date}
              className={cn(
                "advice-day flex flex-col gap-3 bg-background p-4",
                DAY_RADII[d % DAY_RADII.length],
                d === 0 && "ring-2 ring-primary/40",
              )}
              style={{ animationDelay: `${d * 90}ms` }}
            >
              <p className="flex flex-wrap items-baseline justify-between gap-x-2">
                <strong className="font-heading text-base font-bold">{day.label}</strong>
                <span className="text-xs text-revio-text-readable first-letter:uppercase">
                  {dayName.format(new Date(`${day.date}T00:00:00Z`))}
                </span>
              </p>
              {day.items.length === 0 ? (
                <p className="text-sm text-revio-text-readable">
                  Rien d&apos;urgent : tes objectifs sont atteints. Une séance libre si tu en as envie.
                </p>
              ) : (
                <ul className="space-y-3">
                  {day.items.map((item) => {
                    const kind = KIND[item.kind];
                    const Icon = kind.icon;
                    return (
                      <li key={item.subjectId} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold [overflow-wrap:anywhere]">{item.subjectName}</span>
                          <span className="shrink-0 rounded-full bg-revio-deep px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">
                            {item.minutes} min
                          </span>
                        </div>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                            kind.tone,
                          )}
                        >
                          <Icon className="size-3.5" aria-hidden />
                          {kind.label}
                        </span>
                        <p className="text-sm text-revio-text-readable">{item.reason}</p>
                        {d === 0 && (
                          <Link
                            href={`/focus?matiere=${encodeURIComponent(item.subjectId)}#nouvelle-seance`}
                            aria-label={`Lancer ${item.minutes} min : ${item.subjectName}`}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                          >
                            <Play className="size-4" aria-hidden /> Lancer
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
