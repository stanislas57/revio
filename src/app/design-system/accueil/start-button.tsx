import Link from "next/link";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The playful « Démarrer » of the prototypes: a big round Deep Violet button with a lime play disc, a slow ring that
 * pulses around it, a press that sinks it. It is a REAL link to Focus (so it is not a fake button). The ring and the
 * pulse are CSS only and stop with `prefers-reduced-motion` and the « Réduire les animations » setting.
 */
export function StartButton({ className, label = "Démarrer" }: { className?: string; label?: string }) {
  return (
    <Link
      href="/focus"
      className={cn(
        "group relative inline-flex items-center gap-3 rounded-full bg-revio-deep py-3 pr-7 pl-3 font-heading text-lg font-bold text-white shadow-[0_10px_0_0_#1d1760,0_22px_36px_rgba(51,42,143,0.35)] transition-transform outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 motion-safe:active:translate-y-[6px] motion-safe:active:shadow-[0_4px_0_0_#1d1760,0_10px_20px_rgba(51,42,143,0.3)]",
        className,
      )}
    >
      <span
        aria-hidden
        className="relative grid size-14 place-items-center rounded-full bg-revio-lime text-revio-midnight"
      >
        <span className="absolute inset-0 rounded-full bg-revio-lime/70 [animation-duration:2.4s] motion-safe:animate-ping" />
        <Play className="relative size-7 translate-x-0.5 fill-current" />
      </span>
      {label}
    </Link>
  );
}
