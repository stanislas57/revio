import Link from "next/link";
import { Clock, GitBranch, SlidersHorizontal } from "lucide-react";
import { CelebrateOnMount } from "@/components/revio/celebrate-on-mount";
import { cn } from "@/lib/utils";
import type { Dashboard } from "../domain/dashboard";
import type { ExamReadiness } from "../domain/exam-readiness";
import { formatShortDate } from "../domain/dates";
import { formatAverage, formatAverage1, formatDelta1, formatHours, formatMinutes } from "../domain/format";
import { nextMention, type Trend } from "../domain/overview";
import { Readiness } from "./readiness";
import { Sparkline } from "./sparkline";

const monthName = new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" });

function countdown(days: number): string {
  if (days === 0) return "Aujourd'hui";
  if (days === 1) return "Demain";
  return `Dans ${days} jours`;
}

/**
 * The overall average, the design's first card: Deep Violet, the trend line, the move since the start of the month
 * and the distance to the next mention (bac landmarks, a convention). Only what the grades hold.
 */
export function AverageCard({ dashboard, trend }: { dashboard: Dashboard; trend: Trend }) {
  const { overall, target, gap, gradeCount } = dashboard;
  const mention = nextMention(overall);
  return (
    <div
      role="group"
      aria-label="Moyenne générale"
      className="relative flex items-center gap-4 overflow-hidden [border-radius:40px_30px_36px_44px/34px_42px_30px_38px] bg-revio-deep px-[22px] py-5 text-white"
    >
      <span aria-hidden className="absolute -right-6 -bottom-10 size-28 rounded-full bg-white/8" />
      <div className="relative flex min-w-0 grow flex-col gap-1">
        <span className="text-xs tracking-[0.06em] text-revio-deep-text uppercase">Moyenne générale</span>
        <span className="font-heading text-[50px] leading-none font-bold tabular-nums">
          {overall === null ? "—" : formatAverage1(overall)}
          <span className="text-lg font-medium text-revio-deep-text"> /20</span>
        </span>
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-revio-deep-text">
          {trend.delta !== null && (
            <>
              <span className="rounded-full bg-revio-lime px-2 py-0.5 font-bold text-revio-midnight">
                {formatDelta1(trend.delta)}
              </span>
              <span>depuis le 1er {monthName.format(new Date(`${trend.since}T00:00:00Z`))}</span>
            </>
          )}
          {mention && (
            <span>
              {trend.delta !== null && "· "}Mention {mention.label} à {formatAverage1(mention.missing)} pt
            </span>
          )}
          {gradeCount === 0 && <span>Ajoute une première note.</span>}
          {gradeCount > 0 && trend.delta === null && !mention && (
            <span>{gradeCount} notes prises en compte</span>
          )}
        </span>
        {target !== null && gap !== null && gap >= 0 ? (
          // A reached goal is celebrated once per device and per target (D-78).
          <CelebrateOnMount kind="goal" onceKey={String(target)} remember="device" className="self-start">
            <span className="text-[13px] font-semibold text-white">
              Objectif {formatAverage1(target)} atteint
            </span>
          </CelebrateOnMount>
        ) : (
          target !== null && (
            <span className="text-[13px] text-revio-deep-text">
              {gap === null
                ? `Objectif ${formatAverage(target)}`
                : `Objectif ${formatAverage1(target)} : il manque ${formatAverage1(-gap)} pt`}
            </span>
          )
        )}
        <Link
          href="#target"
          className="mt-0.5 min-h-6 self-start rounded text-xs font-semibold text-white underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-white/70"
        >
          Modifier mon objectif
        </Link>
      </div>
      <Sparkline points={trend.points} />
    </div>
  );
}

/** The next exam: the violet-to-magenta gradient, the countdown, the title and the date. */
export function NextExamCard({
  dashboard,
  readiness,
}: {
  dashboard: Dashboard;
  readiness: ReadonlyMap<string, ExamReadiness>;
}) {
  const next = dashboard.upcomingExams[0];
  if (!next) {
    return (
      <div
        role="group"
        aria-label="Prochain examen"
        className="flex flex-col gap-1.5 [border-radius:34px_40px_30px_36px/38px_30px_40px_32px] border bg-card px-[22px] py-5"
      >
        <span className="text-[13px] font-semibold text-revio-text-readable">Prochain examen</span>
        <strong className="font-heading text-2xl leading-tight font-bold">Aucun à venir</strong>
        <span className="text-sm text-revio-text-readable">Ajoute-en un dans « Examens à venir ».</span>
      </div>
    );
  }
  return (
    <Link
      href="/notes/examens"
      role="group"
      aria-label="Prochain examen"
      className="flex flex-col gap-1.5 [border-radius:34px_40px_30px_36px/38px_30px_40px_32px] bg-[image:var(--revio-exam-gradient)] px-[22px] py-5 text-white outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="text-[13px] font-semibold">Prochain examen</span>
      <strong className="font-heading text-[30px] leading-none font-bold">{countdown(next.inDays)}</strong>
      <span className="text-sm">
        {next.title} · {formatShortDate(next.examOn)}
        {next.startTime ? ` · ${formatHours(next.startTime, next.endTime)}` : ""}
        {next.subjectName ? ` · ${next.subjectName}` : ""}
      </span>
      <Readiness value={readiness.get(next.id)} onDark className="mt-1" />
    </Link>
  );
}

/** The three ways on: the simulator, the saved scenarios and the time split (Deep Violet), with a real hint each. */
export function NotesLinks({
  scenarioCount,
  weeklyGoalMinutes,
  hasSubjects,
}: {
  scenarioCount: number;
  weeklyGoalMinutes: number;
  hasSubjects: boolean;
}) {
  const links = [
    {
      href: "/notes/simulateur",
      Icon: SlidersHorizontal,
      title: "Simulateur",
      hint: "Et si j'avais… ?",
      deep: false,
      radius: "[border-radius:22px_16px_20px_18px]",
    },
    {
      href: "/notes/scenarios",
      Icon: GitBranch,
      title: "Scénarios",
      hint:
        scenarioCount === 0
          ? "Aucun enregistré"
          : `${scenarioCount} enregistré${scenarioCount > 1 ? "s" : ""}`,
      deep: false,
      radius: "[border-radius:16px_22px_18px_20px]",
    },
    {
      href: "/notes/temps",
      Icon: Clock,
      title: "Répartir mon temps",
      hint: `${formatMinutes(weeklyGoalMinutes)} par semaine`,
      deep: true,
      radius: "[border-radius:20px_18px_22px_16px]",
    },
  ];
  return (
    <div
      role="group"
      aria-label="Aller plus loin"
      className="flex flex-col gap-2 [border-radius:30px_38px_32px_36px/36px_30px_38px_32px] bg-brand-soft p-3.5"
    >
      {links.map(({ href, Icon, title, hint, deep, radius }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex h-11 items-center gap-2.5 px-3.5 text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            radius,
            deep ? "bg-revio-deep text-white" : "bg-card text-foreground",
          )}
        >
          <Icon className="size-[18px] shrink-0" aria-hidden />
          {title}
          <span
            className={cn(
              "ml-auto text-xs font-medium",
              deep ? "text-revio-deep-text" : "text-revio-text-readable",
            )}
          >
            {hint}
          </span>
        </Link>
      ))}
      {!hasSubjects && (
        <p className="px-1 text-xs text-revio-text-readable">
          Le simulateur et la répartition du temps demandent au moins une matière.
        </p>
      )}
    </div>
  );
}
