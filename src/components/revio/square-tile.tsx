import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LinkCard } from "./link-card";

const TONES = {
  lime: "bg-revio-lime text-revio-midnight",
  blush: "bg-revio-blush text-foreground",
  lilac: "bg-revio-lilac text-foreground",
  deep: "bg-revio-deep text-white",
} as const;

/** Irregular corners, a different set for each tile (the design never repeats the same corners twice in a row). */
const RADII = [
  "[border-radius:30px_38px_32px_36px/36px_30px_38px_32px]",
  "[border-radius:38px_30px_36px_32px/32px_38px_30px_36px]",
  "[border-radius:34px_34px_40px_28px/30px_36px_34px_38px]",
  "[border-radius:32px_38px_30px_36px/38px_32px_36px_30px]",
] as const;

/**
 * A small square of the home (D-56): an icon, a short title, a big figure and one line of detail, in the design's colours,
 * the whole square leading to `href` through one link (one tab stop, named by `label`). Used in the sliding strip.
 */
export function SquareTile({
  href,
  label,
  icon: Icon,
  title,
  value,
  hint,
  tone,
  n,
  bar,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  title: string;
  value: string;
  hint: ReactNode;
  tone: keyof typeof TONES;
  n: number;
  /** A progress bar under the figure, 0 to 100 (the level). */
  bar?: { percent: number; label: string };
}) {
  return (
    <LinkCard
      href={href}
      label={label}
      className={cn("size-40 shrink-0 hover:shadow-lg sm:size-44", RADII[n % RADII.length])}
    >
      <div
        className={cn(
          "flex size-full flex-col justify-between gap-1 p-4 text-left",
          TONES[tone],
          RADII[n % RADII.length],
        )}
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
            className="block h-2 overflow-hidden rounded-full bg-black/15"
          >
            <span className="block h-full rounded-full bg-revio-deep" style={{ width: `${bar.percent}%` }} />
          </span>
        )}
        <span
          className={cn(
            "flex items-start gap-1.5 text-[11px] leading-tight",
            tone === "deep" ? "text-revio-deep-text" : "opacity-85",
          )}
        >
          {hint}
        </span>
      </div>
    </LinkCard>
  );
}
