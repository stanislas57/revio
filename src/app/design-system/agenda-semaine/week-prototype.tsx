"use client";

import { Minus, Plus } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cardClass, subTextClass } from "@/modules/agenda/components/kind-style";
import { cn } from "@/lib/utils";
import { dayNeed, placeDay, toTime, wrap, type Placed } from "./geometry";
import { DAYS, FIRST_HOUR, LAST_HOUR, SAMPLE_EVENTS, TODAY_INDEX } from "./sample-data";

export type Variant = "A" | "B" | "C";

/** What each variant offers: a 5 / 7 days choice, zoom and sliding, the week-end set apart. */
const CONFIG: Record<Variant, { toggle: boolean; zoom: boolean; aside: boolean }> = {
  A: { toggle: false, zoom: true, aside: true },
  B: { toggle: true, zoom: false, aside: false },
  C: { toggle: true, zoom: true, aside: true },
};

const HOUR_COL = 28;
/** Under this lane width (px) overlapping courses are shown as one « N cours » block: zoom shows each of them. */
const CLUSTER_BELOW = 40;
const DAYS_KEY = "revio-agenda-proto-days";
const DAYS_EVENT = "revio-agenda-proto-days-change";

function subscribeDays(onChange: () => void) {
  window.addEventListener(DAYS_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(DAYS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readDays(variant: Variant): 5 | 7 {
  try {
    return window.localStorage.getItem(`${DAYS_KEY}-${variant}`) === "5" ? 5 : 7;
  } catch {
    return 7;
  }
}

type Item =
  | { kind: "card"; placed: Placed }
  | {
      kind: "cluster";
      group: number;
      count: number;
      start: number;
      end: number;
      startTime: string;
      endTime: string;
      titles: string[];
    };

/** Cards of a day; a group of overlapping courses whose lanes are too narrow becomes one « N cours » block. */
function clusters(placed: Placed[], colWidth: number): Item[] {
  const out: Item[] = [];
  const seen = new Set<number>();
  for (const p of placed) {
    const tooNarrow = p.lanes > 1 && colWidth / p.lanes - 2 < CLUSTER_BELOW;
    if (!tooNarrow) {
      out.push({ kind: "card", placed: p });
      continue;
    }
    if (seen.has(p.group)) continue;
    seen.add(p.group);
    const members = placed.filter((q) => q.group === p.group);
    const start = Math.min(...members.map((q) => q.start));
    const end = Math.max(...members.map((q) => q.end));
    out.push({
      kind: "cluster",
      group: p.group,
      count: members.length,
      start,
      end,
      startTime: toTime(start),
      endTime: toTime(end),
      titles: members.map((q) => q.event.title),
    });
  }
  return out;
}

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Static prototype of the week on a phone (nothing real: invented events, no database). Cards have square corners so
 * the start and the end read on their height; names are written whole (a column widens for a day with overlaps).
 */
export function WeekPrototype({ variant, initialZoom = 0 }: { variant: Variant; initialZoom?: number }) {
  const cfg = CONFIG[variant];
  const viewport = useRef<HTMLDivElement>(null);
  const anchor = useRef<number | null>(null);
  const [avail, setAvail] = useState(375);
  const [zoom, setZoomState] = useState(cfg.zoom ? initialZoom : 0);
  const zoomRef = useRef(zoom);
  const [overflowing, setOverflowing] = useState(false);

  // « Retenu sur l'appareil » : le choix 5 / 7 jours (le stockage peut être absent ou refusé : 7 par défaut).
  const nDays = useSyncExternalStore(
    subscribeDays,
    () => readDays(variant),
    () => 7 as const,
  );
  const chooseDays = (n: 5 | 7) => {
    try {
      window.localStorage.setItem(`${DAYS_KEY}-${variant}`, String(n));
    } catch {
      /* not remembered */
    }
    window.dispatchEvent(new Event(DAYS_EVENT));
  };

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const measure = () => setAvail(el.clientWidth);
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

  // Pinch with two fingers (touch), ctrl + wheel (trackpad pinch), « + » and « − » from the keyboard.
  useEffect(() => {
    const el = viewport.current;
    if (!el || !cfg.zoom) return;
    let startDist = 0;
    let startZoom = 0;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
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
  }, [cfg.zoom, setZoom]);

  const shown = cfg.toggle ? nDays : 7;
  const aside = cfg.aside && shown > 5;
  const fontPx = cfg.zoom ? lerp(10.5, 14, zoom) : shown === 5 ? 11.5 : 10.5;
  const hourPx = cfg.zoom ? lerp(52, 84, zoom) : 56;

  const layout = useMemo(() => {
    const gaps = (shown - 1) * 2 + (aside ? 8 : 0);
    const ratio = aside ? lerp(0.9, 0.7, cfg.zoom ? zoom : 0) : 1;
    const units = 5 + (shown - 5) * ratio;
    const fitCol = Math.max(30, (avail - HOUR_COL - gaps) / units);
    const maxCol = Math.max(200, fitCol * 1.2);
    const col = cfg.zoom ? lerp(fitCol, maxCol, zoom) : fitCol;
    const widths = Array.from({ length: shown }, (_, i) => {
      const base = col * (i >= 5 && aside ? ratio : 1);
      // The column widens, as the zoom grows, until the busiest group of the day can show every word whole.
      const widen = cfg.zoom ? clamp(zoom * 3) : 0;
      const width = base + (Math.max(base, dayNeed(i, fontPx)) - base) * widen;
      return { width, widened: width > base + 0.5 };
    });
    const cols = widths.reduce<{ left: number; width: number; widened: boolean }[]>((acc, w, i) => {
      const prev = acc[i - 1];
      const left = prev ? prev.left + prev.width + (i === 5 && aside ? 10 : 2) : HOUR_COL;
      return [...acc, { left, ...w }];
    }, []);
    const last = cols[cols.length - 1];
    return { cols, total: last.left + last.width };
  }, [avail, shown, aside, cfg.zoom, zoom, fontPx]);

  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    setOverflowing(el.scrollWidth > el.clientWidth + 1);
    if (anchor.current !== null) {
      el.scrollLeft = anchor.current * el.scrollWidth - el.clientWidth / 2;
      anchor.current = null;
    }
  }, [layout, avail]);

  const height = (LAST_HOUR - FIRST_HOUR) * hourPx;
  const hours = Array.from({ length: LAST_HOUR - FIRST_HOUR }, (_, i) => FIRST_HOUR + i);
  const hiddenWeekend = cfg.toggle && nDays === 5 ? SAMPLE_EVENTS.filter((e) => e.day >= 5).length : 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 sm:px-0">
        {cfg.toggle && (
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
                  name={`days-${variant}-${initialZoom}`}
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
        )}
        {cfg.zoom && (
          <div role="group" aria-label="Zoom" className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Dézoomer"
              disabled={zoom <= 0}
              onClick={() => setZoom(zoom - 0.25)}
              className="grid size-11 place-items-center rounded-full border bg-card disabled:opacity-40"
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
              className="h-11 w-28 accent-[var(--revio-deep)]"
            />
            <button
              type="button"
              aria-label="Zoomer"
              disabled={zoom >= 1}
              onClick={() => setZoom(zoom + 0.25)}
              className="grid size-11 place-items-center rounded-full border bg-card disabled:opacity-40"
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
        )}
      </div>

      <div className="relative">
        <div
          ref={viewport}
          tabIndex={0}
          role="region"
          aria-label={`Emploi du temps de la semaine, variante ${variant}${overflowing ? " (défile sur le côté)" : ""}`}
          onKeyDown={(e) => {
            if (!cfg.zoom) return;
            if (e.key === "+" || e.key === "=") setZoom(zoom + 0.25);
            if (e.key === "-") setZoom(zoom - 0.25);
          }}
          className="overflow-x-auto overscroll-x-contain border-y bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:rounded-2xl sm:border"
          style={{ touchAction: "pan-x pan-y" }}
          data-testid={`week-${variant}`}
        >
          <div className="relative" style={{ width: layout.total, minWidth: "100%" }}>
            <div className="relative h-14" aria-hidden={false}>
              <span className="sticky left-0 z-20 float-left h-full w-7 bg-card" aria-hidden />
              {layout.cols.map((c, i) => {
                const d = DAYS[i];
                const today = i === TODAY_INDEX;
                return (
                  <div
                    key={d.long}
                    className="absolute top-0 flex flex-col items-center justify-end gap-1 pb-1.5"
                    style={{ left: c.left, width: c.width }}
                  >
                    <span
                      className={cn(
                        "text-[10px] uppercase",
                        today ? "font-bold text-revio-social-text" : "text-revio-text-secondary",
                      )}
                    >
                      {d.label}
                      <span className="sr-only">{` ${d.long} ${d.date} novembre`}</span>
                    </span>
                    <span
                      className={cn(
                        "grid size-7 place-items-center rounded-full font-heading text-xs font-bold",
                        today
                          ? "bg-revio-deep text-white"
                          : i >= 5
                            ? "bg-revio-social-soft"
                            : "bg-brand-soft",
                      )}
                    >
                      {d.date}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="relative" style={{ height }}>
              {hours.map((h) => (
                <div
                  key={h}
                  aria-hidden
                  className="absolute inset-x-0 border-t border-revio-lilac-line/70"
                  style={{ top: (h - FIRST_HOUR) * hourPx }}
                />
              ))}
              {zoom > 0.45 &&
                hours.map((h) => (
                  <div
                    key={`half-${h}`}
                    aria-hidden
                    className="absolute inset-x-0 border-t border-dashed border-revio-lilac-line/40"
                    style={{ top: (h - FIRST_HOUR) * hourPx + hourPx / 2 }}
                  />
                ))}
              <div aria-hidden className="sticky left-0 z-20 float-left h-full w-7 bg-card">
                {hours.map((h) => (
                  <span
                    key={h}
                    className="absolute right-1 text-[10px] text-revio-text-secondary tabular-nums"
                    style={{ top: (h - FIRST_HOUR) * hourPx - 6 }}
                  >
                    {h}h
                  </span>
                ))}
              </div>

              {layout.cols.map((c, di) => {
                const placed = placeDay(SAMPLE_EVENTS.filter((e) => e.day === di));
                return (
                  <ol
                    key={DAYS[di].long}
                    aria-label={`${DAYS[di].long} ${DAYS[di].date} novembre`}
                    className={cn(
                      "absolute top-0",
                      di === TODAY_INDEX && "bg-brand-soft/60",
                      di >= 5 && "bg-revio-social-soft/40",
                    )}
                    style={{ left: c.left, width: c.width, height }}
                  >
                    {clusters(placed, c.width).map((cl) => {
                      if (cl.kind === "cluster") {
                        const top = (cl.start - FIRST_HOUR * 60) * (hourPx / 60) + 0.5;
                        const real = (cl.end - cl.start) * (hourPx / 60) - 1;
                        return (
                          <li
                            key={`cl-${cl.group}`}
                            className="absolute flex"
                            style={{ top, minHeight: real, left: 1, width: c.width - 2 }}
                          >
                            <div
                              className="box-border w-full rounded-[3px] border-2 border-revio-deep bg-card px-[3px] py-[3px] text-left text-foreground"
                              style={{ fontSize: fontPx, lineHeight: 1.2 }}
                            >
                              <span className="block font-heading font-bold">{cl.count} cours</span>
                              <span
                                className="block text-revio-text-readable tabular-nums"
                                style={{ fontSize: fontPx * 0.9 }}
                              >
                                {cl.startTime}–{cl.endTime}
                              </span>
                              <span className="sr-only">
                                {cl.titles.join(", ")} ({cl.startTime} – {cl.endTime})
                              </span>
                            </div>
                          </li>
                        );
                      }
                      const { event, start, end, lane, lanes } = cl.placed;
                      const laneW = c.width / lanes - 2;
                      const narrow = laneW < 74;
                      // Hyphenation only as a last resort: where a word fits the card it is never cut.
                      const hyphenate = laneW < 100 ? "[hyphens:auto]" : "[hyphens:manual]";
                      const textW = laneW - (narrow ? 6 : 10);
                      const top = (start - FIRST_HOUR * 60) * (hourPx / 60) + 0.5;
                      const real = (end - start) * (hourPx / 60) - 1;
                      const lineH = fontPx * 1.2;
                      const timeH = fontPx * 0.95 + 2;
                      const title = wrap(event.title, textW, fontPx);
                      const stackedH = title.lines * lineH + timeH + 8;
                      const stacked = real >= stackedH;
                      const showPlace = stacked && event.place && real >= stackedH + fontPx * 1.3;
                      return (
                        <li
                          key={event.id}
                          className="absolute flex"
                          style={{
                            top,
                            minHeight: real,
                            left: (lane * c.width) / lanes + 1,
                            width: laneW,
                          }}
                        >
                          <div
                            className={cn(
                              "box-border w-full rounded-[3px] py-[3px] text-left",
                              narrow ? "px-[3px]" : "px-[5px]",
                              cardClass(event.kind, event.tint),
                            )}
                            style={{ fontSize: fontPx, lineHeight: 1.2 }}
                          >
                            {stacked ? (
                              <>
                                <span
                                  className={cn("block tabular-nums", subTextClass(event.kind))}
                                  style={{ fontSize: fontPx * 0.9 }}
                                >
                                  {narrow ? event.start : `${event.start} – ${event.end}`}
                                </span>
                                <span
                                  className={cn(
                                    "block font-heading font-bold [overflow-wrap:break-word]",
                                    hyphenate,
                                  )}
                                >
                                  {event.title}
                                </span>
                                {showPlace && (
                                  <span
                                    className={cn("mt-0.5 block", subTextClass(event.kind))}
                                    style={{ fontSize: fontPx * 0.9 }}
                                  >
                                    {event.place}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span
                                className={cn(
                                  "block font-heading font-bold [overflow-wrap:break-word]",
                                  hyphenate,
                                )}
                              >
                                <span className={cn("font-normal tabular-nums", subTextClass(event.kind))}>
                                  {event.start}
                                </span>{" "}
                                {event.title}
                              </span>
                            )}
                            <span className="sr-only">
                              {event.kind === "study"
                                ? "Révision"
                                : event.kind === "exam"
                                  ? "Contrôle"
                                  : "Cours"}
                              , {event.start} – {event.end}
                            </span>
                          </div>
                        </li>
                      );
                    })}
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

      <p className="px-4 text-xs text-revio-text-secondary sm:px-0">
        {overflowing ? "Glisse le doigt pour te déplacer. " : "Toute la semaine tient dans l'écran. "}
        {cfg.zoom && "Pince à deux doigts, ou utilise − et +, pour zoomer. "}
        {hiddenWeekend > 0 && `${hiddenWeekend} événements du week-end sont masqués. `}
        {layout.cols.some((c) => c.widened) &&
          "Une colonne s'élargit quand des cours se chevauchent, pour que chaque mot reste entier."}
      </p>
    </div>
  );
}
