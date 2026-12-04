"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { Plus, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

const ADD_HASH = "#ajouter-matiere";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/**
 * « Importer un relevé » or « Ajouter une matière »: ONE panel at a time. The address says which (`#importer`, the
 * default, or `#ajouter-matiere`), so the links of the app open the right one; the two buttons switch without
 * scrolling. The other panel is hidden, not unmounted: what was typed in it stays.
 */
export function ImportPanels({ importPanel, addPanel }: { importPanel: ReactNode; addPanel: ReactNode }) {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  const adding = hash === ADD_HASH;

  function show(next: "#importer" | typeof ADD_HASH) {
    window.history.replaceState(null, "", next);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  const choice = (active: boolean) =>
    cn(
      "inline-flex min-h-12 flex-1 items-center justify-center gap-2 px-4 text-sm font-semibold outline-none transition-[background-color,color,box-shadow] duration-200 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none sm:flex-none",
      active
        ? "bg-revio-deep text-white shadow-[0_8px_18px_rgba(51,42,143,0.25)]"
        : "text-revio-text-readable hover:bg-background/70",
    );

  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label="Que veux-tu faire ?"
        className="flex w-full gap-1 [border-radius:26px_20px_24px_22px] bg-brand-soft p-1 sm:w-fit"
      >
        <button
          type="button"
          aria-pressed={!adding}
          onClick={() => show("#importer")}
          className={cn(choice(!adding), "[border-radius:22px_16px_20px_18px/18px_22px_16px_20px]")}
        >
          <Upload className="size-4" aria-hidden /> Importer un relevé
        </button>
        <button
          type="button"
          aria-pressed={adding}
          onClick={() => show(ADD_HASH)}
          className={cn(choice(adding), "[border-radius:16px_22px_18px_20px/20px_16px_22px_18px]")}
        >
          <Plus className="size-4" aria-hidden /> Ajouter une matière
        </button>
      </div>
      <div
        hidden={adding}
        className="animate-in duration-300 fade-in slide-in-from-bottom-2 motion-reduce:animate-none"
      >
        {importPanel}
      </div>
      <div
        hidden={!adding}
        className="animate-in duration-300 fade-in slide-in-from-bottom-2 motion-reduce:animate-none"
      >
        {addPanel}
      </div>
    </div>
  );
}
