"use client";

import type { EveningProgress } from "../domain/evening-progress";

/** The organised evening of this tab (D-118): in sessionStorage only, never sent to the server. */
const KEY = "revio:evening";

/** The stored plan as text (a stable value, for `useSyncExternalStore`). */
export function readEveningText(): string | null {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function parseEvening(text: string | null): unknown {
  try {
    return text ? (JSON.parse(text) as unknown) : null;
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();
/** Subscribes to changes of the plan made in this tab. */
export function subscribeEvening(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}
const notify = () => listeners.forEach((l) => l());

export function saveEvening(progress: EveningProgress): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Private mode or full storage: the evening still starts, without the next step.
  }
  notify();
}

export function clearEvening(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
  notify();
}
