import { SoonBadge } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";

const swatch = "h-4 w-[22px] [border-radius:9px_6px_8px_7px]";

/** What the colours of the timetable mean, always written (never a colour alone), as in the design's legend. */
export function Legend({ variant = "week" }: { variant?: "week" | "month" }) {
  if (variant === "month") {
    return (
      <ul aria-label="Légende" className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-revio-text-readable">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-3 w-[22px] rounded-[8px_6px_8px_6px] bg-revio-band" />
          Série
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="size-3.5 [border-radius:55%_45%_52%_48%] bg-[image:var(--revio-exam-gradient)]"
          />
          Contrôle
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-1.5 rounded-full bg-primary" />
          Révision prévue
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-3.5 rounded-full border-2 border-dashed border-primary" />
          Joker utilisé
          <SoonBadge />
        </li>
      </ul>
    );
  }
  return (
    <ul
      aria-label="Légende"
      className="flex flex-wrap gap-x-[18px] gap-y-2 text-[13px] text-revio-text-readable"
    >
      <li className="flex items-center gap-2">
        <span aria-hidden className={cn(swatch, "bg-revio-lilac")} />
        Cours
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className={cn(swatch, "bg-revio-deep")} />
        Révision
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className={cn(swatch, "bg-[image:var(--revio-exam-gradient)]")} />
        Contrôle
      </li>
      <li className="flex items-center gap-2">
        <span
          aria-hidden
          className={cn(
            swatch,
            "box-border border-[1.5px] border-dashed border-revio-text-secondary bg-muted",
          )}
        />
        Indisponible
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className={cn(swatch, "box-border border-2 border-dashed border-primary")} />
        Créneau suggéré
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className="h-0 w-[22px] rounded-full border-t-[3px] border-revio-social" />
        Maintenant
      </li>
    </ul>
  );
}
