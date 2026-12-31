"use client";

import type { ReactNode } from "react";

/**
 * « Modifier mon objectif » on the banner: opens « Mon objectif de moyenne » lower on the page and puts the cursor in
 * the field. A Next `Link` to `#target` changed the address without the `hashchange` event the disclosure listens to,
 * so nothing happened (and a second tap, the hash being the same, did nothing either).
 */
export function GoalLink({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <a
      href="#target"
      className={className}
      onClick={(event) => {
        event.preventDefault();
        window.history.replaceState(null, "", "#target");
        window.dispatchEvent(new Event("hashchange"));
      }}
    >
      {children}
    </a>
  );
}
