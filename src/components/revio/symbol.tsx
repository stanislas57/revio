import { cn } from "@/lib/utils";

/**
 * The Revio symbol, design n° 3 « Formes » of the logo board (D-151): a deep ink square, the stem of the R as a white
 * bar, its bowl as a coral half-disc, its leg as a blue quarter-disc. Pure shapes, so it is sharp at 16 px as at
 * 512 px. `mono` is the one-colour version (no square, shapes in the current colour). Decorative by default: give a
 * `title` when the symbol is the only thing that names Revio.
 */
export const SYMBOL = {
  ink: "#14171F",
  bar: "#FFFFFF",
  coral: "#FF5A36",
  blue: "#5B8CFF",
} as const;

export function RevioSymbol({
  className,
  mono = false,
  title,
}: {
  className?: string;
  mono?: boolean;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("block shrink-0", className)}
    >
      {!mono && <rect width="100" height="100" fill={SYMBOL.ink} />}
      <rect x="25" y="20" width="19" height="60" fill={mono ? "currentColor" : SYMBOL.bar} />
      <path d="M48 20H60A15.5 15.5 0 0 1 60 51H48Z" fill={mono ? "currentColor" : SYMBOL.coral} />
      <path d="M48 55A25 25 0 0 1 73 80H48Z" fill={mono ? "currentColor" : SYMBOL.blue} />
    </svg>
  );
}
