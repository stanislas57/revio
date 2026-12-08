import { Users } from "lucide-react";
import { GROUP_EMOJIS, type GroupEmoji } from "../domain/groups";

const CHIP =
  "flex size-11 cursor-pointer items-center justify-center rounded-2xl border-[1.5px] border-revio-lilac-line bg-card text-xl transition-[translate,background-color,border-color] duration-200 peer-checked:border-primary peer-checked:bg-brand-soft peer-checked:ring-2 peer-checked:ring-primary/40 peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0";

/**
 * The emoji of a group, from the closed list (radio buttons, one name each for screen readers). « Aucun » keeps the
 * default icon. `name` must be unique in the page.
 */
export function GroupEmojiPicker({
  name,
  value,
  onChange,
  legend = "Emoji du groupe",
}: {
  name: string;
  value: GroupEmoji | null;
  onChange: (emoji: GroupEmoji | null) => void;
  legend?: string;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        <label className="relative">
          <input
            type="radio"
            name={name}
            className="peer sr-only"
            checked={value === null}
            onChange={() => onChange(null)}
            aria-label="Aucun emoji"
          />
          <span aria-hidden className={CHIP}>
            <Users className="size-5 text-brand-text" />
          </span>
        </label>
        {GROUP_EMOJIS.map(({ emoji, label }) => (
          <label key={emoji} className="relative">
            <input
              type="radio"
              name={name}
              className="peer sr-only"
              checked={value === emoji}
              onChange={() => onChange(emoji)}
              aria-label={label}
            />
            <span aria-hidden className={CHIP}>
              {emoji}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The round badge of a group: its emoji, or the default icon. Decorative (the group's name is said next to it). */
export function GroupBadge({ emoji, className }: { emoji: GroupEmoji | null; className?: string }) {
  return (
    <span
      aria-hidden
      data-group-badge
      className={
        className ??
        "grid size-11 shrink-0 place-items-center [border-radius:58%_42%_50%_50%/46%_56%_44%_54%] bg-[linear-gradient(135deg,#7b2ff7,#2563eb)] text-white"
      }
    >
      {emoji ? <span className="text-2xl leading-none">{emoji}</span> : <Users className="size-5" />}
    </span>
  );
}
