import { cn } from "@/lib/utils";
import { formatAverage1 } from "../domain/format";

/**
 * A result that pops when it changes (a new key replays the short animation; off with reduced motion), with how far it
 * moved from today's value.
 */
export function ResultPop({
  value,
  before,
  className,
}: {
  value: number | null;
  before?: number | null;
  className?: string;
}) {
  const delta = value !== null && before !== null && before !== undefined ? value - before : null;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-2">
      <strong
        key={value === null ? "none" : value.toFixed(2)}
        className={cn(
          "inline-block animate-in font-heading leading-tight font-bold tabular-nums duration-300 zoom-in-90 fade-in motion-reduce:animate-none motion-reduce:transition-none",
          className,
        )}
      >
        {value === null ? "—" : formatAverage1(value)}
      </strong>
      {delta !== null && Math.abs(delta) >= 0.05 && (
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-bold tabular-nums",
            delta > 0 ? "bg-revio-lime text-revio-midnight" : "bg-revio-blush text-revio-social-text",
          )}
        >
          {delta > 0 ? "+" : "−"}
          {formatAverage1(Math.abs(delta))}
        </span>
      )}
    </span>
  );
}
