/**
 * Deletions that can be undone (D-91): the server call waits `delayMs`; « Annuler » before then cancels it and nothing
 * was ever deleted. Leaving the page commits what is pending, so a deletion the person did not undo is never lost.
 * No React, no DOM here: the toast and the page listeners are plugged in by undoable.ts.
 */

export type Pending = {
  /** Runs the real deletion; its failure is reported to `onFailed`. */
  commit: () => Promise<{ ok: boolean }>;
  /** Called when the deletion is undone (the item comes back). */
  onUndo?: () => void;
  /** Called when the server refused or failed (the item comes back too). */
  onFailed?: () => void;
};

type Timers = {
  set: (fn: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
};

export function createUndoQueue(delayMs: number, timers: Timers) {
  const pending = new Map<string, { item: Pending; handle: unknown }>();
  let next = 0;

  async function run(id: string) {
    const entry = pending.get(id);
    if (!entry) return;
    pending.delete(id);
    timers.clear(entry.handle);
    let ok = false;
    try {
      ok = (await entry.item.commit()).ok;
    } catch {
      ok = false;
    }
    if (!ok) entry.item.onFailed?.();
  }

  return {
    /** Schedules a deletion; returns its id. */
    add(item: Pending): string {
      const id = `u${next++}`;
      pending.set(id, { item, handle: timers.set(() => void run(id), delayMs) });
      return id;
    },
    /** « Annuler »: true when it was still pending (nothing deleted). */
    undo(id: string): boolean {
      const entry = pending.get(id);
      if (!entry) return false;
      pending.delete(id);
      timers.clear(entry.handle);
      entry.item.onUndo?.();
      return true;
    },
    /** Runs one deletion now (the toast was closed). */
    commitNow(id: string): Promise<void> {
      return run(id);
    },
    /** Runs every pending deletion now (the page is being left). */
    flush(): Promise<void> {
      return Promise.all([...pending.keys()].map(run)).then(() => undefined);
    },
    size(): number {
      return pending.size;
    },
  };
}
