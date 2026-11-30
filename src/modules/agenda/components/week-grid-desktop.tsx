import Link from "next/link";
import { Plus, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { addDays, eachDay, formatLongDate, formatMonth, formatWeekdayShort } from "../domain/dates";
import { displayTitle } from "../domain/display";
import { findConflicts } from "../domain/occurrences";
import {
  formatDuration,
  hourBounds,
  layoutBlocks,
  summarize,
  toMinutes,
  toTime,
  type FreeSlot,
} from "../domain/timetable";
import { KIND_LABELS, type AgendaItem } from "../domain/types";
import { cardClass, colorOf, subTextClass, tintOf } from "./kind-style";
import { blobRadius, cardRadius } from "./organic";
import { PlanSlots } from "./slot-button";

/** One minute is one pixel: an hour is 60 px, as in the design. */
const MINUTE_PX = 1;
/**
 * On a phone the whole week stays on the screen (no sideways scrolling): a slim hour column and seven equal columns, with
 * small text; the details of a card (hours, place) come with its day, one tap away. From 640 px the roomy grid of the design.
 */
const COLUMNS =
  "grid grid-cols-[26px_repeat(7,minmax(0,1fr))] gap-px sm:grid-cols-[52px_repeat(7,minmax(0,1fr))] sm:gap-2.5";

export type WeekGridProps = {
  from: string;
  today: string;
  nowMinutes: number;
  byDay: Map<string, AgendaItem[]>;
  subjects: { id: string; name: string; color?: string | null }[];
  /** The free slots to suggest (dashed cards that plan a revision when pressed). */
  slots: FreeSlot[];
};

const shortDay = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "UTC" });

/**
 * The week as in the design: one column per day with its dotted hours (one pixel a minute), the cards placed by
 * time with their own corners, the lilac and blush courses, the Deep Violet revisions, the day in progress ringed
 * in magenta, the « maintenant » line, the free slots as dashed cards, and the all-day tests above. A card leads
 * to its day, where an event is edited. On a phone the whole week fits the screen (see COLUMNS).
 */
