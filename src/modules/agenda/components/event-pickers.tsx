"use client";

import { useState, type ReactNode } from "react";
import { blobRadius, chipRadius } from "@/components/revio/organic-radius";
import { cn } from "@/lib/utils";
import { daysBetween, formatLongDate } from "../domain/dates";
import {
  calendarRows,
  hourLabel,
  inDaysLabel,
  moveEnd,
  moveStart,
  spanLabel,
  STEP,
  DAY_END,
  type TimeRange,
} from "../domain/event-picker";

const monthName = new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" });
const cap = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;

/** Pills that behave like a radio group (native inputs: arrows, Space, screen readers). 44 px high at least. */
export function PillRadios<V extends string>({
  name,
  value,
  onChange,
  options,
  tone = "solid",
}: {
  name: string;
  value: V;
  onChange: (v: V) => void;
  options: readonly { value: V; label: ReactNode; dot?: string | null }[];
  /** `dashed`: the outlined, secondary look (ready-made days). */
  tone?: "solid" | "dashed";
}) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {options.map((o, i) => (
        <label key={o.value || "none"} className="relative">
          <input
            type="radio"
            name={name}
            className="peer sr-only"
            checked={value === o.value}
            onChange={() => onChange(o.value)}
          />
          <span
            style={chipRadius(i)}
            className={cn(
              "flex min-h-11 cursor-pointer items-center gap-2 px-4 text-sm font-semibold peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
              tone === "dashed"
                ? "border-2 border-dashed border-primary bg-background text-brand-text peer-checked:border-solid peer-checked:bg-revio-deep peer-checked:text-white"
                : "bg-background font-heading font-bold peer-checked:bg-revio-deep peer-checked:text-white",
            )}
          >
            {o.dot && (
              <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: o.dot }} />
            )}
            {o.label}
          </span>
        </label>
      ))}
    </div>
  );
}

/**
 * A small calendar: weeks Monday to Sunday, a day is a round blob to press. It starts on the week of `from` and shows
 * enough weeks to hold the chosen day; « Voir plus tard » adds four weeks. Native radio inputs, 44 px targets.
 */
