import { cn } from "@/lib/utils";
import { RevioSymbol } from "./symbol";

/**
 * The Revio logo (D-151): the « Formes » symbol and the word « revio » in heavy, tight type. The symbol follows the
 * size of the text (`className`, text-*); the word is the accessible name.
 */
export function RevioLogo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-[0.3em] font-heading leading-none font-black tracking-[-0.05em]",
        className,
      )}
    >
      <RevioSymbol className="size-[1.05em] dark:outline dark:outline-1 dark:outline-white/20" />
      revio
    </span>
  );
}
