"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { awayMessage, awaySeconds } from "../domain/engaged";

type WakeLockSentinelLike = {
  release: () => Promise<void>;
  addEventListener: (t: "release", l: () => void) => void;
};
type WakeLockLike = { request: (type: "screen") => Promise<WakeLockSentinelLike> };

/**
 * « Focus engagé » (D-68) while a session runs, in the browser only:
 * - keeps the screen on (Screen Wake Lock) where it exists, and says so, so the person can trust or not;
 * - when the tab comes back after being hidden, gives a kind message with the time spent away (never an XP penalty).
 * Nothing leaves the device. The wake lock is released when the session ends or the component goes away.
 */
export function useFocusGuard(active: boolean): {
  screenKeptOn: boolean;
  awayMessage: string | null;
  dismiss: () => void;
} {
  const [screenKeptOn, setScreenKeptOn] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const leftAt = useRef<number | null>(null);
  const sentinel = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const wakeLock = (navigator as Navigator & { wakeLock?: WakeLockLike }).wakeLock;

    async function acquire() {
      if (!wakeLock || document.visibilityState !== "visible" || sentinel.current) return;
      try {
        const lock = await wakeLock.request("screen");
        if (cancelled) {
          void lock.release();
          return;
        }
        sentinel.current = lock;
        setScreenKeptOn(true);
        lock.addEventListener("release", () => {
          sentinel.current = null;
          if (!cancelled) setScreenKeptOn(false);
        });
      } catch {
        // Refused (low battery, not allowed): the session works as usual, the screen may turn off.
        setScreenKeptOn(false);
      }
    }

    function onVisibility() {
      if (document.visibilityState === "hidden") {
        leftAt.current = Date.now();
        return;
      }
      if (leftAt.current !== null) {
        setMessage(awayMessage(awaySeconds(leftAt.current, Date.now())));
        leftAt.current = null;
      }
      void acquire(); // the browser drops the lock when the tab is hidden: ask again on return
    }

    void acquire();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      const lock = sentinel.current;
      sentinel.current = null;
      if (lock) void lock.release().catch(() => {});
      setScreenKeptOn(false);
    };
  }, [active]);

  const dismiss = useCallback(() => setMessage(null), []);
  return { screenKeptOn, awayMessage: message, dismiss };
}