export function DayPicker({
  name,
  value,
  onChange,
  today,
  from,
  min,
}: {
  name: string;
  value: string;
  onChange: (iso: string) => void;
  today: string;
  /** The first day shown (the week of it). */
  from: string;
  /** Days before this one cannot be picked (a series ends after it starts). */
  min?: string;
}) {
  const needed = Math.ceil((daysBetween(from, value) + 1) / 7) + 1;
  const [more, setMore] = useState(0);
  const weeks = Math.min(Math.max(5, needed) + more, 60);
  const rows = calendarRows(from, weeks, today);
  return (
    <div className="space-y-1.5 rounded-[26px] bg-background p-3 sm:p-4">
      <div
        aria-hidden
        className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-revio-text-secondary"
      >
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      {rows.map((week, w) => {
        const month = cap(monthName.format(new Date(`${week[3]!.iso}T00:00:00Z`)));
        const prev = rows[w - 1];
        const showMonth = !prev || prev[3]!.iso.slice(5, 7) !== week[3]!.iso.slice(5, 7);
        return (
          <div key={week[0]!.iso} className="space-y-1">
            {showMonth && <p className="pt-1 text-xs font-bold text-revio-text-readable">{month}</p>}
            <div className="grid grid-cols-7 gap-1.5">
              {week.map((d, k) => (
                <label key={d.iso} className="relative">
                  <input
                    type="radio"
                    name={name}
                    className="peer sr-only"
                    aria-label={`${formatLongDate(d.iso)}, ${inDaysLabel(d.inDays)}`}
                    disabled={min !== undefined && d.iso < min}
                    checked={value === d.iso}
                    onChange={() => onChange(d.iso)}
                  />
                  <span
                    aria-hidden
                    style={blobRadius(w * 7 + k)}
                    className={cn(
                      "grid min-h-11 w-full cursor-pointer place-items-center font-heading text-base font-bold tabular-nums peer-checked:bg-revio-deep peer-checked:text-white peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 peer-disabled:cursor-not-allowed peer-disabled:opacity-35",
                      d.weekend ? "bg-revio-blush" : "bg-brand-soft",
                      d.inDays === 0 && "shadow-[0_0_0_2px_var(--revio-social)]",
                    )}
                  >
                    {d.day}
                  </span>
                </label>
              ))}
            </div>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => setMore((n) => n + 4)}
        disabled={weeks >= 60}
        className="mt-1 min-h-11 w-full rounded-full border-2 border-dashed border-primary px-4 text-sm font-semibold text-brand-text outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-40"
      >
        Voir plus tard
      </button>
    </div>
  );
}

/**
 * The hours as two sliders (start, end) by quarters of an hour, like the grade estimator's slider: a big readout, a ribbon of
 * the day with the chosen span, and « Toute la journée ». Native range inputs: arrows move by a quarter of an hour, Page up /
 * Page down by more, the value is announced (« 14 h 30 ») and every slider is 44 px high. The end always stays after the start.
 */
export function TimeSlider({
  idp,
  range,
  onChange,
  allDay,
  onAllDay,
  allDayLabel = "Toute la journée",
}: {
  idp: string;
  range: TimeRange;
  onChange: (r: TimeRange) => void;
  allDay: boolean;
  onAllDay: (v: boolean) => void;
  /** What the checkbox that hides the sliders says (an exam: its hours are not known yet). */
  allDayLabel?: string;
}) {
  return (
    <div className="space-y-4">
      <label className="relative inline-flex">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={allDay}
          onChange={(e) => onAllDay(e.target.checked)}
        />
        <span
          style={chipRadius(3)}
          className="flex min-h-11 cursor-pointer items-center bg-background px-4 text-sm font-semibold peer-checked:bg-revio-deep peer-checked:text-white peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50"
        >
          {allDayLabel}
        </span>
      </label>
      {!allDay && (
        <div className="space-y-4 rounded-[26px] bg-background p-4">
          <output
            htmlFor={`${idp}start ${idp}end`}
            aria-live="polite"
            className="block text-center font-heading text-3xl font-extrabold tabular-nums"
          >
            {hourLabel(range.start)} <span aria-hidden>→</span>
            <span className="sr-only">à</span> {hourLabel(range.end)}
            <span className="mt-1 block text-sm font-semibold text-revio-text-readable">
              {spanLabel(range.end - range.start)}
            </span>
          </output>
          <div aria-hidden className="relative h-3 rounded-full bg-brand-soft">
            <span
              className="absolute inset-y-0 rounded-full bg-revio-deep"
              style={{
                left: `${(range.start / DAY_END) * 100}%`,
                width: `${((range.end - range.start) / DAY_END) * 100}%`,
              }}
            />
            {[6, 12, 18].map((h) => (
              <span
                key={h}
                className="absolute top-4 -translate-x-1/2 text-[10px] text-revio-text-secondary"
                style={{ left: `${(h / 24) * 100}%` }}
              >
                {h} h
              </span>
            ))}
          </div>
          <div className="space-y-1 pt-3">
            <label htmlFor={`${idp}start`} className="text-sm font-bold">
              Début
            </label>
            <input
              id={`${idp}start`}
              type="range"
              min={0}
              max={DAY_END - STEP}
              step={STEP}
              value={range.start}
              aria-valuetext={hourLabel(range.start)}
              onChange={(e) => onChange(moveStart(range, Number(e.target.value)))}
              className="h-11 w-full accent-[var(--revio-deep)]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor={`${idp}end`} className="text-sm font-bold">
              Fin
            </label>
            <input
              id={`${idp}end`}
              type="range"
              min={STEP}
              max={DAY_END}
              step={STEP}
              value={range.end}
              aria-valuetext={hourLabel(range.end)}
              onChange={(e) => onChange(moveEnd(range, Number(e.target.value)))}
              className="h-11 w-full accent-[var(--revio-deep)]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
