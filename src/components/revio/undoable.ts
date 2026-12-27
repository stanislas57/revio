"use client";

import { toast } from "sonner";
import { createUndoQueue, type Pending } from "./undo-queue";

/** How long « Annuler » stays possible (D-91). */
export const UNDO_SECONDS = 6;

const queue = createUndoQueue(UNDO_SECONDS * 1000, {
  set: (fn, ms) => window.setTimeout(fn, ms),
  clear: (h) => window.clearTimeout(h as number),
});

const toasts = new Map<string, string | number>();
let listening = false;
function listen() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  // Leaving or hiding the page commits what is pending: an un-undone deletion is never lost.
  window.addEventListener("pagehide", () => void queue.flush());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void queue.flush();
  });
}

/**
 * Hides the item at once (the caller did), shows « {message} · Annuler » for 6 s, then deletes for real. Undo or a
 * failure calls back so the item reappears; a failure also says so.
 */
export function deleteWithUndo(message: string, item: Pending): string {
  listen();
  const id = queue.add({
    ...item,
    onFailed: () => {
      item.onFailed?.();
      toast.error("La suppression n'a pas pu se faire. Rien n'a été effacé.");
    },
  });
  const toastId = toast(message, {
    duration: UNDO_SECONDS * 1000,
    action: {
      label: "Annuler",
      onClick: () => undoDeletion(id),
    },
    onDismiss: () => void queue.commitNow(id),
  });
  toasts.set(id, toastId);
  return id;
}

/** « Annuler » from anywhere (the toast, or a button where the item was). */
export function undoDeletion(id: string): void {
  const toastId = toasts.get(id);
  toasts.delete(id);
  const undone = queue.undo(id);
  if (toastId !== undefined) toast.dismiss(toastId);
  if (undone) toast.success("Rien n'a été effacé.");
  else toast("Trop tard : c'est déjà effacé.");
}
