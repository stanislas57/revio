"use client";

// Inspiration : Animate UI — Motion Highlight / Tabs (MIT) · implémentation originale pour Revio
import Link from "next/link";
import { Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** A sub-page shown under its entry in the desktop sidebar while the entry is the current one. */
export type NavChild = { href: string; label: string };

export type NavItem = {
  href: string;
  label: string;
  Icon: LucideIcon;
  badge?: number;
  children?: NavChild[];
};

/**
 * The bottom bar of the design (mobile): a floating Deep Violet pill with the irregular corners of the design, three
 * entries around the raised violet-to-magenta "Réviser" blob (Focus): four targets in all (D-63). The current entry shows its label
 * on a lighter violet; the others are icons (their name is still read). Shown under 768 px; the caller places it
 * (`fixed` at the bottom in the app shell).
 */
export function MobileDock({
  items,
  activeHref,
  reviseHref,
  reviseActive = false,
  className,
}: {
  /** Exactly three items: two before the central button, one after it. */
  items: [NavItem, NavItem, NavItem];
  activeHref: string;
  reviseHref: string;
  /** The revise button leads to the current page: marks it `aria-current`. */
  reviseActive?: boolean;
  className?: string;
}) {
  const tab = (item: NavItem) => {
    const active = item.href === activeHref;
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex h-12 items-center justify-center text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-white/70",
            active
              ? "gap-2 [border-radius:22px_16px_20px_18px] bg-revio-deep-soft px-3.5 font-semibold text-white"
              : "w-12 rounded-2xl text-revio-deep-text hover:bg-white/10",
          )}
        >
          <item.Icon className="size-5" aria-hidden />
          {active ? item.label : <span className="sr-only">{item.label}</span>}
        </Link>
      </li>
    );
  };
  return (
    <nav
      aria-label="Navigation principale"
      className={cn(
        "[border-radius:30px_24px_28px_26px/26px_30px_24px_28px] bg-revio-deep px-3 py-2.5 shadow-[0_12px_30px_rgba(26,16,48,0.3)]",
        className,
      )}
    >
      <ul className="grid grid-cols-[1fr_auto_1fr] items-center gap-1">
        <li className="flex items-center justify-start gap-1">
          <ul className="flex items-center gap-1">
            {tab(items[0])}
            {tab(items[1])}
          </ul>
        </li>
        <li>
          <Link
            href={reviseHref}
            aria-current={reviseActive ? "page" : undefined}
            className="-mt-7 grid size-[60px] place-items-center [border-radius:55%_45%_52%_48%/48%_54%_46%_52%] bg-[image:var(--revio-cta-gradient)] shadow-[0_10px_22px_rgba(225,29,143,0.4)] outline-none focus-visible:ring-[3px] focus-visible:ring-white/70"
          >
            <Zap className="size-[26px] text-white" strokeWidth={2.4} aria-hidden />
            <span className="sr-only">Réviser</span>
          </Link>
        </li>
        <li className="flex items-center justify-center">
          <ul className="flex items-center">{tab(items[2])}</ul>
        </li>
      </ul>
    </nav>
  );
}
