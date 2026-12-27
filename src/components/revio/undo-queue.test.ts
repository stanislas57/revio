import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createUndoQueue } from "./undo-queue";

describe("createUndoQueue", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const queue = () =>
    createUndoQueue(6000, { set: (fn, ms) => setTimeout(fn, ms), clear: (h) => clearTimeout(h as number) });

  it("calls the server only after the delay", async () => {
    const q = queue();
    const commit = vi.fn(async () => ({ ok: true }));
    q.add({ commit });
    await vi.advanceTimersByTimeAsync(5999);
    expect(commit).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(commit).toHaveBeenCalledOnce();
    expect(q.size()).toBe(0);
  });

  it("« Annuler » before the delay: nothing is ever deleted", async () => {
    const q = queue();
    const commit = vi.fn(async () => ({ ok: true }));
    const onUndo = vi.fn();
    const id = q.add({ commit, onUndo });
    expect(q.undo(id)).toBe(true);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(commit).not.toHaveBeenCalled();
    expect(onUndo).toHaveBeenCalledOnce();
    // Too late once it ran.
    const id2 = q.add({ commit });
    await vi.advanceTimersByTimeAsync(6000);
    expect(q.undo(id2)).toBe(false);
  });

  it("a failed deletion brings the item back", async () => {
    const q = queue();
    const onFailed = vi.fn();
    q.add({ commit: async () => ({ ok: false }), onFailed });
    q.add({
      commit: async () => {
        throw new Error("network");
      },
      onFailed,
    });
    await vi.advanceTimersByTimeAsync(6000);
    expect(onFailed).toHaveBeenCalledTimes(2);
  });

  it("leaving the page runs what is pending, once", async () => {
    const q = queue();
    const commit = vi.fn(async () => ({ ok: true }));
    q.add({ commit });
    q.add({ commit });
    await q.flush();
    expect(commit).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(6000);
    expect(commit).toHaveBeenCalledTimes(2);
  });

  it("closing the toast runs it at once", async () => {
    const q = queue();
    const commit = vi.fn(async () => ({ ok: true }));
    const id = q.add({ commit });
    await q.commitNow(id);
    expect(commit).toHaveBeenCalledOnce();
  });
});
