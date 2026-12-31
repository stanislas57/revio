"use client";

import { useRef, useState, type ReactNode } from "react";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

/** Two taps closer than this (ms) make a double tap; a like closer than LIKE_GUARD to the last one is the same gesture. */
const DOUBLE_TAP_MS = 300;
const LIKE_GUARD_MS = 600;

/**
 * The picture of a feed post. A double tap (or double click) puts a heart on the post, like a photo network: it clicks
 * the post's own heart button, which stays the accessible way, and a big heart pops in the middle. A double tap never
 * takes the heart back; the heart pops each time all the same.
 */
export function PostVisual({
  canLike,
  className,
  children,
}: {
  canLike: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const lastLike = useRef(-Infinity);

  function like(el: HTMLElement, at: number) {
    // Touch screens may send both our own double tap and a dblclick: one like only.
    if (at - lastLike.current < LIKE_GUARD_MS) return;
    lastLike.current = at;
    el.closest("article")
      ?.querySelector<HTMLButtonElement>('button[data-reaction="heart"][aria-pressed="false"]')
      ?.click();
    setBurst((n) => n + 1);
  }

  return (
    <div
      data-post-visual
      className={cn("relative touch-manipulation select-none", className)}
      onPointerUp={(e) => {
        if (!canLike || e.pointerType === "mouse") return;
        if (e.timeStamp - lastTap.current < DOUBLE_TAP_MS) {
          lastTap.current = 0;
          like(e.currentTarget, e.timeStamp);
        } else {
          lastTap.current = e.timeStamp;
        }
      }}
      onDoubleClick={(e) => {
        if (canLike) like(e.currentTarget, e.timeStamp);
      }}
    >
      {children}
      {burst > 0 && (
        <span
          key={burst}
          aria-hidden
          data-like-burst
          className="pointer-events-none absolute inset-0 grid place-items-center"
        >
          <Heart className="revio-like-burst size-28 fill-white text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)]" />
        </span>
      )}
    </div>
  );
}
