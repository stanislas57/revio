"use client";

import Link from "next/link";
import { Check, Minus, Plus, TriangleAlert } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { canCheck, checkKey } from "../domain/checks";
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
import {
  clamp,
  clusterGroups,
  columnLayout,
  dayNeed,
  groupBlocks,
  lerp,
  wrapLines,
  type GroupedBlock,
} from "../domain/week-phone";
import { cardClass, colorOf, subTextClass, tintOf } from "./kind-style";
import { PlanSlots } from "./slot-button";

export type WeekGridProps = {
  from: string;
  today: string;
  nowMinutes: number;
  byDay: Map<string, AgendaItem[]>;
  subjects: { id: string; name: string; color?: string | null }[];
  /** The free slots to suggest (dashed cards that plan a revision when pressed). */
  slots: FreeSlot[];
  /** The validated occurrences (`checkKey`): a lime tick on their card. */
  checks: ReadonlySet<string>;
};

/** From this width (px) of the grid the text and the hours are roomier (a computer, a tablet): 1 px a minute at the start. */
const ROOMY = 640;

const DAYS_KEY = "revio-agenda-week-days";
const DAYS_EVENT = "revio-agenda-week-days-change";

const subscribeDays = (onChange: () => void) => {
  window.addEventListener(DAYS_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(DAYS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
};

/** « Lun–Ven » or « Semaine entière », kept on the device (7 when the storage is missing or refused). */
function readDays(): 5 | 7 {
  try {
    return window.localStorage.getItem(DAYS_KEY) === "5" ? 5 : 7;
  } catch {
    return 7;
  }
}

/**
 * The week of the agenda, on a phone and on a computer alike (D-47, D-48): the whole week on the screen at the minimal
 * zoom, then a zoom (two fingers, ctrl + wheel, − / +, slider, keys) and sideways sliding to read each card whole. Monday to
 * Friday are wider than the week-end, a narrower band set apart; « Lun–Ven » hides it. Cards have almost square corners so
 * the start and end of a course read on its height; a name is never cut by a letter (a card grows, a column widens,
 * overlapping courses that do not fit are one « N cours » block until the zoom separates them).
 */
export function WeekGrid({ from, today, nowMinutes, byDay, subjects, slots, checks }: WeekGridProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const anchor = useRef<number | null>(null);
  const [avail, setAvail] = useState(360);
  // The server does not know the width: the grid stays hidden until it is measured, so no wrong layout is ever seen.
  const [measured, setMeasured] = useState(false);
  const [zoom, setZoomState] = useState(0);
  const zoomRef = useRef(0);
  const [overflowing, setOverflowing] = useState(false);

  const nDays = useSyncExternalStore(subscribeDays, readDays, () => 7 as const);
  const chooseDays = (n: 5 | 7) => {
    try {
      window.localStorage.setItem(DAYS_KEY, String(n));
    } catch {
      /* not remembered */
    }
    window.dispatchEvent(new Event(DAYS_EVENT));
  };

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const measure = () => {
      setAvail(el.clientWidth);
      setMeasured(true);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const setZoom = useCallback((next: number) => {
    const el = viewport.current;
    if (el && el.scrollWidth > 0) anchor.current = (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth;
    const z = clamp(next);
    zoomRef.current = z;
    setZoomState(z);
  }, []);

  // Two fingers (touch) and ctrl + wheel (a trackpad pinch). Plain one-finger gestures stay the browser's own scrolling.
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    let startDist = 0;
    let startZoom = 0;
    const dist = (t: TouchList) => Math.hypot(t[0]!.clientX - t[1]!.clientX, t[0]!.clientY - t[1]!.clientY);
    const onStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        startDist = dist(e.touches);
        startZoom = zoomRef.current;
      }
    };
    const onMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && startDist > 0)
        setZoom(startZoom + (dist(e.touches) / startDist - 1) * 0.9);
    };
    const onEnd = () => {
      startDist = 0;
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setZoom(zoomRef.current - e.deltaY * 0.01);
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: true });
    el.addEventListener("touchend", onEnd, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("wheel", onWheel);
    };
  }, [setZoom]);

  const allDays = eachDay(from, addDays(from, 6));
  const days = allDays.slice(0, nDays);
  const aside = nDays > 5;
  const roomy = avail >= ROOMY;
  const fontPx = roomy ? lerp(12.5, 16, zoom) : lerp(10.5, 14, zoom);
  const hourPx = roomy ? lerp(60, 96, zoom) : lerp(52, 84, zoom);
  const minPx = hourPx / 60;

  const { first, last } = hourBounds(
    allDays.map((d) => [
      ...(byDay.get(d) ?? []),
      ...slots
        .filter((s) => s.date === d)
        .map((s) => ({ startTime: s.startTime, endTime: s.endTime }) as AgendaItem),
    ]),
  );
  const subjectName = new Map(subjects.map((s) => [s.id, s.name]));
  const titleOf = useCallback((item: AgendaItem) => displayTitle(item, subjects), [subjects]);

  const perDay = useMemo(
    () => days.map((d) => groupBlocks(layoutBlocks(byDay.get(d) ?? []))),
    // `days` is derived from `from` and `nDays`
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [byDay, from, nDays],
  );
  const needs = useMemo(
    () => perDay.map((blocks) => dayNeed(blocks, titleOf, fontPx)),
    [perDay, titleOf, fontPx],
  );
  const layout = useMemo(
    () => columnLayout({ avail, days: nDays, aside, zoomable: true, zoom, needs }),
    [avail, nDays, aside, zoom, needs],
  );

  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    setOverflowing(el.scrollWidth > el.clientWidth + 1);
    if (anchor.current !== null) {
      el.scrollLeft = anchor.current * el.scrollWidth - el.clientWidth / 2;
      anchor.current = null;
    }
  }, [layout, avail]);

  const height = (last - first) * hourPx;
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const hasAllDay = days.some((d) => (byDay.get(d) ?? []).some((i) => i.startTime === null));
  const summary = summarize(byDay, from, addDays(from, 6));
  const hiddenWeekend =
    nDays === 5 ? allDays.slice(5).reduce((n, d) => n + (byDay.get(d) ?? []).length, 0) : 0;
  const dayHref = (d: string) => `?vue=jour&date=${d}`;
  const shortLong = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "UTC" });

  return (
    <section aria-label="Semaine" className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <fieldset className="flex rounded-full border bg-card p-1">
          <legend className="sr-only">Jours affichés</legend>
          {(
            [
              [5, "Lun–Ven"],
              [7, "Semaine entière"],
            ] as const
          ).map(([n, label]) => (
            <label key={n} className="relative">
              <input
                type="radio"
                name="week-days"
                className="peer sr-only"
                checked={nDays === n}
                onChange={() => chooseDays(n)}
              />
              <span className="flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm font-semibold text-revio-text-readable peer-checked:bg-revio-deep peer-checked:text-white peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50">
                {label}
              </span>
            </label>
          ))}
        </fieldset>
        <div role="group" aria-label="Zoom" className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Dézoomer"
            disabled={zoom <= 0}
            onClick={() => setZoom(zoom - 0.25)}
            className="grid size-11 place-items-center rounded-full border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-40"
          >
            <Minus className="size-4" aria-hidden />
          </button>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(zoom * 100)}
            onChange={(e) => setZoom(Number(e.target.value) / 100)}
            aria-label="Niveau de zoom"
            aria-valuetext={`${Math.round(zoom * 100)} %`}
            className="h-11 w-24 accent-[var(--revio-deep)]"
          />
          <button
            type="button"
            aria-label="Zoomer"
            disabled={zoom >= 1}
            onClick={() => setZoom(zoom + 0.25)}
            className="grid size-11 place-items-center rounded-full border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-40"
          >
            <Plus className="size-4" aria-hidden />
          </button>
          <span
            className="w-12 shrink-0 text-sm whitespace-nowrap text-revio-text-secondary tabular-nums"
            data-testid="zoom-value"
          >
            {Math.round(zoom * 100)} %
          </span>
        </div>
      </div>

      <div className="relative -mx-4 sm:mx-0">
        <div
          ref={viewport}
          tabIndex={0}
          role="region"
          aria-label={`Emploi du temps de la semaine${overflowing ? " (défile sur le côté)" : ""}`}
          onKeyDown={(e) => {
            if (e.key === "+" || e.key === "=") setZoom(zoom + 0.25);
            if (e.key === "-") setZoom(zoom - 0.25);
          }}
          className="overflow-x-auto overscroll-x-contain border-y bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:rounded-2xl sm:border"
          style={{ touchAction: "pan-x pan-y", visibility: measured ? "visible" : "hidden" }}
          data-testid="week-grid"
        >
          <div className="relative" style={{ width: layout.total, minWidth: "100%" }}>
            <div className="relative h-14">
              <span aria-hidden className="sticky left-0 z-20 float-left h-full w-7 bg-card" />
              {days.map((d, i) => {
                const c = layout.cols[i]!;
                const isToday = d === today;
                return (
                  <Link
                    key={d}
                    href={dayHref(d)}
                    aria-current={isToday ? "date" : undefined}
                    className="absolute top-0 flex flex-col items-center justify-end gap-1 pb-1.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    style={{ left: c.left, width: c.width }}
                  >
                    <span
                      className={cn(
                        "text-[10px] uppercase sm:text-xs",
                        isToday ? "font-bold text-revio-social-text" : "text-revio-text-secondary",
                      )}
                    >
                      {isToday ? (c.width < 56 ? "auj." : "Aujourd'hui") : formatWeekdayShort(d)}
                    </span>
                    <span
                      className={cn(
                        "relative grid size-7 place-items-center rounded-full font-heading text-xs font-bold sm:size-9 sm:text-sm",
                        isToday
                          ? "bg-revio-deep text-white"
                          : i >= 5
                            ? "bg-revio-social-soft"
                            : "bg-brand-soft",
                      )}
                    >
                      {Number(d.slice(8))}
                      {isToday && (
                        <span
                          aria-hidden
                          className="absolute top-0 right-0 size-2 rounded-full border border-background bg-revio-social"
                        />
                      )}
                    </span>
                    <span className="sr-only">{` ${formatMonth(d)}`}</span>
                  </Link>
                );
              })}
            </div>

            {hasAllDay && (
              <div className="flex">
                {days.map((d, i) => {
                  const c = layout.cols[i]!;
                  const prev = layout.cols[i - 1];
                  const allDay = (byDay.get(d) ?? []).filter((it) => it.startTime === null);
                  return (
                    <ul
                      key={d}
                      aria-label={allDay.length > 0 ? `Toute la journée, ${formatLongDate(d)}` : undefined}
                      aria-hidden={allDay.length === 0 ? true : undefined}
                      className="mb-1 flex-none space-y-px"
                      style={{ width: c.width, marginLeft: c.left - (prev ? prev.left + prev.width : 0) }}
                    >
                      {allDay.map((it) => (
                        <li key={it.key}>
                          <Link
                            href={dayHref(d)}
                            style={{ fontSize: fontPx }}
                            className={cn(
                              "block rounded-[3px] px-[3px] py-0.5 leading-tight font-bold [overflow-wrap:break-word] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                              cardClass(it.kind),
                            )}
                          >
                            <span className="sr-only">{KIND_LABELS[it.kind]} : </span>
                            {it.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  );
                })}
              </div>
            )}

            <div className="relative" style={{ height }}>
              {hours.map((h) => (
                <div
                  key={h}
                  aria-hidden
                  className="absolute inset-x-0 border-t border-revio-lilac-line/70"
                  style={{ top: (h - first) * hourPx }}
                />
              ))}
              {zoom > 0.45 &&
                hours.map((h) => (
                  <div
                    key={`half-${h}`}
                    aria-hidden
                    className="absolute inset-x-0 border-t border-dashed border-revio-lilac-line/40"
                    style={{ top: (h - first) * hourPx + hourPx / 2 }}
                  />
                ))}
              <div aria-hidden className="sticky left-0 z-20 float-left h-full w-7 bg-card">
                {hours.map((h) => (
                  <span
                    key={h}
                    className="absolute right-1 text-[10px] text-revio-text-secondary tabular-nums sm:text-[11px]"
                    style={{ top: (h - first) * hourPx - 6 }}
                  >
                    {h}h
                  </span>
                ))}
              </div>

              {days.map((d, di) => {
                const c = layout.cols[di]!;
                const items = byDay.get(d) ?? [];
                const conflicts = findConflicts(items);
                const isToday = d === today;
                const daySlots = slots.filter((s) => s.date === d);
                return (
                  <ol
                    key={d}
                    aria-label={formatLongDate(d)}
                    className={cn(
                      "absolute top-0",
                      isToday && "bg-brand-soft/60",
                      di >= 5 && "bg-revio-social-soft/40",
                    )}
                    style={{ left: c.left, width: c.width, height }}
                  >
                    {clusterGroups(perDay[di]!, c.width).map((entry) => {
                      if (entry.kind === "cluster") {
                        const top = (entry.start - first * 60) * minPx + 0.5;
                        const real = (entry.end - entry.start) * minPx - 1;
                        const titles = entry.blocks.map((b) => titleOf(b.item));
                        return (
                          <li
                            key={`cluster-${entry.group}`}
                            className="absolute flex"
                            style={{ top, minHeight: real, left: 1, width: c.width - 2 }}
                          >
                            <Link
                              href={dayHref(d)}
                              style={{ fontSize: fontPx, lineHeight: 1.2 }}
                              className="box-border block w-full rounded-[3px] border-2 border-revio-deep bg-card px-[3px] py-[3px] text-left text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            >
                              <span className="block font-heading font-bold">
                                {entry.blocks.length} cours
                              </span>
                              <span
                                className="block text-revio-text-readable tabular-nums"
                                style={{ fontSize: fontPx * 0.9 }}
                              >
                                {toTime(entry.start)}–{toTime(entry.end)}
                              </span>
                              <span className="sr-only">
                                {`${titles.join(", ")}, de ${toTime(entry.start)} à ${toTime(entry.end)}`}
                              </span>
                            </Link>
                          </li>
                        );
                      }
                      return (
                        <PhoneCard
                          key={entry.block.item.key}
                          block={entry.block}
                          colWidth={c.width}
                          first={first}
                          minPx={minPx}
                          fontPx={fontPx}
                          href={dayHref(d)}
                          title={titleOf(entry.block.item)}
                          subject={
                            entry.block.item.subjectId
                              ? subjectName.get(entry.block.item.subjectId)
                              : undefined
                          }
                          subjects={subjects}
                          clash={conflicts.has(entry.block.item.key)}
                          checked={
                            canCheck(entry.block.item, today, nowMinutes) &&
                            checks.has(checkKey(entry.block.item.id, d))
                          }
                          current={
                            isToday &&
                            entry.block.start <= nowMinutes &&
                            nowMinutes < entry.block.end &&
                            entry.block.item.kind !== "unavailable"
                          }
                        />
                      );
                    })}
                    {daySlots.map((slot) => {
                      const start = toMinutes(slot.startTime);
                      const wideCol = c.width >= 110;
                      return (
                        <li
                          key={slot.startTime}
                          className="absolute inset-x-px"
                          style={{ top: (start - first * 60) * minPx, height: Math.max(36, 45 * minPx) }}
                        >
                          <PlanSlots
                            slots={[slot]}
                            className="box-border flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-[3px] border-[1.5px] border-dashed border-primary bg-card px-0.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                          >
                            <Plus className="size-3.5 text-brand-text" aria-hidden />
                            {wideCol && (
                              <span className="font-heading text-[11px] font-bold text-brand-text">
                                {slot.startTime} · suggéré
                              </span>
                            )}
                            <span className="sr-only">
                              {`Planifier une révision le ${shortLong.format(new Date(`${slot.date}T00:00:00Z`))} à ${slot.startTime}`}
                            </span>
                          </PlanSlots>
                        </li>
                      );
                    })}
                    {isToday && nowMinutes >= first * 60 && nowMinutes <= last * 60 && (
                      <li
                        aria-hidden
                        className="pointer-events-none absolute right-0 left-[-2px] z-[2] h-4"
                        style={{ top: (nowMinutes - first * 60) * minPx - 8 }}
                      >
                        <span className="absolute top-[3px] left-0 size-2.5 rounded-full bg-revio-social shadow-[0_0_0_3px_rgba(225,29,143,0.2)]" />
                        <span className="absolute inset-x-1 top-[7px] h-0.5 rounded-full bg-revio-social" />
                        <span className="absolute -top-4 right-0.5 rounded-[3px] bg-revio-social-text px-1 py-0.5 text-[9px] font-bold text-background tabular-nums">
                          {toTime(nowMinutes)}
                        </span>
                      </li>
                    )}
                  </ol>
                );
              })}
            </div>
          </div>
        </div>
        {overflowing && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-card to-transparent"
          />
        )}
      </div>

      <p className="text-xs text-revio-text-secondary">
        {overflowing ? "Glisse pour te déplacer. " : "Toute la semaine tient dans l'écran. "}
        Zoome en pinçant à deux doigts, avec ctrl + molette, ou avec − et +.{" "}
        {hiddenWeekend > 0 &&
          `${hiddenWeekend} élément${hiddenWeekend > 1 ? "s" : ""} du week-end ${hiddenWeekend > 1 ? "sont masqués" : "est masqué"}. `}
        {layout.cols.some((c) => c.widened) &&
          "Une colonne s'élargit quand des cours se chevauchent, pour que chaque mot reste entier."}
      </p>
      <p className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[11px] text-revio-text-secondary">
        <span>Tout vient de ton agenda : ce que tu y as saisi.</span>
        <span>
          {formatDuration(summary.classMinutes)} de cours · {formatDuration(summary.studyMinutes)} de révision
          · {summary.exams} contrôle{summary.exams > 1 ? "s" : ""}
        </span>
      </p>
    </section>
  );
}

function PhoneCard({
  block,
  colWidth,
  first,
  minPx,
  fontPx,
  href,
  title,
  subject,
  subjects,
  clash,
  current,
  checked,
}: {
  block: GroupedBlock;
  colWidth: number;
  first: number;
  minPx: number;
  fontPx: number;
  href: string;
  title: string;
  subject: string | undefined;
  subjects: { id: string; name: string; color?: string | null }[];
  clash: boolean;
  current: boolean;
  checked: boolean;
}) {
  const { item, start, end, lane, lanes } = block;
  const laneW = colWidth / lanes - 2;
  const narrow = laneW < 74;
  // Hyphenation only as a last resort: where a word fits the card it is never cut.
  const hyphenate = laneW < 100 ? "[hyphens:auto]" : "[hyphens:manual]";
  const textW = laneW - (narrow ? 6 : 10);
  const top = (start - first * 60) * minPx + 0.5;
  const real = (end - start) * minPx - 1;
  const lines = wrapLines(title, textW, fontPx).lines;
  const stackedH = lines * fontPx * 1.2 + (fontPx * 0.95 + 2) + 8;
  const stacked = real >= stackedH;
  const place = item.location ?? (subject !== title ? subject : undefined);
  const showPlace = stacked && place && real >= stackedH + fontPx * 1.3;
  const time = narrow ? item.startTime : `${item.startTime} – ${item.endTime}`;
  return (
    <li
      className="absolute flex"
      style={{ top, minHeight: real, left: (lane * colWidth) / lanes + 1, width: laneW }}
    >
      <Link
        href={href}
        style={{ fontSize: fontPx, lineHeight: 1.2 }}
        className={cn(
          "box-border block w-full rounded-[3px] py-[3px] text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          narrow ? "px-[3px]" : "px-[5px]",
          current
            ? "bg-card text-foreground shadow-[0_0_0_2px_var(--revio-social)]"
            : cardClass(item.kind, tintOf(item.subjectId, subjects), colorOf(item.subjectId, subjects)),
          clash && !current && "ring-2 ring-destructive",
        )}
      >
        {stacked ? (
          <>
            <span
              className={cn(
                "block tabular-nums",
                current ? "font-bold text-revio-social-text" : subTextClass(item.kind),
              )}
              style={{ fontSize: fontPx * 0.9 }}
            >
              {current && !narrow ? "En cours · " : ""}
              {time}
            </span>
            <span
              className={cn(
                "flex items-start gap-1 font-heading font-bold [overflow-wrap:break-word]",
                hyphenate,
              )}
            >
              <span className="min-w-0">{title}</span>
              {clash && <TriangleAlert className="mt-0.5 size-3 shrink-0" aria-hidden />}
            </span>
            {showPlace && (
              <span
                className={cn("mt-0.5 block", current ? "text-revio-text-readable" : subTextClass(item.kind))}
                style={{ fontSize: fontPx * 0.9 }}
              >
                {place}
              </span>
            )}
          </>
        ) : (
          <span className={cn("block font-heading font-bold [overflow-wrap:break-word]", hyphenate)}>
            <span
              className={cn(
                "font-normal tabular-nums",
                current ? "text-revio-social-text" : subTextClass(item.kind),
              )}
            >
              {item.startTime}
            </span>{" "}
            {title}
            {clash && <TriangleAlert className="ml-1 inline size-3" aria-hidden />}
          </span>
        )}
        {checked && (
          <span
            aria-hidden
            className="absolute -top-1 -right-0.5 grid size-4 place-items-center rounded-full bg-revio-lime text-revio-midnight shadow-sm"
          >
            <Check className="size-2.5" strokeWidth={4} />
          </span>
        )}
        <span className="sr-only">
          {KIND_LABELS[item.kind]}, {item.startTime} – {item.endTime}
          {checked ? ", validé" : ""}
          {item.location ? `, ${item.location}` : ""}
          {clash ? ", chevauche un autre créneau" : ""}
        </span>
      </Link>
    </li>
  );
}
