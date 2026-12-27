import type { ComponentProps } from "react";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

/**
 * The shadcn native select in Revio's colours (D-96): never a plain white box. `soft` on a light card (lilac, violet
 * text), `violet` on the violet cards (translucent white, white text). The arrow takes the text colour.
 */
const TONES = {
  soft: {
    select:
      "border-2 border-primary/35 bg-brand-soft font-heading font-bold text-brand-text shadow-none hover:border-primary dark:border-revio-lilac-line dark:bg-revio-deep/50 dark:text-white dark:hover:bg-revio-deep/70",
    icon: "[&_[data-slot=native-select-icon]]:text-primary [&_[data-slot=native-select-icon]]:opacity-100 dark:[&_[data-slot=native-select-icon]]:text-white",
  },
  violet: {
    select:
      "border-2 border-white/45 bg-white/15 font-heading font-bold text-white shadow-none hover:bg-white/25 focus-visible:border-revio-lime focus-visible:ring-white/50 dark:bg-white/15 dark:hover:bg-white/25",
    icon: "[&_[data-slot=native-select-icon]]:text-white [&_[data-slot=native-select-icon]]:opacity-100",
  },
} as const;

export function ThemedSelect({
  tone = "soft",
  className,
  ...props
}: ComponentProps<typeof NativeSelect> & { tone?: keyof typeof TONES }) {
  return (
    <div className={cn("w-full", TONES[tone].icon)}>
      <NativeSelect className={cn("h-12 text-base", TONES[tone].select, className)} {...props} />
    </div>
  );
}
