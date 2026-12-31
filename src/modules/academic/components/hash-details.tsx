"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** A disclosure that opens itself when the address names something inside it (e.g. `/notes#target`). */
export function HashDetails({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      if (el && ref.current?.contains(el)) {
        ref.current.open = true;
        el.scrollIntoView({ block: "center" });
        // A field named by the address gets the cursor (« Modifier mon objectif »).
        if (el instanceof HTMLInputElement) el.focus({ preventScroll: true });
      }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return (
    <details ref={ref} className={className}>
      {children}
    </details>
  );
}
