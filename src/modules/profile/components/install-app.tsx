"use client";

import { useSyncExternalStore, useState } from "react";
import { ChevronRight, Share, X } from "lucide-react";
import { installWay, type InstallWay } from "../domain/install";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// The browser offers its install button once, early: it is kept here for the whole visit.
let deferred: PromptEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as PromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installedNow = true;
    notify();
  });
}

const DISMISS_KEY = "revio-install-dismissed";

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readWay(): InstallWay {
  if (installedNow) return "installed";
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return installWay({ standalone, userAgent: navigator.userAgent, hasPrompt: deferred !== null });
}

function readDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * « Revio sur ton écran d'accueil » (D-137). `row`: one line of the Today shortcuts, shown once there is a first session
 * and until it is dismissed. `settings`: the Profil part, always there. Nothing is installed without a tap: on Android
 * it is the browser's own window, on iPhone the two steps of the Share menu.
 */
export function InstallApp({ variant }: { variant: "row" | "settings" }) {
  const way = useSyncExternalStore(subscribe, readWay, () => "none" as const);
  const dismissedStored = useSyncExternalStore(subscribe, readDismissed, () => true);
  const [dismissed, setDismissed] = useState(false);
  const [steps, setSteps] = useState(false);

  const install = async () => {
    if (way === "prompt" && deferred) {
      const event = deferred;
      deferred = null;
      await event.prompt();
      notify();
      return;
    }
    setSteps((s) => !s);
  };
  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {}
    setDismissed(true);
  };

  const howTo =
    way === "ios-other" ? (
      <p className="text-sm text-revio-text-readable">
        Sur iPhone, ouvre Revio dans <strong>Safari</strong>, puis touche Partager et « Sur l&apos;écran
        d&apos;accueil ».
      </p>
    ) : (
      <ol className="list-decimal space-y-1 pl-5 text-sm text-revio-text-readable">
        <li>
          Touche <Share aria-label="Partager" className="inline size-4 align-text-bottom" /> en bas de Safari.
        </li>
        <li>Choisis « Sur l&apos;écran d&apos;accueil », puis « Ajouter ».</li>
      </ol>
    );

  if (variant === "settings") {
    return (
      <div className="space-y-3">
        {way === "installed" ? (
          <p className="text-sm text-revio-text-readable">Revio est déjà sur ton écran d&apos;accueil. ✓</p>
        ) : way === "none" ? (
          <p className="text-sm text-revio-text-readable">
            Sur ton téléphone, ouvre Revio dans ton navigateur : il te proposera de l&apos;ajouter à ton écran
            d&apos;accueil. Sur iPhone, c&apos;est aussi ce qui permet de recevoir le rappel du jour.
          </p>
        ) : (
          <>
            <p className="text-sm text-revio-text-readable">
              Revio s&apos;ouvre alors en plein écran, comme une appli. Sur iPhone, c&apos;est aussi ce qui
              permet de recevoir le rappel du jour.
            </p>
            {way === "prompt" ? (
              <button
                type="button"
                onClick={() => void install()}
                className="min-h-11 rounded-full bg-revio-lime px-5 font-heading font-bold text-revio-midnight outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
              >
                Ajouter Revio à mon écran d&apos;accueil
              </button>
            ) : (
              howTo
            )}
          </>
        )}
      </div>
    );
  }

  if (way === "installed" || way === "none" || dismissedStored || dismissed) return null;
  return (
    <div className="py-1">
      <div className="flex min-h-14 items-center gap-3">
        <button
          type="button"
          onClick={() => void install()}
          aria-expanded={way === "prompt" ? undefined : steps}
          aria-label="Mets Revio sur ton écran d'accueil : en plein écran, comme une appli"
          className="flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
        >
          <span aria-hidden className="text-2xl">
            📲
          </span>
          <span className="min-w-0 flex-1 font-heading text-sm font-extrabold">
            Mets Revio sur ton écran
            <span className="block font-sans text-xs font-medium text-revio-text-readable">
              Plein écran, comme une appli
            </span>
          </span>
          <ChevronRight
            aria-hidden
            className={`size-5 text-revio-text-readable transition-transform ${steps ? "rotate-90" : ""}`}
          />
        </button>
        {/* A line between the arrow and the cross, so one is never touched for the other. */}
        <span aria-hidden className="h-7 w-px shrink-0 bg-[#c9e8dc] dark:bg-[#1d4a42]" />
        <button
          type="button"
          onClick={dismiss}
          aria-label="Ne plus proposer d'ajouter Revio à l'écran d'accueil"
          className="grid size-11 shrink-0 place-items-center rounded-full text-revio-text-readable outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/50"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      {steps && <div className="pb-3 pl-[44px]">{howTo}</div>}
    </div>
  );
}
