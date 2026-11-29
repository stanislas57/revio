"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NowItem } from "@/modules/agenda/domain/types";
import { BrandMark } from "./brand-mark";
import type { NavItem } from "./mobile-dock";
import { XpBar } from "./xp-bar";

/**
 * The menu of the design: a floating Deep Violet panel with the irregular corners of the design, the logo ring,
 * the entries (the current one on a lighter violet, a Notes-like entry showing its sub-pages on a vertical line),
 * the violet-to-magenta "Réviser maintenant" button, and, under a thin line, the person (profile link, XP bar)
 * and the account actions. From 768 px up.
 */
export function DesktopSidebar({
  items,
  activeHref,
  activeChildHref = "",
  reviseHref,
  profile,
  profileHref,
  homeHref = "/",
  reviseActive = false,
  nowItem,
  footer,
  className,
}: {
  items: NavItem[];
  activeHref: string;
  /** The current sub-page of the current entry (its `children`), shown under it. */
  activeChildHref?: string;
  reviseHref: string;
  profile: { name: string; subtitle: string; initials: string; level: number; xp: number; xpMax: number };
  /** The profile row leads here (the profile has no entry of its own in the menu). */
  profileHref?: string;
  /** Where the logo leads (the app home). */
  homeHref?: string;
  /** The revise button leads to the current page: marks it `aria-current`. */
  reviseActive?: boolean;
  /** The event in progress (the design's « En ce moment » card), shown under the button. */
  nowItem?: NowItem | null;
  /** Below the profile row: account actions (sign out, theme). */
  footer?: ReactNode;
  className?: string;
}) {
  const identity = (
    <>
      <span
        aria-hidden
        className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 text-sm font-bold text-white"
      >
        {profile.initials}
      </span>
      <span className="min-w-0 text-left text-sm">
        {profileHref && <span className="sr-only">Mon profil : </span>}
        <span className="block truncate font-semibold text-white">{profile.name}</span>
        <span className="block truncate text-xs text-revio-deep-text">{profile.subtitle}</span>
      </span>
    </>
  );

  return (
    <aside
      aria-label="Menu"
      className={cn(
        "flex w-56 flex-col gap-[22px] [border-radius:40px_30px_44px_34px/34px_42px_30px_40px] bg-revio-deep px-[18px] py-[26px] text-white",
        className,
      )}
    >
      <Link
        href={homeHref}
        className="flex min-h-11 items-center rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-white/70"
      >
        <BrandMark tone="dark" />
      </Link>

      <nav aria-label="Navigation principale">
        <ul className="flex flex-col gap-1">
          {items.map(({ href, label, Icon, badge, children }) => {
            const active = href === activeHref;
            const hasChildren = !!children && children.length > 0;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-[46px] items-center gap-3 rounded-2xl px-3.5 text-sm transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-white/70 motion-reduce:transition-none",
                    active && !hasChildren
                      ? "[border-radius:22px_16px_20px_18px] bg-revio-deep-soft font-semibold text-white"
                      : active
                        ? "font-semibold text-white"
                        : "font-medium text-revio-deep-text hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Icon className="size-5 shrink-0" aria-hidden />
                  <span>{label}</span>
                  {badge ? (
                    <span className="ml-auto rounded-pill bg-revio-social-text px-2 py-0.5 text-xs font-bold text-white">
                      {badge}
                      <span className="sr-only"> nouveau{badge > 1 ? "x" : ""}</span>
                    </span>
                  ) : null}
                </Link>
                {active && hasChildren && (
                  <ul
                    aria-label={`${label} : pages`}
                    className="mt-0.5 ml-6 flex flex-col gap-0.5 border-l-2 border-revio-deep-soft pl-3"
                  >
                    {children.map((child) => {
                      const current = child.href === activeChildHref;
                      return (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            aria-current={current ? "page" : undefined}
                            className={cn(
                              "flex min-h-11 items-center px-3 text-left text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-white/70",
                              current
                                ? "[border-radius:20px_14px_18px_16px] bg-revio-deep-soft font-semibold text-white"
                                : "rounded-[14px] font-medium text-revio-deep-text hover:bg-white/10 hover:text-white",
                            )}
                          >
                            {child.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <Link
        href={reviseHref}
        aria-current={reviseActive ? "page" : undefined}
        className="flex min-h-[54px] items-center justify-center gap-2.5 [border-radius:28px_20px_26px_22px/22px_28px_20px_26px] bg-[image:var(--revio-cta-gradient)] font-heading text-base font-semibold text-white outline-none hover:brightness-110 focus-visible:ring-[3px] focus-visible:ring-white/70"
      >
        <Zap className="size-5" strokeWidth={2.4} aria-hidden /> Réviser maintenant
      </Link>

      {nowItem && (
        <section
          aria-label="En ce moment"
          className="flex flex-col gap-2 [border-radius:26px_20px_28px_18px/20px_28px_18px_26px] bg-white/10 p-4"
        >
          <p className="text-xs tracking-[0.06em] text-revio-deep-text uppercase">En ce moment</p>
          <p className="font-heading text-[17px] leading-tight font-bold">{nowItem.title}</p>
          <p className="text-[13px] text-revio-deep-text">
            {nowItem.location ? `${nowItem.location} · ` : ""}fin à {nowItem.endTime}
          </p>
          <div aria-hidden className="h-1.5 rounded-pill bg-white/20">
            <div className="h-1.5 rounded-pill bg-revio-social" style={{ width: `${nowItem.percent}%` }} />
          </div>
        </section>
      )}

      <div className="mt-1 space-y-3 border-t border-white/15 pt-4">
        {profileHref ? (
          <Link
            href={profileHref}
            className="flex min-h-11 items-center gap-3 rounded-2xl p-1 outline-none hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-white/70"
          >
            {identity}
          </Link>
        ) : (
          <div className="flex items-center gap-3 p-1">{identity}</div>
        )}
        <XpBar level={profile.level} xp={profile.xp} xpMax={profile.xpMax} tone="deep" />
        {footer}
      </div>
    </aside>
  );
}
