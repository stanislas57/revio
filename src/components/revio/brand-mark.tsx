import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * The logo of the design: a ring that is part filled (violet to magenta) around an "R", and the word "Revio" in
 * Space Grotesk. `tone="dark"` is for Deep Violet surfaces (white word, a lighter ring track); `light` for white
 * ones. The ring is decoration: the word is the accessible name.
 */
export function BrandMark({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const id = useId();
  const gradient = `brand-${id.replace(/:/g, "")}`;
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg width="40" height="40" viewBox="0 0 72 72" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7B2FF7" />
            <stop offset="1" stopColor="#E11D8F" />
          </linearGradient>
        </defs>
        <circle
          cx="36"
          cy="36"
          r="30"
          fill="none"
          stroke={tone === "dark" ? "rgba(255,255,255,0.22)" : "var(--revio-primary-light)"}
          strokeWidth="9"
        />
        <circle
          cx="36"
          cy="36"
          r="30"
          fill="none"
          stroke={`url(#${gradient})`}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray="141 189"
          transform="rotate(-90 36 36)"
        />
        <text
          x="36"
          y="46"
          textAnchor="middle"
          fontFamily="var(--font-space), sans-serif"
          fontWeight="700"
          fontSize="30"
          fill={tone === "dark" ? "#FFFFFF" : "var(--revio-text)"}
        >
          R
        </text>
      </svg>
      <span
        className={cn(
          "font-heading text-2xl leading-none font-bold tracking-[-0.02em]",
          tone === "dark" ? "text-white" : "text-foreground",
        )}
      >
        Revio
      </span>
    </span>
  );
}
