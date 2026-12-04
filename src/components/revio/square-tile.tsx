import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { bandGradient } from "./band-gradient";
import { LinkCard } from "./link-card";

/** Irregular corners, a different set for each tile (the design never repeats the same corners twice in a row). */
const RADII = [
  "[border-radius:30px_38px_32px_36px/36px_30px_38px_32px]",
  "[border-radius:38px_30px_36px_32px/32px_38px_30px_36px]",
  "[border-radius:34px_34px_40px_28px/30px_36px_34px_38px]",
  "[border-radius:32px_38px_30px_36px/38px_32px_36px_30px]",
] as const;

/**
 * A small square of the home (D-56): an icon, a short title, a big figure and one line of detail, in the design's colours,
 * the whole square leading to `href` through one link (one tab stop, named by `label`). Used in the sliding strip. Each
 * square is its slice of the violet-to-blue band (D-75), `n` its place among the `count` squares.
 */
export function SquareTile({
  href,
  label,
  icon: Icon,
  title,
  value,
  hint,
  n,
  count = 4,
  bar,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  title: string;
  value: string;
  hint: ReactNode;
  n: number;
  /** How many squares share the band (the strip of the home has four). */
  count?: number;
  /** A progress bar under the figure, 0 to 100 (the level). */
  bar?: { percent: number; label: string };
}) {
  return (
    <LinkCard
      href={href}
      label={label}
      className={cn(
        "size-40 shrink-0 hover:shadow-[0_14px_30px_rgba(80,60,240,0.3)] sm:size-44",
        RADII[n % RADII.length],
      )}
    >
      <div
        className={cn(
          "flex size-full flex-col justify-between gap-1 p-4 text-left text-white",
          RADII[n % RADII.length],
        )}
        style={{ backgroundImage: bandGradient(n, count) }}
      >
        <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide uppercase">
          <Icon className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 break-words">{title}</span>
        </span>
        <span className="font-heading text-3xl leading-none font-extrabold tabular-nums">{value}</span>
        {bar && (
          <span
            role="progressbar"
            aria-label={bar.label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={bar.percent}
            className="block h-2 overflow-hidden rounded-full bg-white/25"
          >
            <span className="block h-full rounded-full bg-white" style={{ width: `${bar.percent}%` }} />
          </span>
        )}
        <span className="flex items-start gap-1.5 text-[11px] leading-tight text-white/90">{hint}</span>
      </div>
    </LinkCard>
  );
}
