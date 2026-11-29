import { cn } from "@/lib/utils";

/**
 * The hand-drawn underline of the page titles (the design's wave): magenta, decoration only. 100 px wide on a
 * phone, 160 px from 768 px, always the same wave.
 */
export function WavyUnderline({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 14"
      aria-hidden="true"
      className={cn("h-auto w-[100px] text-revio-social md:w-[160px]", className)}
    >
      <path
        d="M2 8 C 20 1, 38 15, 58 8 S 96 1, 116 8 S 154 15, 178 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
