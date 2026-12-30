"use client";

// Inspiration : Animate UI — Motion Highlight / Tabs (MIT) · implémentation originale pour Revio
import Link from "next/link";
import { Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = {
  href: string;
  label: string;
  Icon: LucideIcon;
  /** A shorter label shown below 360 px when the label does not fit (« Auj. »); the label stays the link's name. */
  shortLabel?: string;
  /** A count read with the label (« 3 nouveaux »), shown as a small pill on the icon. */
  badge?: number;
};

/**
 * The bottom bar of the design, the only menu of the app on every screen (D-73): a floating Deep Violet pill with the
 * irregular corners of the design, the tabs shared evenly on both sides of the raised violet-to-magenta « Réviser » blob
 * (Focus). Every tab shows its icon and its name; the current one sits on a lighter violet. The caller places it
 * (`fixed` at the bottom in the app shell, centred and at most 560 px wide on a large screen).
 */
export function MobileDock({
  items,
  activeHref,
  reviseHref,
  reviseActive = false,
  splitAt,
  className,
}: {
  /** The tabs: the first `splitAt` before the central button (half of them by default), the rest after it. */
  items: readonly NavItem[];
  activeHref: string;
  reviseHref: string;
  /** The revise button leads to the current page: marks it `aria-current`. */
  reviseActive?: boolean;
  splitAt?: number;
  className?: string;
}) {
  const half = splitAt ?? Math.ceil(items.length / 2);
  const tab = (item: NavItem) => {
    const active = item.href === activeHref;
    return (
      <li key={item.href} className="flex min-w-0 justify-center">
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          aria-label={item.shortLabel ? item.label : undefined}
          className={cn(
            "relative flex min-h-12 w-full max-w-[84px] flex-col items-center justify-center gap-0.5 px-0.5 py-1.5 text-[11px] leading-tight tracking-[-0.01em] transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-white/70 motion-reduce:transition-none",
            "[border-radius:20px_15px_19px_17px]",
            active
              ? "bg-revio-deep-soft font-semibold text-white"
              : "font-medium text-revio-deep-text hover:bg-white/10 hover:text-white",
          )}
        >
          <item.Icon className="size-5 shrink-0" aria-hidden />
          {item.shortLabel ? (
            // The short label is CSS content (not in the page text); the link keeps the full name (aria-label).
            <span
              data-short={item.shortLabel}
              className="max-w-full truncate max-[359px]:text-[0px] max-[359px]:after:text-[11px] max-[359px]:after:content-[attr(data-short)]"
            >
              {item.label}
            </span>
          ) : (
            <span className="max-w-full truncate">{item.label}</span>
          )}
          {item.badge ? (
            <span className="absolute top-0.5 right-[calc(50%-20px)] min-w-4 rounded-pill bg-revio-social-text px-1 text-center text-[10px] leading-4 font-bold text-white">
              {item.badge}
              <span className="sr-only"> nouveau{item.badge > 1 ? "x" : ""}</span>
            </span>
          ) : null}
        </Link>
      </li>
    );
  };
  return (
    <nav
      aria-label="Navigation principale"
      className={cn(
        "[border-radius:30px_24px_28px_26px/26px_30px_24px_28px] bg-revio-deep px-1 pt-1.5 pb-2 shadow-[0_12px_30px_rgba(10,55,52,0.3)] sm:px-4",
        className,
      )}
    >
      <ul
        className="grid items-end gap-1 sm:gap-3"
        style={{ gridTemplateColumns: `repeat(${items.length + 1}, minmax(0, 1fr))` }}
      >
        {items.slice(0, half).map(tab)}
        <li className="flex justify-center">
          <Link
            href={reviseHref}
            aria-current={reviseActive ? "page" : undefined}
            className="group flex min-h-12 flex-col items-center gap-0.5 rounded-2xl text-[11px] leading-tight font-semibold text-white outline-none focus-visible:ring-[3px] focus-visible:ring-white/70"
          >
            <span
              aria-hidden
              className={cn(
                "-mt-7 grid size-[58px] place-items-center [border-radius:55%_45%_52%_48%/48%_54%_46%_52%] bg-[image:var(--revio-cta-gradient)] shadow-[0_10px_22px_rgba(19,124,88,0.4)] transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0",
                reviseActive && "ring-[3px] ring-white/80",
              )}
            >
              <Zap className="size-[26px] text-white" strokeWidth={2.4} />
            </span>
            Réviser
          </Link>
        </li>
        {items.slice(half).map(tab)}
      </ul>
    </nav>
  );
}
