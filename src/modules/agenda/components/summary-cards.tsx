import Link from "next/link";
import { daysBetween, formatDayMonth, formatLongDate } from "../domain/dates";
import { countdownLabel, formatDuration, percentOf, type FreeSlot } from "../domain/timetable";
import { formatHours } from "@/modules/academic/domain/format";
import type { ExamItem } from "../domain/types";
import { PlanSlots } from "./slot-button";
import { BuddyCardMock, SlotXpChipMock } from "./soon";

const shortDay = new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "UTC" });
const slotLabel = (s: FreeSlot) => {
  const day = shortDay.format(new Date(`${s.date}T00:00:00Z`));
  return `${day.charAt(0).toUpperCase()}${day.slice(1)} ${s.startTime}`;
};

/** The ring of the week: the share of the goal, in the violet-to-magenta of the design. */
function Ring({ percent }: { percent: number }) {
  const r = 29;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-[72px] shrink-0">
      <svg viewBox="0 0 72 72" aria-hidden="true" className="size-full -rotate-90">
        <defs>
          <linearGradient id="week-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7B2FF7" />
            <stop offset="1" stopColor="#E11D8F" />
          </linearGradient>
        </defs>
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--revio-band)" strokeWidth="8" />
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke="url(#week-ring)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${(c * percent) / 100} ${c}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-heading text-base font-bold">
        {percent}
        <span className="sr-only"> pour cent de l&apos;objectif</span>
        <span aria-hidden>%</span>
      </span>
    </div>
  );
}

/**
 * The three cards above the week, as in the design: the next test (violet-to-magenta), the revision of the week
 * with its ring, and the free slots Revio found. All of it comes from what the agenda and the sessions hold.
 */
export function SummaryCards({
  nextExam,
  today,
  week,
  slots,
}: {
  nextExam: ExamItem | null;
  today: string;
  /** Revision of the week: `done` minutes (null when the statistics do not cover this week), planned, and the goal. */
  week: { done: number | null; planned: number; goal: number };
  slots: FreeSlot[];
}) {
  const shown = week.done ?? week.planned;
  const left = Math.max(0, week.goal - shown);
  return (
    <section
      aria-label="Résumé de la semaine"
      className="grid [grid-template-columns:repeat(auto-fit,minmax(230px,1fr))] gap-4"
    >
      <div
        role="group"
        aria-label="Prochain contrôle"
        className="relative flex flex-col gap-1.5 overflow-hidden [border-radius:38px_26px_34px_42px/30px_40px_28px_36px] bg-[image:var(--revio-exam-gradient)] px-[22px] py-5 text-white"
      >
        <span aria-hidden className="absolute -top-8 -right-8 size-28 rounded-full bg-white/15" />
        <span className="relative text-[13px] font-semibold">Prochain contrôle</span>
        {nextExam ? (
          <>
            <strong className="relative font-heading text-[30px] leading-none font-bold">
              {countdownLabel(daysBetween(today, nextExam.examOn))}
            </strong>
            <span className="relative text-sm">
              {nextExam.title} · {formatDayMonth(nextExam.examOn)}
              {nextExam.startTime ? ` · ${formatHours(nextExam.startTime, nextExam.endTime)}` : ""}
            </span>
            <span className="sr-only">{formatLongDate(nextExam.examOn)}</span>
          </>
        ) : (
          <strong className="relative font-heading text-[24px] leading-tight font-bold">Aucun à venir</strong>
        )}
        <Link
          href="#ajouter"
          className="relative mt-1.5 inline-flex min-h-11 items-center self-start rounded-full bg-white px-3 text-xs font-bold text-revio-midnight outline-none focus-visible:ring-[3px] focus-visible:ring-white/70"
        >
          {nextExam ? "Planifier une révision" : "Ajouter un contrôle"}
        </Link>
      </div>

      <div
        role="group"
        aria-label={week.done === null ? "Révision prévue cette semaine" : "Révisé cette semaine"}
        className="flex items-center gap-4 [border-radius:30px_40px_28px_36px/38px_28px_36px_30px] border bg-card px-5 py-[18px]"
      >
        <Ring percent={percentOf(shown, week.goal)} />
        <div className="flex flex-col gap-0.5">
          <span className="text-[13px] text-revio-text-secondary">
            {week.done === null ? "Révision prévue cette semaine" : "Révisé cette semaine"}
          </span>
          <strong className="font-heading text-2xl font-bold tabular-nums">{formatDuration(shown)}</strong>
          <span className="text-[13px] text-revio-text-secondary">
            Objectif {formatDuration(week.goal)}
            {left > 0 ? ` · encore ${formatDuration(left)}` : " · atteint"}
          </span>
        </div>
      </div>

      <div
        role="group"
        aria-label="Créneaux libres"
        className="flex flex-col gap-2 [border-radius:42px_28px_36px_30px/30px_36px_28px_42px] bg-brand-soft px-5 py-[18px]"
      >
        <span className="text-[13px] text-revio-text-readable">Revio a trouvé</span>
        {slots.length === 0 ? (
          <>
            <strong className="font-heading text-xl leading-tight font-bold">Aucun créneau libre</strong>
            <span className="text-[13px] text-revio-text-readable">
              Rien d&apos;un quart d&apos;heure à ajouter cette semaine.
            </span>
          </>
        ) : (
          <>
            <strong className="font-heading text-xl leading-tight font-bold">
              {slots.length} créneau{slots.length > 1 ? "x" : ""} libre{slots.length > 1 ? "s" : ""}
            </strong>
            <span className="text-[13px] text-revio-text-readable">{slots.map(slotLabel).join(" · ")}</span>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <SlotXpChipMock />
              <PlanSlots
                slots={slots}
                label={`Tout planifier : ${slots.length} révision${slots.length > 1 ? "s" : ""} de 45 minutes`}
                className="inline-flex min-h-11 items-center rounded-full px-1 text-[13px] font-semibold text-brand-text underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                Tout planifier
              </PlanSlots>
            </div>
          </>
        )}
      </div>
      <BuddyCardMock />
    </section>
  );
}
