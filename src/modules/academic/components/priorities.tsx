import Link from "next/link";
import { cn } from "@/lib/utils";
import { blobRadius, cardRadius } from "@/components/revio/organic-radius";
import type { Dashboard } from "../domain/dashboard";
import { formatAverage1, formatCoefficient } from "../domain/format";
import type { Subject } from "../domain/types";
import { weightedAverage } from "../domain/weighted-average";
import { QuizHintMock } from "./soon";

/** The look of the n-th priority: the gradient for the first, a magenta ring for the second, then lilac and outlined. */
const RANKS = [
  {
    card: "bg-[image:var(--revio-exam-gradient)] text-white",
    dot: "bg-white text-[#5b1bc4]",
    pill: "bg-white text-revio-midnight",
    sub: "text-white/90",
  },
  {
    card: "bg-card text-foreground shadow-[0_0_0_2px_var(--revio-social)]",
    dot: "bg-revio-social-soft text-revio-social-text",
    pill: "bg-brand-soft text-brand-text",
    sub: "text-revio-text-readable",
  },
  {
    card: "bg-revio-lilac text-foreground",
    dot: "bg-background text-brand-text",
    pill: "bg-background text-brand-text",
    sub: "text-revio-text-readable",
  },
  {
    card: "border-[1.5px] border-revio-lilac-line bg-card text-foreground",
    dot: "bg-brand-soft text-revio-text-readable",
    pill: "bg-brand-soft text-revio-text-readable",
    sub: "text-revio-text-readable",
  },
] as const;

function examLabel(days: number): string {
  return days === 0 ? "Examen aujourd'hui" : days === 1 ? "Examen demain" : `Examen J-${days}`;
}

/**
 * « À réviser en priorité »: the subjects under their goal, ranked by the score (gap × weight, boosted by a close
 * exam), each with its figures and a suggested time for today. No AI, nothing hidden: the rule is written below.
 */
export function Priorities({
  dashboard,
  subjects,
  minutes,
  dailyGoalMinutes,
  spread = false,
}: {
  dashboard: Dashboard;
  subjects: Subject[];
  /** Suggested minutes for today by subject id (the daily goal shared by priority). */
  minutes: Map<string, number>;
  dailyGoalMinutes: number;
  /** On a computer (D-49): big cards side by side under the subjects, instead of a narrow column. */
  spread?: boolean;
}) {
  const byId = new Map(subjects.map((s) => [s.id, s]));
  const nextExam = new Map<string, number>();
  for (const e of dashboard.upcomingExams)
    if (e.subjectId && !nextExam.has(e.subjectId)) nextExam.set(e.subjectId, e.inDays);
  const top = dashboard.priorities.filter((p) => p.needsAttention).slice(0, 4);
  return (
    <section
      aria-labelledby="priorites"
      className={cn("flex min-w-0 flex-col", spread ? "gap-5" : "gap-2.5")}
    >
      <div className="flex flex-col gap-0.5">
        <h2
          id="priorites"
          className={cn(
            "font-heading font-bold",
            spread ? "text-3xl font-extrabold tracking-[-0.02em]" : "text-[22px]",
          )}
        >
          À réviser en priorité
        </h2>
        <p className="text-[13px] text-revio-text-readable">
          Selon ta note, le coefficient et la date d&apos;examen. Temps suggéré pour aujourd&apos;hui : ton
          objectif de {dailyGoalMinutes} min réparti entre elles.
        </p>
      </div>
      {top.length === 0 ? (
        <p className="[border-radius:28px_22px_30px_24px/24px_30px_22px_28px] border border-dashed p-5 text-sm text-revio-text-readable">
          {dashboard.activeSubjects.length === 0
            ? "Ajoute des matières pour voir tes priorités."
            : "Aucune matière sous l'objectif : bravo."}
        </p>
      ) : (
        <ol className={cn(spread ? "grid gap-5 lg:grid-cols-2 xl:grid-cols-4" : "flex flex-col gap-2.5")}>
          {top.map((p, i) => {
            const s = byId.get(p.id);
            const r = RANKS[i]!;
            const avg = s ? weightedAverage(s.grades) : null;
            const days = nextExam.get(p.id);
            const sub = [
              days !== undefined ? examLabel(days) : null,
              avg !== null ? formatAverage1(avg) : "pas de note",
              s ? `coef. ${formatCoefficient(s.coefficient)}` : null,
            ]
              .filter(Boolean)
              .join(" · ");
            const mins = minutes.get(p.id) ?? 0;
            return (
              <li key={p.id}>
                <Link
                  href={`/notes/matieres/${p.id}`}
                  style={cardRadius(i + 1)}
                  className={cn(
                    "text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    spread
                      ? "flex min-h-[190px] flex-col items-start justify-between gap-5 p-6"
                      : "flex items-center gap-3 px-4 py-3.5",
                    r.card,
                  )}
                >
                  <span
                    aria-hidden
                    style={blobRadius(i)}
                    className={cn(
                      "grid shrink-0 place-items-center font-heading font-bold",
                      spread ? "size-14 text-2xl" : "size-[42px] text-[19px]",
                      r.dot,
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="flex min-w-0 grow flex-col">
                    <strong
                      className={cn(
                        "font-heading font-bold",
                        spread ? "text-2xl leading-tight" : i === 0 ? "text-[17px]" : "text-base",
                      )}
                    >
                      <span className="sr-only">Priorité {i + 1} : </span>
                      {p.name}
                    </strong>
                    <span className={cn(spread ? "mt-1 text-sm" : "text-xs", r.sub)}>{sub}</span>
                  </span>
                  {mins > 0 && (
                    <span
                      className={cn(
                        "shrink-0 rounded-full font-bold",
                        spread ? "px-3.5 py-1.5 text-sm" : "px-[9px] py-1 text-xs",
                        r.pill,
                      )}
                    >
                      {mins} min
                    </span>
                  )}
                </Link>
                {i === 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {mins > 0 && (
                      <Link
                        href="/focus"
                        className="inline-flex min-h-11 items-center rounded-full bg-revio-deep px-4 text-sm font-semibold text-white outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        Réviser {mins} min ce soir
                      </Link>
                    )}
                    <span className="text-revio-text-readable">
                      <QuizHintMock />
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/** The averages are Revio's convention, never a school's official rule. */
export function ConventionNote() {
  return (
    <p className="text-center text-xs text-revio-text-readable">
      Moyennes calculées selon la convention Revio (moyenne pondérée sur 20). Ce n&apos;est pas la règle
      officielle de ton établissement. Tes notes restent privées.
    </p>
  );
}