export function WeekGridDesktop({ from, today, nowMinutes, byDay, subjects, slots }: WeekGridProps) {
  const days = eachDay(from, addDays(from, 6));
  // The free slots count too: a late suggestion must not hang below the last hour.
  const { first, last } = hourBounds(
    days.map((d) => [
      ...(byDay.get(d) ?? []),
      ...slots
        .filter((s) => s.date === d)
        .map((s) => ({ startTime: s.startTime, endTime: s.endTime }) as AgendaItem),
    ]),
  );
  const height = (last - first) * 60 * MINUTE_PX;
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const subjectName = new Map(subjects.map((s) => [s.id, s.name]));
  const hasAllDay = days.some((d) => (byDay.get(d) ?? []).some((i) => i.startTime === null));
  const summary = summarize(byDay, from, addDays(from, 6));
  const dayHref = (d: string) => `?vue=jour&date=${d}`;
  let n = 0;

  return (
    <section aria-label="Semaine" className="space-y-3">
      <div className="relative rounded-[28px] border bg-card px-1.5 pt-4 pb-3 shadow-[0_18px_44px_rgba(123,47,247,0.07)] sm:[border-radius:44px_34px_48px_38px/38px_46px_34px_44px] sm:px-5 sm:pt-[22px] sm:pb-[18px]">
        <div className="flex flex-col gap-2 text-left sm:gap-3">
          <div className={cn(COLUMNS, "items-end")}>
            <span />
            {days.map((d, i) => {
              const isToday = d === today;
              const weekend = i >= 5;
              const label = formatWeekdayShort(d);
              return (
                <Link
                  key={d}
                  href={dayHref(d)}
                  aria-current={isToday ? "date" : undefined}
                  className="flex min-w-0 flex-col items-center gap-1 [border-radius:22px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:gap-1.5"
                >
                  <span
                    className={cn(
                      "text-[9px] uppercase sm:text-xs sm:tracking-[0.06em]",
                      isToday ? "font-bold text-revio-social-text" : "text-revio-text-secondary",
                    )}
                  >
                    {isToday ? (
                      <>
                        <span className="sm:hidden">auj.</span>
                        <span className="max-sm:hidden">Aujourd&apos;hui</span>
                      </>
                    ) : (
                      label
                    )}
                  </span>
                  <span
                    style={blobRadius(i)}
                    className={cn(
                      "relative grid place-items-center font-heading font-bold",
                      isToday
                        ? "size-8 bg-revio-deep text-sm text-white sm:size-[50px] sm:text-xl"
                        : cn(
                            "size-7 text-xs sm:size-11 sm:text-lg",
                            weekend ? "bg-revio-social-soft" : "bg-brand-soft",
                          ),
                    )}
                  >
                    {Number(d.slice(8))}
                    {isToday && (
                      <span
                        aria-hidden
                        className="absolute top-0 right-0 size-2 rounded-full border border-background bg-revio-social sm:top-0.5 sm:right-0.5 sm:size-2.5 sm:border-2"
                      />
                    )}
                  </span>
                  <span className="sr-only">{` ${formatMonth(d)}`}</span>
                </Link>
              );
            })}
          </div>

          {hasAllDay && (
            <div className={COLUMNS}>
              <span className="pt-1 text-right text-[11px] text-revio-text-secondary max-sm:sr-only">
                Journée
              </span>
              {days.map((d) => (
                <ul
                  key={d}
                  aria-label={`Toute la journée, ${formatLongDate(d)}`}
                  className="min-w-0 space-y-1 px-px sm:px-1"
                >
                  {(byDay.get(d) ?? [])
                    .filter((i) => i.startTime === null)
                    .map((i) => (
                      <li key={i.key}>
                        <Link
                          href={dayHref(d)}
                          style={cardRadius(n++)}
                          className={cn(
                            "block truncate px-0.5 py-1 text-[8px] font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:px-3 sm:py-1.5 sm:text-xs",
                            cardClass(i.kind),
                          )}
                        >
                          <span className="sr-only">{KIND_LABELS[i.kind]} : </span>
                          {i.title}
                        </Link>
                      </li>
                    ))}
                </ul>
              ))}
            </div>
          )}

          <div className={COLUMNS}>
            <div aria-hidden className="relative" style={{ height }}>
              {hours.map((h) => (
                <span
                  key={h}
                  className="absolute right-0.5 text-[9px] text-revio-text-secondary tabular-nums sm:right-1.5 sm:text-[11px]"
                  style={{ top: (h - first) * 60 * MINUTE_PX - 7 }}
                >
                  {h}
                  <span className="max-sm:hidden">:00</span>
                  <span className="sm:hidden">h</span>
                </span>
              ))}
            </div>
            {days.map((d) => {
              const items = byDay.get(d) ?? [];
              const conflicts = findConflicts(items);
              const isToday = d === today;
              const daySlots = slots.filter((s) => s.date === d);
              return (
                <ol
                  key={d}
                  aria-label={formatLongDate(d)}
                  className={cn(
                    "relative min-w-0 [border-radius:10px] [background-image:radial-gradient(circle,var(--revio-dots)_1.2px,transparent_1.6px)] [background-size:10px_60px] [background-position:0_-30px] [--card-gap:1px] sm:[border-radius:26px] sm:[--card-gap:4px]",
                    isToday && "bg-brand-soft/60",
                  )}
                  style={{ height }}
                >
                  {layoutBlocks(items).map(({ item, start, end, lane, lanes }) => {
                    const blockHeight = Math.max((end - start) * MINUTE_PX - 6, 24);
                    const tall = blockHeight >= 48;
                    const roomy = blockHeight >= 84;
                    const clash = conflicts.has(item.key);
                    const current =
                      isToday && start <= nowMinutes && nowMinutes < end && item.kind !== "unavailable";
                    const subject = item.subjectId ? subjectName.get(item.subjectId) : undefined;
                    const title = displayTitle(item, subjects);
                    const place = item.location ?? (roomy && subject !== title ? subject : undefined);
                    const index = n++;
                    return (
                      <li
                        key={item.key}
                        className="absolute"
                        style={{
                          top: (start - first * 60) * MINUTE_PX,
                          height: blockHeight,
                          left: `calc(${(lane / lanes) * 100}% + var(--card-gap))`,
                          width: `calc(${100 / lanes}% - 2 * var(--card-gap))`,
                        }}
                      >
                        <Link
                          href={dayHref(d)}
                          style={cardRadius(index)}
                          className={cn(
                            "box-border flex h-full flex-col gap-0.5 overflow-hidden px-[3px] text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:px-3",
                            tall ? "py-1 sm:py-2.5" : "py-0.5 sm:py-1.5",
                            current
                              ? "bg-card text-foreground shadow-[0_0_0_2px_var(--revio-social),0_10px_22px_rgba(225,29,143,0.16)]"
                              : cardClass(
                                  item.kind,
                                  tintOf(item.subjectId, subjects),
                                  colorOf(item.subjectId, subjects),
                                ),
                            clash && !current && "ring-2 ring-destructive",
                          )}
                        >
                          {tall && (
                            <span
                              className={cn(
                                "truncate text-[11px] tabular-nums max-sm:hidden",
                                current ? "font-bold text-revio-social-text" : subTextClass(item.kind),
                              )}
                            >
                              {current ? "En cours · " : ""}
                              {item.startTime} – {item.endTime}
                            </span>
                          )}
                          <span className="flex items-start gap-1 font-heading font-bold">
                            <span
                              className={cn(
                                "min-w-0 text-[9px] leading-[1.15] [overflow-wrap:anywhere] hyphens-auto sm:text-sm lg:text-[15px] lg:leading-tight",
                                (!tall || blockHeight < 70 || lanes > 1) && "sm:truncate",
                              )}
                            >
                              {title}
                            </span>
                            {clash && (
                              <TriangleAlert className="mt-0.5 size-2 shrink-0 sm:size-3" aria-hidden />
                            )}
                          </span>
                          {tall && place && (
                            <span
                              className={cn(
                                "truncate text-xs max-sm:hidden",
                                current ? "text-revio-text-readable" : subTextClass(item.kind),
                              )}
                            >
                              {place}
                            </span>
                          )}
                          <span className="sr-only">
                            {KIND_LABELS[item.kind]}, {item.startTime} – {item.endTime}
                            {item.location ? `, ${item.location}` : ""}
                            {clash ? ", chevauche un autre créneau" : ""}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                  {daySlots.map((slot) => {
                    const start = toMinutes(slot.startTime);
                    return (
                      <li
                        key={slot.startTime}
                        className="absolute inset-x-px sm:inset-x-1"
                        style={{ top: (start - first * 60) * MINUTE_PX, height: 42 }}
                      >
                        <PlanSlots
                          slots={[slot]}
                          className="box-border flex h-full w-full flex-col items-center justify-center gap-0.5 [border-radius:10px] border-[1.5px] border-dashed border-primary bg-card px-0.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:items-stretch sm:[border-radius:22px_18px_24px_16px/18px_24px_16px_22px] sm:border-2 sm:px-2.5"
                        >
                          <Plus className="size-3.5 text-brand-text sm:hidden" aria-hidden />
                          <span className="text-[11px] font-semibold text-brand-text max-sm:hidden">
                            {slot.startTime} · suggéré
                          </span>
                          <span className="font-heading text-[13px] font-bold max-sm:hidden">
                            Révision libre
                          </span>
                          <span className="sr-only">
                            {`Planifier une révision le ${shortDay.format(new Date(`${slot.date}T00:00:00Z`))} à ${slot.startTime}`}
                          </span>
                        </PlanSlots>
                      </li>
                    );
                  })}
                  {isToday && nowMinutes >= first * 60 && nowMinutes <= last * 60 && (
                    <li
                      aria-hidden
                      className="pointer-events-none absolute right-[-1px] left-[-3px] z-[2] h-4 sm:right-[-4px] sm:left-[-8px]"
                      style={{ top: (nowMinutes - first * 60) * MINUTE_PX - 8 }}
                    >
                      <span className="absolute top-[3px] left-0 size-2.5 rounded-full bg-revio-social shadow-[0_0_0_4px_rgba(225,29,143,0.2)]" />
                      <span className="absolute inset-x-1 top-[7px] h-0.5 rounded-full bg-revio-social" />
                      <span className="absolute -top-4 right-0.5 [border-radius:10px_8px_10px_6px] bg-revio-social-text px-1 py-0.5 text-[9px] font-bold text-background tabular-nums sm:px-[7px] sm:text-[11px]">
                        {toTime(nowMinutes)}
                      </span>
                    </li>
                  )}
                </ol>
              );
            })}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap justify-between gap-2 px-1.5 text-[11px] text-revio-text-secondary sm:mt-3.5 sm:gap-2.5 sm:text-xs">
          <span>Tout vient de ton agenda : ce que tu y as saisi.</span>
          <span>
            {formatDuration(summary.classMinutes)} de cours · {formatDuration(summary.studyMinutes)} de
            révision · {summary.exams} contrôle{summary.exams > 1 ? "s" : ""}
          </span>
        </div>
      </div>
    </section>
  );
}
