"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/**
 * One row of the Profil settings list (D-63): a title and a short hint, the form opens on tap. The address
 * `/profil#<id>` (or the id of anything inside the row, such as `#ecole`) opens the row and scrolls to it, so the
 * links that already point to a setting keep working.
 */
export function SettingsFold({
  id,
  title,
  hint,
  plain = false,
  children,
}: {
  id: string;
  title: ReactNode;
  hint?: string;
  /** A row of a bigger card (no border of its own), as in the Profil groups (D-136). */
  plain?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const openIfTargeted = () => {
      const target = window.location.hash.slice(1);
      const row = ref.current;
      if (!target || !row) return;
      const el = document.getElementById(decodeURIComponent(target));
      if (el && row.contains(el)) {
        row.open = true;
        el.scrollIntoView();
      }
    };
    openIfTargeted();
    window.addEventListener("hashchange", openIfTargeted);
    return () => window.removeEventListener("hashchange", openIfTargeted);
  }, []);

  return (
    <details
      ref={ref}
      id={id}
      className={
        plain
          ? "group scroll-mt-20"
          : "group scroll-mt-20 [border-radius:26px_22px_28px_24px/24px_28px_22px_26px] border bg-card"
      }
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block text-base font-bold">{title}</span>
          {hint && <span className="block text-sm text-revio-text-readable">{hint}</span>}
        </span>
        <ChevronDown
          className="size-5 shrink-0 text-revio-text-readable transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="space-y-6 px-5 pt-1 pb-5">{children}</div>
    </details>
  );
}
