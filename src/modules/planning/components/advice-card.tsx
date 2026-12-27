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
import { subjectEmoji } from "@/modules/academic/domain/subject-look";

// On the violet card (D-96): each reason has its own colour, all readable on the gradient.
const KIND: Record<AdviceKind, { icon: LucideIcon; label: string; tone: string }> = {
  exam: { icon: CalendarClock, label: "Examen proche", tone: "bg-[#ffd6ec] text-[#7a0b4c]" },
  gap: { icon: TrendingUp, label: "Objectif à rattraper", tone: "bg-revio-lime text-revio-midnight" },
  discover: { icon: Sparkles, label: "Premier tour", tone: "bg-[#d9e8ff] text-[#173a8a]" },
  keep: { icon: ShieldCheck, label: "Garder le niveau", tone: "bg-white/85 text-revio-midnight" },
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
      className="relative space-y-4 overflow-hidden rounded-[32px] bg-[linear-gradient(160deg,#7b2ff7_0%,#5b1bc4_45%,#332a8f_100%)] p-5 text-white shadow-[0_20px_40px_-20px_rgba(51,42,143,0.8)] sm:p-6"
    >
      <span aria-hidden className="absolute -top-16 -right-12 size-48 rounded-full bg-revio-lime/15" />
      <div className="relative flex items-start gap-3">
        <span
          aria-hidden
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-revio-lime text-revio-midnight"
        >
          <Lightbulb className="size-6" />
        </span>
        <div className="space-y-1">
          <H id="advice-title" className="font-heading text-xl font-black">
            Conseils Revio pour 3 jours
          </H>
          <p className="text-sm text-[#e6e0ff]">
            Des suggestions Revio, calculées à partir de tes objectifs, de tes moyennes et de tes examens. Une
            convention Revio, pas une méthode officielle : tu restes libre.
          </p>
        </div>
      </div>

      {!hasSubjects ? (
        <div className="relative flex flex-col items-start gap-3 rounded-[22px] bg-white/15 p-4 text-sm">
          <p>Ajoute tes matières et ton objectif : Revio te proposera quoi réviser et combien de temps.</p>
          <Link
            href="/notes/ajouter"
            className="inline-flex min-h-11 items-center rounded-full bg-revio-lime px-4 font-bold text-revio-midnight outline-none focus-visible:ring-4 focus-visible:ring-white/60"
          >
            Ajouter une matière
          </Link>
        </div>
      ) : (
        <ol className="relative grid gap-3 md:grid-cols-3" aria-label="Les trois prochains jours">
          {days.map((day, d) => (
            <li
              key={day.date}
              data-advice-day={day.date}
              className={cn(
                "advice-day flex flex-col gap-3 bg-white/12 p-4 backdrop-blur-sm",
                DAY_RADII[d % DAY_RADII.length],
                d === 0 ? "bg-white/20 ring-2 ring-revio-lime" : "ring-1 ring-white/20",
              )}
              style={{ animationDelay: `${d * 90}ms` }}
            >
              <p className="flex flex-wrap items-baseline justify-between gap-x-2">
                <strong className="font-heading text-base font-bold">
                  {d === 0 && <span aria-hidden>⭐ </span>}
                  {day.label}
                </strong>
                <span className="text-xs text-[#e6e0ff] first-letter:uppercase">
                  {dayName.format(new Date(`${day.date}T00:00:00Z`))}
                </span>
              </p>
              {day.items.length === 0 ? (
                <p className="text-sm text-[#e6e0ff]">
                  <span aria-hidden>🌿 </span>Rien d&apos;urgent : tes objectifs sont atteints. Une séance
                  libre si tu en as envie.
                </p>
              ) : (
                <ul className="space-y-3">
                  {day.items.map((item) => {
                    const kind = KIND[item.kind];
                    const Icon = kind.icon;
                    return (
                      <li key={item.subjectId} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-heading font-bold [overflow-wrap:anywhere]">
                            <span aria-hidden>{subjectEmoji(item.subjectName)} </span>
                            {item.subjectName}
                          </span>
                          <span className="shrink-0 rounded-full bg-revio-lime px-2.5 py-0.5 text-xs font-black text-revio-midnight tabular-nums">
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
                        <p className="text-sm text-[#efeaff]">{item.reason}</p>
                        {d === 0 && (
                          <Link
                            href={`/focus?matiere=${encodeURIComponent(item.subjectId)}#nouvelle-seance`}
                            aria-label={`Lancer ${item.minutes} min : ${item.subjectName}`}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-revio-lime px-4 text-sm font-bold text-revio-midnight transition-transform outline-none hover:scale-105 focus-visible:ring-4 focus-visible:ring-white/60 motion-reduce:transition-none motion-reduce:hover:scale-100"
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
