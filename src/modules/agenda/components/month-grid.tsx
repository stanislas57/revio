import Link from "next/link";
import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import { eachDay, formatMonth, formatWeekdayShort } from "../domain/dates";
import type { AgendaItem } from "../domain/types";
import { blobRadius } from "./organic";

type Props = {
  from: string;
  to: string;
  /** Month shown (YYYY-MM), to dim the days of adjacent months. */
  month: string;
  today: string;
  byDay: Map<string, AgendaItem[]>;
  /** Days on which the person studied (a lilac band joins the consecutive ones). Only real study time. */
  seriesDays: Set<string>;
};

/** « 17 jours de série · record 23 »: the real streak of Révision, written, never only a colour. */
export function StreakChip({ current, record }: { current: number; record: number }) {
  if (current <= 0) return null;
  return (
    <p className="inline-flex items-center gap-2.5 [border-radius:26px_18px_24px_16px/20px_26px_18px_24px] bg-revio-blush py-1.5 pr-4 pl-1.5 text-sm font-semibold">
      <span
        aria-hidden
        className="grid size-8 place-items-center [border-radius:58%_42%_50%_50%/46%_56%_44%_54%] bg-revio-social-text text-white"
      >
        <Flame className="size-4" />
      </span>
      <span>
        {current} jour{current > 1 ? "s" : ""} de série
        <span className="text-revio-text-readable"> · record {Math.max(record, current)}</span>
      </span>
    </p>
  );
}

/**
 * Month overview as in the design: a blob per day (Deep Violet with a magenta dot for today, the test gradient for a
 * test), a lilac band behind the days of a study streak, a violet dot under a day with a revision planned, and the
 * days of the adjacent months dimmed. A day links to its day view.
 */
export function MonthGrid({ from, to, month, today, byDay, seriesDays }: Props) {
  const days = eachDay(from, to);
  return (
    <div
      role="group"
      aria-label="Mois"
      className="[border-radius:44px_34px_48px_38px/38px_46px_34px_44px] border bg-card px-3 py-4 shadow-[0_18px_44px_rgba(123,47,247,0.07)] sm:px-5"
    >
      <div className="grid grid-cols-7 pb-2 text-center text-[11px] font-semibold tracking-[0.06em] text-revio-text-secondary uppercase">
        {days.slice(0, 7).map((d) => (
          <div key={d}>{formatWeekdayShort(d).replace(".", "").slice(0, 3)}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1.5">
        {days.map((d, i) => {
          const items = byDay.get(d) ?? [];
          const inMonth = d.startsWith(month);
          const exam = items.some((x) => x.kind === "exam");
          const planned = items.some((x) => x.kind === "study");
          const isToday = d === today;
          const col = i % 7;
          const inSeries = seriesDays.has(d);
          const joinsLeft = inSeries && col > 0 && seriesDays.has(days[i - 1]!);
          const joinsRight = inSeries && col < 6 && seriesDays.has(days[i + 1]!);
          return (
            <Link
              key={d}
              href={`?vue=jour&date=${d}`}
              aria-current={isToday ? "date" : undefined}
              className="relative grid h-11 place-items-center [border-radius:18px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {inSeries && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-y-0.5 bg-revio-band",
                    joinsLeft ? "left-0 rounded-l-none" : "left-1 rounded-l-[20px]",
                    joinsRight ? "right-0 rounded-r-none" : "right-1 rounded-r-[20px]",
                  )}
                />
              )}
              <span
                style={blobRadius(i)}
                className={cn(
                  "relative grid size-10 place-items-center text-sm font-bold tabular-nums",
                  isToday && "bg-revio-deep text-white",
                  !isToday && exam && "bg-[image:var(--revio-exam-gradient)] text-white",
                  !isToday && !exam && !inMonth && "font-medium text-revio-text-secondary",
                )}
              >
                {Number(d.slice(8))}
                {isToday && (
                  <span
                    aria-hidden
                    className="absolute top-0.5 right-0.5 size-2.5 rounded-full border-2 border-background bg-revio-social"
                  />
                )}
                {planned && !isToday && !exam && (
                  <span aria-hidden className="absolute bottom-1 size-[5px] rounded-full bg-primary" />
                )}
              </span>
              <span className="sr-only">
                {` ${formatMonth(d)}${isToday ? ", aujourd'hui" : ""}${inSeries ? ", jour de série" : ""}${exam ? ", contrôle" : ""}, ${items.length} élément${items.length > 1 ? "s" : ""}`}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
