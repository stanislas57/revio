"use client";

import { Check } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import { Select, SelectContent, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { subjectEmoji, tileHue } from "../domain/subject-look";

export type PickerSubject = {
  id: string;
  name: string;
  /** A short line under the name (« moy. 12,5 · coef. 2 », « suggérée »…). Not repeated in the closed field. */
  hint?: string;
  /** Its place in « Mes matières », so it keeps the colour of its tile; defaults to its place in this list. */
  hue?: number;
  /** Replaces the emoji found from the name (e.g. ✏️ for « Autre (à écrire) »). */
  emoji?: string;
};

/** Radix forbids an empty value: « no subject » travels as this. */
const NONE = "__none__";

const TRIGGER = {
  soft: "border-2 border-primary/35 bg-brand-soft text-brand-text hover:border-primary dark:border-revio-lilac-line dark:bg-revio-deep/50 dark:text-white [&>svg]:text-primary! [&>svg]:opacity-100! dark:[&>svg]:text-white!",
  violet:
    "border-2 border-white/45 bg-white/15 text-white hover:bg-white/25 focus-visible:border-revio-lime focus-visible:ring-white/50 dark:bg-white/15 dark:hover:bg-white/25 [&>svg]:text-white! [&>svg]:opacity-100!",
} as const;

/**
 * The subject dropdown of Revio (D-103): each subject on a line in the colour of its tile, with its emoji, and a hint
 * when given. Used wherever a subject is picked (Réviser, Et si j'avais…, simulators, exams). `none` adds a first line
 * for « no subject » (value ""). Keyboard and screen readers: the Radix listbox (arrows, type-ahead, Enter, Escape).
 */
export function SubjectPicker({
  id,
  label,
  subjects,
  value,
  onValueChange,
  tone = "soft",
  none,
  placeholder = "Choisis une matière",
  className,
}: {
  id?: string;
  /** The accessible name when no visible <label htmlFor={id}> names the field. */
  label?: string;
  subjects: readonly PickerSubject[];
  value: string;
  onValueChange: (id: string) => void;
  tone?: keyof typeof TRIGGER;
  none?: { label: string; hint?: string };
  placeholder?: string;
  className?: string;
}) {
  const current = value === "" ? (none ? NONE : undefined) : value;
  return (
    <Select value={current} onValueChange={(v) => onValueChange(v === NONE ? "" : v)}>
      <SelectTrigger
        id={id}
        aria-label={label}
        className={cn(
          "h-12! w-full rounded-xl px-3.5 font-heading text-base font-bold shadow-none",
          TRIGGER[tone],
          className,
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent
        position="popper"
        sideOffset={6}
        className="max-h-[min(22rem,var(--radix-select-content-available-height))] rounded-2xl border-revio-lilac-line p-1 shadow-[0_18px_40px_-18px_rgba(51,42,143,0.55)]"
      >
        {none && (
          <Line value={NONE} name={none.label} emoji="🌱" hint={none.hint} hue={{ bg: "", fg: "" }} plain />
        )}
        {subjects.map((s, i) => {
          const hue = tileHue(s.hue ?? i);
          return (
            <Line
              key={s.id}
              value={s.id}
              name={s.name}
              emoji={s.emoji ?? subjectEmoji(s.name)}
              hint={s.hint}
              hue={{ bg: hue.bg, fg: hue.fg, bgDark: hue.bgDark, fgDark: hue.fgDark }}
            />
          );
        })}
      </SelectContent>
    </Select>
  );
}

function Line({
  value,
  name,
  emoji,
  hint,
  hue,
  plain = false,
}: {
  value: string;
  name: string;
  emoji: string;
  hint?: string;
  hue: { bg: string; fg: string; bgDark?: string; fgDark?: string };
  plain?: boolean;
}) {
  return (
    <SelectPrimitive.Item
      value={value}
      className={cn(
        "relative my-1 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl py-1.5 pr-9 pl-1.5 outline-none select-none data-[highlighted]:ring-2 data-[highlighted]:ring-current data-[state=checked]:font-bold",
        plain
          ? "bg-muted text-foreground"
          : "bg-(--hue-bg) text-(--hue-fg) dark:bg-(--hue-bg-dark) dark:text-(--hue-fg-dark)",
      )}
      style={
        plain
          ? undefined
          : ({
              "--hue-bg": hue.bg,
              "--hue-fg": hue.fg,
              "--hue-bg-dark": hue.bgDark,
              "--hue-fg-dark": hue.fgDark,
            } as React.CSSProperties)
      }
    >
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/75 text-lg leading-none dark:bg-black/25"
      >
        {emoji}
      </span>
      <span className="min-w-0 flex-1">
        <SelectPrimitive.ItemText>
          {/* Shown in the closed field only: the open list has the emoji in its square. */}
          <span aria-hidden className="mr-1.5 in-data-[slot=select-content]:hidden">
            {emoji}
          </span>
          {name}
        </SelectPrimitive.ItemText>
        {hint && <span className="block text-xs font-medium opacity-90">{hint}</span>}
      </span>
      <SelectPrimitive.ItemIndicator className="absolute right-3">
        <Check className="size-4" aria-hidden />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}
