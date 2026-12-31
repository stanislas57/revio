"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The square « picture » of a feed post. A double tap sends the bravo (it clicks the post's own Bravo button, which
 * stays the accessible way) and a big heart pops once; nothing happens on one's own post or once the bravo is sent.
 */
export function PostVisual({
  canCheer,
  className,
  children,
}: {
  canCheer: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [burst, setBurst] = useState(0);
  return (
    <div
      data-post-visual
      className={cn("relative select-none", canCheer && "cursor-pointer", className)}
      onDoubleClick={(e) => {
        if (!canCheer) return;
        const bravo = e.currentTarget
          .closest("article")
          ?.querySelector<HTMLButtonElement>('button[data-bravo][aria-pressed="false"]');
        bravo?.click();
        setBurst((n) => n + 1);
      }}
    >
      {children}
      {burst > 0 && (
        <span
          key={burst}
          aria-hidden
          className="pointer-events-none absolute inset-0 grid animate-out place-items-center text-8xl duration-700 fade-out zoom-out-150 motion-reduce:hidden"
          style={{ animationFillMode: "forwards" }}
        >
          💜
        </span>
      )}
    </div>
  );
}
