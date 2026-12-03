"use client";

import { cn } from "@/lib/utils";

/**
 * The « focus engagé » messages (D-68): what Revio does (screen kept on) and what it noticed (you were away). A calm
 * line, never an alarm and never a penalty. `tone="dark"` on the full-screen gradient.
 */
export function FocusGuardNotice({
  screenKeptOn,
  awayMessage,
  onDismiss,
  tone = "light",
}: {
  screenKeptOn: boolean;
  awayMessage: string | null;
  onDismiss: () => void;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-2 text-center">
      {awayMessage && (
        <div
          role="status"
          className={cn(
            "flex w-full flex-col items-center gap-2 [border-radius:22px_18px_24px_20px] px-4 py-3 text-base font-semibold",
            dark ? "bg-white/15 text-white" : "bg-revio-lilac text-foreground",
          )}
        >
          <p>{awayMessage}</p>
          <button
            type="button"
            onClick={onDismiss}
            className={cn(
              "min-h-11 rounded-full px-5 text-sm font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
              dark ? "bg-white text-revio-midnight" : "bg-revio-deep text-white",
            )}
          >
            C&apos;est noté
          </button>
        </div>
      )}
      {screenKeptOn && (
        <p className={cn("text-sm", dark ? "text-white" : "text-revio-text-readable")}>
          Écran maintenu allumé pendant la séance.
        </p>
      )}
    </div>
  );
}
