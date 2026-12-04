"use client";

import { chipRadius } from "@/components/revio/organic-radius";
import {
  DAY_END,
  hourLabel,
  moveEnd,
  moveStart,
  spanLabel,
  STEP,
  type TimeRange,
} from "@/modules/agenda/domain/event-picker";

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
