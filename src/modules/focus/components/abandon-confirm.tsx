"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { ABANDON_WARNING, TOO_SHORT_WARNING } from "../domain/stakes";

/**
 * « Arrêter » asks first (D-66): what is lost (the XP of THIS session) and what is not (everything else). The safe
 * choice, « Continuer », comes first and has the focus. Shown in place of the buttons, in the full screen as in the
 * normal panel (no second dialog on top of the first).
 */
export function AbandonConfirm({
  xp,
  busy,
  onKeep,
  onAbandon,
  tone = "light",
  kind = "abandon",
}: {
  /** XP at stake: the estimate of the session so far. */
  xp: number;
  busy: boolean;
  onKeep: () => void;
  onAbandon: () => void;
  /** `dark` on the full-screen gradient. */
  tone?: "light" | "dark";
  /** `short`: a free session under the minimum. It is still finished and recorded, it just earns nothing. */
  kind?: "abandon" | "short";
}) {
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => keep.current?.focus(), []);
  const dark = tone === "dark";
  const base =
    "min-h-11 flex-1 rounded-full px-5 text-sm font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 disabled:opacity-60";
  return (
    <div role="alertdialog" aria-labelledby="abandon-title" className="flex w-full max-w-sm flex-col gap-3">
      <p
        id="abandon-title"
        className={cn("text-base font-semibold", dark ? "text-white" : "text-foreground")}
      >
        {kind === "short" ? TOO_SHORT_WARNING : ABANDON_WARNING}
        {kind === "abandon" && xp > 0 && (
          <span className="block text-sm font-normal">XP en jeu : +{xp}.</span>
        )}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          ref={keep}
          type="button"
          disabled={busy}
          onClick={onKeep}
          className={cn(base, dark ? "bg-white text-revio-midnight" : "bg-revio-deep text-white")}
        >
          Continuer
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onAbandon}
          className={cn(
            base,
            "border-2",
            dark
              ? "border-white/70 bg-white/10 text-white"
              : "border-revio-lilac-line bg-card text-foreground",
          )}
        >
          {kind === "short" ? "Terminer quand même" : "Abandonner"}
        </button>
      </div>
    </div>
  );
}
