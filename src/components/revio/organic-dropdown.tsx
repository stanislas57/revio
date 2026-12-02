"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { chipRadius } from "./organic-radius";

/**
 * An organic dropdown (D-64): a round-cornered button that opens a panel with the rest of a list, so a screen shows
 * a few items and the others are one gesture away. A real button (`aria-expanded`, `aria-controls`, at least 44 px
 * high, Enter and Space from the keyboard), not a `<details>`: the panel stays in the page and its height is animated
 * (the `grid-template-rows` trick, 0fr to 1fr). Closed, the panel is `visibility: hidden`, so nothing in it can be
 * focused or read. The animation is cut by `prefers-reduced-motion` and by `html[data-motion="reduce"]`.
 */
export function OrganicDropdown({
  label,
  hint,
  children,
  defaultOpen = false,
  index = 0,
  size = "md",
  className,
}: {
  /** Text of the button: « Toutes mes matières (7) ». */
  label: string;
  /** A short second line, e.g. what is chosen inside while the panel is closed. */
  hint?: string;
  children: ReactNode;
  defaultOpen?: boolean;
  /** Picks the irregular corners (neighbours differ). */
  index?: number;
  size?: "sm" | "md";
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const panelId = `${id}-panel`;
  return (
    <div className={cn("w-full", className)}>
      <button
        type="button"
        id={`${id}-button`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        style={chipRadius(index)}
        className={cn(
          "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 border-2 border-dashed border-primary bg-card/60 px-4 text-left font-semibold text-brand-text outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          size === "md" ? "py-2 text-base" : "py-1.5 text-sm",
        )}
      >
        <span className="min-w-0">
          <span className="block">{label}</span>
          {hint && (
            <span className="block text-sm font-normal [overflow-wrap:anywhere] text-revio-text-readable">
              {hint}
            </span>
          )}
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-5 shrink-0 transition-transform duration-300 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      <div
        id={panelId}
        role="group"
        aria-labelledby={`${id}-button`}
        className={cn(
          "grid motion-reduce:[transition:none] [html[data-motion=reduce]_&]:[transition:none]",
          // The transition of the destination state applies: opening shows the panel at once (so its field can be
          // focused right away), closing hides it only after the height has finished shrinking.
          open
            ? "visible grid-rows-[1fr] [transition:grid-template-rows_300ms_ease-out,visibility_0s_0s]"
            : "invisible grid-rows-[0fr] [transition:grid-template-rows_300ms_ease-out,visibility_0s_300ms]",
        )}
      >
        {/* The negative margin and the padding keep the focus rings of the children from being clipped. */}
        <div className="-m-1 min-h-0 overflow-hidden p-1">
          <div className="pt-3">{children}</div>
        </div>
      </div>
    </div>
  );
}
