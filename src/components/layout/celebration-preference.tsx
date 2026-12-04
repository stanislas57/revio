"use client";

import { useSyncExternalStore } from "react";
import { CELEBRATIONS_STORAGE_KEY } from "@/components/revio/celebration";
import { cn } from "@/lib/utils";

/**
 * « Célébrations » (D-78): a device preference (localStorage) that turns off the confetti, pulse and glow played when
 * a step is accomplished. Reduced motion (system or « Réduire les animations ») already turns them off.
 */

const EVENT = "revio-celebrations-change";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readOn(): boolean {
  try {
    return localStorage.getItem(CELEBRATIONS_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setCelebrations(on: boolean) {
  try {
    if (on) localStorage.removeItem(CELEBRATIONS_STORAGE_KEY);
    else localStorage.setItem(CELEBRATIONS_STORAGE_KEY, "off");
  } catch {
    // Private mode or blocked storage: nothing to remember.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function CelebrationToggle({ className }: { className?: string }) {
  const on = useSyncExternalStore(subscribe, readOn, () => true);
  return (
    <div className={cn("flex flex-col items-center gap-2 text-center", className)}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-describedby="celebrations-hint"
        onClick={() => setCelebrations(!on)}
        className="inline-flex min-h-11 items-center gap-3 [border-radius:18px_22px_16px_20px/20px_16px_22px_18px] border bg-card px-4 font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.98] motion-reduce:active:scale-100"
      >
        <span
          aria-hidden
          className={cn(
            "relative h-6 w-11 rounded-full transition-colors",
            on ? "bg-primary" : "bg-muted-foreground/40",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]",
              on ? "left-[1.375rem]" : "left-0.5",
            )}
          />
        </span>
        Célébrations
      </button>
      <p id="celebrations-hint" className="text-sm text-muted-foreground">
        Confettis et petit éclat quand tu termines une séance, ajoutes une note ou atteins un objectif, sur
        cet appareil.
      </p>
    </div>
  );
}
