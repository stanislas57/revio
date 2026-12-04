"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { CelebrationKind } from "./celebration";
import { celebrate } from "./confetti";

const PREFIX = "revio-celebrated:";

/** True the first time `key` is seen in `storage`; storage errors (private mode) count as a first time. */
function firstTime(storage: "session" | "device", key: string): boolean {
  try {
    const store = storage === "device" ? window.localStorage : window.sessionStorage;
    if (store.getItem(PREFIX + key) !== null) return false;
    store.setItem(PREFIX + key, "1");
  } catch {
    // Without storage the celebration may replay on reload: acceptable.
  }
  return true;
}

/**
 * Celebrates once when it appears (D-78): wraps what was accomplished (a session recap, a reached goal) and plays
 * the burst from it, with a short pulse and glow. `onceKey` stops a reload from celebrating the same thing again:
 * per tab by default, per device with `remember="device"` (a goal reached is celebrated once).
 */
export function CelebrateOnMount({
  kind,
  onceKey,
  remember = "session",
  className,
  children,
}: {
  kind: CelebrationKind;
  onceKey: string;
  remember?: "session" | "device";
  className?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!firstTime(remember, `${kind}:${onceKey}`)) return;
    void celebrate({ kind, element: ref.current });
  }, [kind, onceKey, remember]);
  return (
    <div ref={ref} data-celebrate={kind} className={cn("rounded-[inherit]", className)}>
      {children}
    </div>
  );
}
